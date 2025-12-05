import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query } from '../utils/db';
import { generateHistoryPDF } from '../services/exportService';

export const updateProfile = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }
    let {
      first_name,
      last_name,
      phone_number,
      email,
      relationship,
      blind_full_name,
      blind_phone_number,
      blind_age,
      impairment_level,
      serial_number,
      avatar
    } = req.body;

    let device_id = null;
    if (serial_number) {
      const deviceRes = await query('SELECT device_id FROM device WHERE serial_number = ?', [serial_number]);
      const deviceRows = Array.isArray(deviceRes.rows) ? (deviceRes.rows as any[]) : [];
      if (deviceRows.length > 0) {
        device_id = deviceRows[0].device_id;
      }
    }

    // Fix device_id: convert empty string to null
    if (device_id === "") device_id = null;
    console.log('[BACKEND] Received avatar in updateProfile:', avatar);

    // Validate required fields
    if (!first_name || !last_name || !phone_number || !email) {
      return res.status(400).json({
        message: 'Missing required fields',
        missing: [
          !first_name ? 'first_name' : null,
          !last_name ? 'last_name' : null,
          !phone_number ? 'phone_number' : null,
          !email ? 'email' : null
        ].filter(Boolean)
      });
    }

    // Update user profile fields including avatar
    await query(
      `UPDATE user SET first_name = ?, last_name = ?, phone_number = ?, email = ?, relationship = ?, blind_full_name = ?, blind_phone_number = ?, blind_age = ?, impairment_level = ?, device_id = ?, avatar = ? WHERE user_id = ?`,
      [first_name, last_name, phone_number, email, relationship, blind_full_name, blind_phone_number, blind_age, impairment_level, device_id, avatar, userId]
    );
    // Return updated profile
    const result = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
    const user = Array.isArray(result.rows) ? result.rows[0] : null;
    res.json(user);
  } catch (error) {
    res.status(500).json({ message: 'Database error', error });
  }
};

export const dashboard = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      res.setHeader('X-Login-Error', '[DASHBOARD] Unauthorized: No userId in token');
      return res.status(401).json({ message: 'Unauthorized', details: 'No userId in token', rawUser: req.user });
    }
    // Get all user fields needed for dashboard
    let userResult;
    try {
      userResult = await query(
        'SELECT user_id, name, first_name, last_name, email, phone_number, impairment_level, device_id, is_verified, created_at, updated_at, relationship, blind_full_name, blind_age, blind_phone_number, avatar FROM user WHERE user_id = ?',
        [userId]
      );
    } catch (dbErr) {
      console.error('[DASHBOARD] DB error on user lookup:', dbErr);
      res.setHeader('X-Login-Error', '[DASHBOARD] DB error on user lookup');
      return res.status(500).json({ message: 'Database error', error: dbErr });
    }
  const userRows = Array.isArray(userResult.rows) ? (userResult.rows as import('mysql2').RowDataPacket[]) : [];
  const user = userRows[0];
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    // Look up device serial number if device_id exists
    let serial_number = null;
    if (user && user.device_id) {
      try {
        const deviceRes = await query('SELECT serial_number FROM device WHERE device_id = ?', [user.device_id]);
        const deviceRows = Array.isArray(deviceRes.rows) ? (deviceRes.rows as import('mysql2').RowDataPacket[]) : [];
        if (deviceRows.length > 0) {
          serial_number = deviceRows[0].serial_number;
        }
      } catch (err) {
        console.error('[DASHBOARD] Error fetching device serial number:', err);
      }
    }
    (user as any).serial_number = serial_number;
    // Example: Get recent history (limit 5)
  let recent: { action: string; date: string }[] = [];
    try {
      const historyResult = await query('SELECT action, date FROM history WHERE user_id = ? ORDER BY date DESC LIMIT 5', [userId]);
      // Ensure result is always an array of {action, date}
      if (Array.isArray(historyResult.rows)) {
        recent = historyResult.rows.map((row: any) => ({
          action: row.action ?? '',
          date: row.date ?? ''
        }));
      } else {
        recent = [];
      }
    } catch (err) {
      console.warn('[DASHBOARD] History DB error:', err);
      recent = [];
    }
    res.setHeader('X-Login-Info', '[DASHBOARD] Success');
    res.json({
      message: 'Dashboard data',
      user,
      recent,
      // You can add more fields here if you have them in your DB
      // batteryLevel, location, etc.
    });
  } catch (error) {
    console.error('[DASHBOARD] Unexpected error:', error);
    res.setHeader('X-Login-Error', '[DASHBOARD] Unexpected error');
    res.status(500).json({ message: 'Database error', error });
  }
};

export const getUserProfile = async (req: AuthRequest, res: Response) => {
  const userId = req.user?.userId;
  const userEmail = req.user?.email;
  
  if (!userId) {
    console.log(`[PROFILE-API] ❌ GET PROFILE | Unauthorized | No userId in token | Email: ${userEmail}`);
    return res.status(401).json({ message: 'Unauthorized' });
  }
  
  console.log(`[PROFILE-API] 🔍 GET PROFILE | UserId: ${userId} | Email: ${userEmail} | Starting database lookup...`);
  
  try {
    const result = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
  const userRows = Array.isArray(result.rows) ? (result.rows as any[]) : [];
  const user = userRows[0] || null;
    
    if (!user) {
      console.log(`[PROFILE-API] ❌ USER NOT FOUND | UserId: ${userId} | Email: ${userEmail}`);
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Always attach device serial number from device table
    let serial_number = null;
    if (user && user.device_id) {
      const deviceRes = await query('SELECT serial_number FROM device WHERE device_id = ?', [user.device_id]);
      const deviceRows = Array.isArray(deviceRes.rows) ? (deviceRes.rows as any[]) : [];
      serial_number = deviceRows[0]?.serial_number || null;
    }
    
    console.log(`[PROFILE-API] ✓ SUCCESS | UserId: ${userId} | Email: ${userEmail} | Name: ${user.first_name} ${user.last_name} | Serial: ${serial_number}`);
    
    res.json({
      ...user,
      deviceSerial: serial_number,  // Use deviceSerial to match login endpoint
      serial_number,                 // Keep for backwards compatibility
      password_changed_at: user.password_changed_at || null
    });
  } catch (error) {
    console.error(`[PROFILE-API] ❌ DATABASE ERROR | UserId: ${userId} | Email: ${userEmail} | Error:`, error);
    res.status(500).json({ message: 'Database error', error });
  }
};


export const history = async (req: Request, res: Response) => {
  // Emergency history with filtering
  const { startDate, endDate, deviceId } = req.query;
  let queryStr = 'SELECT * FROM emergency_log WHERE 1=1';
  const params: any[] = [];
  if (deviceId) {
    queryStr += ' AND device_id = ?';
    params.push(deviceId);
  }
  if (startDate && endDate) {
    queryStr += ' AND timestamp BETWEEN ? AND ?';
    params.push(startDate, endDate);
  }
  try {
    const result = await query(queryStr, params);
    const records = Array.isArray(result.rows) ? result.rows : [];
    res.json({ success: true, data: records });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch emergency history', error });
  }
};

export const exportHistory = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { startDate, endDate } = req.query as { startDate?: string; endDate?: string };

    // Validate 30-day export limit
    if (startDate && endDate) {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffInDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffInDays > 30) {
        return res.status(400).json({ 
          message: 'Export limited to 30 days maximum. For data older than 30 days, please contact the administrator.',
          maxDays: 30,
          requestedDays: diffInDays,
          adminEmail: process.env.ADMIN_EMAIL || 'gabaylakad.admin@example.com'
        });
      }
    }

    // Generate PDF from service
    const pdfBuffer = await generateHistoryPDF({
      userId,
      startDate,
      endDate,
      adminEmail: process.env.ADMIN_EMAIL || 'gabaylakad.admin@example.com'
    });

    // Send PDF as response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="history-${startDate}-to-${endDate}.pdf"`);
    res.send(pdfBuffer);

  } catch (error) {
    console.error('[EXPORT] Error exporting history:', error);
    const message = error instanceof Error ? error.message : 'Failed to export history';
    res.status(500).json({ message, error });
  }
};

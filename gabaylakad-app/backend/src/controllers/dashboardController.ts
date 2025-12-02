import { query } from '../utils/db';
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { RowDataPacket } from 'mysql2';
import pool from '../../db/db';
// Return all devices for dashboard
export const getAllDevices = async (req: Request, res: Response) => {
    try {
        const result = await query('SELECT * FROM device');
        res.json(result.rows || result);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};
// Fetch real-time device status from device_status table


export const getDeviceStatus = async (req: AuthRequest, res: Response) => {
    let deviceId = req.params.id;
    // If no deviceId param, use authenticated user's device
    if (!deviceId && req.user?.userId) {
        // Query user's device_id
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [req.user.userId]);
        const userRowArr = userRows as RowDataPacket[];
        if (userRowArr.length > 0 && userRowArr[0].device_id) {
            deviceId = userRowArr[0].device_id;
        }
    }
    if (!deviceId) {
        return res.status(400).json({ success: false, message: 'No device ID found for user.' });
    }
    try {
        const [rows] = await pool.query(
            `SELECT * FROM device_status WHERE device_id = ?`,
            [deviceId]
        );
        if (Array.isArray(rows) && rows.length > 0) {
            res.status(200).json({ success: true, data: rows[0] });
        } else {
            res.status(404).json({ success: false, message: 'No status found for device.' });
        }
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch device status', error: error instanceof Error ? error.message : error });
    }
};
// Fetch recent sensor events from activity_log for dashboard sensor card

export const getSensorLog = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Fetch the latest 20 sensor events for THIS user's device only
        const [rows] = await pool.query(`
            SELECT sl.sens_log_id as id, sl.device_id, d.serial_number, sl.sensor_type, sl.sensor_value, sl.timestamp
            FROM sensor_log sl
            JOIN device d ON sl.device_id = d.device_id
            WHERE sl.device_id = ?
            ORDER BY sl.timestamp DESC
            LIMIT 20
        `, [deviceId]);
        // Format response
        const data = (rows as RowDataPacket[]).map(row => ({
            id: row.id,
            device_id: row.device_id,
            serial_number: row.serial_number,
            sensor_type: row.sensor_type,
            sensor_value: row.sensor_value,
            timestamp: row.timestamp
        }));
        res.status(200).json({ success: true, data });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch sensor log', error: error instanceof Error ? error.message : error });
    }
};
// Get dashboard device info by serial number
export const getDashboardDeviceBySerial = async (req: AuthRequest, res: Response) => {
    const serialNumber = req.params.serial_number;
    try {
        const [deviceRows] = await pool.query(
            `SELECT * FROM device WHERE serial_number = ? LIMIT 1`,
            [serialNumber]
        );
        const device = (deviceRows as any[])[0];
        if (!device) {
            return res.status(404).json({ error: 'Device not found in device table' });
        }

        const [locationRows] = await pool.query(
            `SELECT * FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`,
            [device.device_id]
        );
        const location = (locationRows as any[])[0];

        res.status(200).json({
            ...device,
            ...location
        });

    } catch (error) {
        console.error('[Dashboard Device Serial Error]', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};
// --- Dashboard Card Endpoints ---

// TypeScript interfaces for endpoint responses
export interface EmergencyAlert {
    device_id: number;
    serial_number: string;
    alert_id: number | null;
    alert_type: string | null;
    alert_description: string | null;
    created_at: string | null;
}

export interface ActivityLog {
    device_id: number;
    serial_number: string;
    activity_id: number | null;
    activity_type: string | null;
    timestamp: string | null;
}

export interface NightReflectorStatus {
    device_id: number;
    serial_number: string;
    status_id: number | null;
    status: string | null;
    updated_at: string | null;
}

export interface DeviceLocation {
    device_id: number;
    serial_number: string;
    location_id: number | null;
    latitude: number | null;
    longitude: number | null;
    timestamp: string | null;
}
export const getEmergencyStatus = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get emergency status ONLY for THIS user's device
        const [rows] = await pool.query(`
            SELECT d.device_id AS device_id, d.serial_number, a.alert_id AS alert_id, a.alert_type, a.alert_description, a.created_at,
                   a.trigger_type
            FROM device d
            LEFT JOIN (
                SELECT alert.* FROM alert
                INNER JOIN (
                    SELECT device_id, MAX(created_at) AS max_created FROM alert WHERE device_id = ? AND alert_type = 'emergency' GROUP BY device_id
                ) latest ON alert.device_id = latest.device_id AND alert.created_at = latest.max_created AND alert.alert_type = 'emergency'
            ) a ON d.device_id = a.device_id
            WHERE d.device_id = ?
        `, [deviceId, deviceId]);
        // Ensure trigger_type is always present in the response
        const mappedRows = (rows as any[]).map(row => ({
            ...row,
            trigger_type: row.trigger_type !== undefined ? row.trigger_type : null
        }));
        res.status(200).json({ success: true, data: mappedRows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch emergency status', error: error instanceof Error ? error.message : error });
    }
};

export const getNightReflectorStatus = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get night reflector status ONLY for THIS user's device
        const [rows] = await pool.query(`
            SELECT n.device_id, d.serial_number, n.status, n.timestamp AS last_checked
            FROM night_reflector_status n
            JOIN device d ON n.device_id = d.device_id
            WHERE n.device_id = ? AND n.timestamp = (
                SELECT MAX(timestamp) FROM night_reflector_status WHERE device_id = ?
            )
        `, [deviceId, deviceId]);
        // Ensure last_checked is always present in the response
        const mappedRows = (rows as any[]).map(row => ({
            ...row,
            last_checked: row.last_checked !== undefined ? row.last_checked : null
        }));
        res.status(200).json({ success: true, data: mappedRows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch night reflector status', error: error instanceof Error ? error.message : error });
    }
};

export const getActivityLog = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get activity log ONLY for THIS user's device
        const [rows] = await pool.query(`
            SELECT d.device_id AS device_id, d.serial_number, al.id AS activity_id, al.event_type AS activity_type, al.timestamp
            FROM device d
            LEFT JOIN (
                SELECT al1.* FROM activity_log al1
                INNER JOIN (
                    SELECT device_id, MAX(timestamp) AS max_ts FROM activity_log al1
                    WHERE device_id = ? AND al1.event_type NOT IN ('gsm_status', 'button_press', 'vibration', 'obstacle')
                    GROUP BY device_id
                ) latest ON al1.device_id = latest.device_id AND al1.timestamp = latest.max_ts
                WHERE al1.event_type NOT IN ('gsm_status', 'button_press', 'vibration', 'obstacle')
            ) al ON d.device_id = al.device_id
            WHERE d.device_id = ?
        `, [deviceId, deviceId]);
        res.status(200).json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch activity log', error: error instanceof Error ? error.message : error });
    }
};

export const getLocationData = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        // Get latest location for this device
        const [rows] = await pool.query(`
            SELECT l.device_id, d.serial_number, l.latitude, l.longitude, l.timestamp,
                   l.street_name, l.city_name, l.place_name, l.context_tag
            FROM location_log l
            JOIN device d ON l.device_id = d.device_id
            WHERE l.device_id = ?
            ORDER BY l.timestamp DESC
            LIMIT 1
        `, [deviceId]);
        const mappedRows = (rows as any[]).map((row: any) => ({
            ...row,
            street_name: row.street_name ?? null,
            city_name: row.city_name ?? null,
            place_name: row.place_name ?? null,
            context_tag: row.context_tag ?? null
        }));
        res.status(200).json({ success: true, data: mappedRows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch location data', error: error instanceof Error ? error.message : error });
    }
};

// Device Info Modal endpoint
export const getDeviceInfo = async (req: AuthRequest, res: Response) => {
    const deviceId = req.params.id;
    try {
        // Get device basic info
        const [deviceRows] = await pool.query(
            `SELECT d.device_id, d.serial_number FROM device d WHERE d.device_id = ? LIMIT 1`,
            [deviceId]
        );
        const deviceResult = deviceRows as any[];
        if (!deviceResult || deviceResult.length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        const device = deviceResult[0];
        
        // Get device status
        const [statusRows] = await pool.query(
            `SELECT * FROM device_status WHERE device_id = ? LIMIT 1`,
            [deviceId]
        );
        const status = (statusRows as any[])[0] || {};
        
        // Get latest location
        const [locationRows] = await pool.query(
            `SELECT latitude, longitude, altitude, speed, heading, accuracy, signal_strength, 
                    street_name, place_name, context_tag, city_name, timestamp 
             FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`,
            [deviceId]
        );
        const location = (locationRows as any[])[0] || {};
        
        res.status(200).json({
            ...device,
            ...status,
            ...location,
            street_name: location.street_name ?? null,
            place_name: location.place_name ?? null,
            context_tag: location.context_tag ?? null,
            city_name: location.city_name ?? null
        });
    } catch (error) {
        console.error('[Device Info Error]', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
}

export const getDashboardData = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user info and their assigned device's serial_number
        let user = null;
        let deviceId = null;
        
        if (req.user?.userId) {
            // Get user row
            const [userRows] = await pool.query('SELECT * FROM user WHERE user_id = ?', [req.user.userId]);
            const userRowArr = userRows as any[];
            if (userRowArr.length > 0) {
                user = { ...userRowArr[0] };
                deviceId = user.device_id;
                // Get device serial_number if user has device_id
                if (user.device_id) {
                    const [deviceRows] = await pool.query('SELECT serial_number FROM device WHERE device_id = ?', [user.device_id]);
                    const deviceRowArr = deviceRows as any[];
                    if (deviceRowArr.length > 0) {
                        user.serial_number = deviceRowArr[0].serial_number;
                    } else {
                        user.serial_number = null;
                    }
                } else {
                    user.serial_number = null;
                }
            }
        }
        
        // Get basic dashboard data from device_status table instead of non-existent view
        let dashboardData = [];
        if (deviceId) {
            const [statusRows] = await pool.query(
                'SELECT * FROM device_status WHERE device_id = ? LIMIT 1',
                [deviceId]
            );
            dashboardData = Array.isArray(statusRows) ? (statusRows as any[]) : [];
        }

        res.status(200).json({
            user,
            data: dashboardData
        });
    } catch (error) {
        console.error('[Dashboard SQL Error]', error);
        res.status(500).json({ error: 'Internal Server Error' });
    }
};


export const getBatteryLevels = async (req: AuthRequest, res: Response) => {
  try {
    // Get current user's device_id
    const userId = req.user?.userId;
    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }
    const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
    const userRowArr = userRows as any[];
    if (!userRowArr.length || !userRowArr[0].device_id) {
      return res.status(404).json({ success: false, message: 'No device found for user.' });
    }
    const deviceId = userRowArr[0].device_id;
    
    // Get latest battery status for THIS user's device only (not all devices)
    const [rows] = await pool.query(`
      SELECT b.device_id, d.serial_number, b.battery_level, b.timestamp
      FROM battery_status b
      JOIN device d ON b.device_id = d.device_id
      WHERE b.device_id = ? AND b.timestamp = (
        SELECT MAX(timestamp) FROM battery_status WHERE device_id = ?
      )
      LIMIT 1
    `, [deviceId, deviceId]);
    const mappedRows = (rows as any[]).map((row: any) => ({
      ...row,
      battery_level: row.battery_level ?? null,
      timestamp: row.timestamp ?? null
    }));
    res.status(200).json({ success: true, data: mappedRows });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to fetch battery levels', error: error instanceof Error ? error.message : error });
  }
}

export const getRecentAlerts = async (req: AuthRequest, res: Response) => {
    res.status(200).json([]); // TODO: Implement real alert aggregation
};

export const getReflectorStatus = async (req: AuthRequest, res: Response) => {
    res.status(200).json([]); // TODO: Implement real reflector status aggregation
};

export const getActivitySummary = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get activity summary ONLY for THIS user's device
        const [rows] = await pool.query(`
            SELECT d.device_id AS device_id, d.serial_number, al.id AS activity_id, al.event_type AS activity_type, al.timestamp
            FROM device d
            LEFT JOIN (
                SELECT al1.* FROM activity_log al1
                INNER JOIN (
                    SELECT device_id, MAX(timestamp) AS max_ts FROM activity_log al1
                    WHERE device_id = ? AND al1.event_type NOT IN ('gsm_status', 'button_press', 'vibration', 'obstacle')
                    GROUP BY device_id
                ) latest ON al1.device_id = latest.device_id AND al1.timestamp = latest.max_ts
                WHERE al1.event_type NOT IN ('gsm_status', 'button_press', 'vibration', 'obstacle')
            ) al ON d.device_id = al.device_id
            WHERE d.device_id = ?
        `, [deviceId, deviceId]);
        res.status(200).json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch activity summary', error: error instanceof Error ? error.message : error });
    }
}

export const getWaterDetectorStatus = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get latest water detector status ONLY for THIS user's device
        const [rows] = await pool.query(`
            SELECT wd.water_id, wd.device_id, wd.detected, wd.sensor_value, wd.sensitivity_level, wd.timestamp, d.serial_number
            FROM water_detector_status wd
            JOIN device d ON wd.device_id = d.device_id
            WHERE wd.device_id = ? AND wd.timestamp = (
                SELECT MAX(timestamp) FROM water_detector_status WHERE device_id = ?
            )
            LIMIT 1
        `, [deviceId, deviceId]);
        
        const mappedRows = (rows as any[]).map((row: any) => ({
            ...row,
            detected: row.detected ?? 0,
            sensor_value: row.sensor_value ?? null,
            sensitivity_level: row.sensitivity_level ?? 500,
            timestamp: row.timestamp ?? null
        }));
        res.status(200).json({ success: true, data: mappedRows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch water detector status', error: error instanceof Error ? error.message : error });
    }
}

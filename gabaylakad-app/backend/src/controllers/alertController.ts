import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query } from '../utils/db';
import { logUserActivity } from '../utils/userActivityLogger';

export const getAllAlerts = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
           if (!userId) {
              return res.status(401).json({ message: 'Unauthorized: No userId in token' });
           }
        const result = await query('SELECT * FROM alert WHERE user_id = $1', [userId]);
        const rows = result[0];
           res.json(rows);
    } catch (error) {
           res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
};

export const getAlertById = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const result = await query('SELECT * FROM alert WHERE alert_id = $1 AND user_id = $2', [id, userId]);
        const rows = result[0];
        const alerts = rows as any[];
        if (alerts.length === 0) return res.status(404).json({ message: 'Alert not found' });
        res.json(alerts[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const createAlert = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { device_id, alert_type, alert_description, trigger_type } = req.body;
        const result = await query('INSERT INTO alert (device_id, user_id, alert_type, alert_description, trigger_type, timestamp) VALUES ($1, $2, $3, $4, $5, NOW()) RETURNING alert_id', [device_id, userId, alert_type, alert_description, trigger_type]);
        const rows = result[0];
        const alert_id = rows[0]?.alert_id;

        // Also insert into emergency_log if alert_type is Emergency
        if (alert_type && alert_type.toLowerCase() === 'emergency') {
            try {
                const emergencyResult = await query(
                    'INSERT INTO emergency_log (device_id, event_type, status, triggered_by, timestamp) VALUES ($1, $2, $3, $4, NOW()) RETURNING id',
                    [device_id, alert_type, null, trigger_type]
                );
                const emergencyRows = emergencyResult[0];

                // Log user activity for emergency alert
                await logUserActivity(userId, 'emergency_alert_triggered', {
                    device_id,
                    alert_type,
                    status: null,
                    trigger_type,
                    timestamp: new Date().toISOString()
                }, req.app);

                // Emit real-time emergency alert via socket
                const io = req.app.get('io');
                if (io) {
                    io.emit('emergency_alert', {
                        id: emergencyRows[0]?.id,
                        device_id,
                        type: alert_type,
                        triggered_by: trigger_type || null,
                        status: null,
                        timestamp: new Date().toISOString()
                    });
                }
            } catch (elogErr) {
                // Failed to write to emergency_log
            }
        }

        res.status(201).json({ alert_id, device_id, alert_type, alert_description, trigger_type });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const updateAlert = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const { is_resolved, resolved_at } = req.body;
        const result = await query('UPDATE alert SET is_resolved = $1, resolved_at = $2 WHERE alert_id = $3 AND user_id = $4 RETURNING alert_id', [is_resolved, resolved_at, id, userId]);
        const rows = result[0];
        if (rows.length === 0) return res.status(404).json({ message: 'Alert not found' });
        res.json({ alert_id: id, is_resolved, resolved_at });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const deleteAlert = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = await query('DELETE FROM alert WHERE alert_id = $1 AND user_id = $2 RETURNING alert_id', [id, userId]);
        if (!result || result.length === 0) return res.status(404).json({ message: 'Alert not found' });
        res.json({ message: 'Alert deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

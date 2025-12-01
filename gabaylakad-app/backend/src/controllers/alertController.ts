import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../../db/db';
import { ResultSetHeader } from 'mysql2';

export const getAllAlerts = async (req: AuthRequest, res: Response) => {
    console.log(`[ALERT] getAllAlerts called by user: ${req.user?.userId}`);
    try {
        const userId = req.user?.userId;
           if (!userId) {
              console.error('[ALERT] getAllAlerts: Missing userId in request');
              return res.status(401).json({ message: 'Unauthorized: No userId in token' });
           }
        const [rows] = await pool.query('SELECT * FROM alert WHERE user_id = ?', [userId]);
           res.json(rows);
    } catch (error) {
           console.error('[ALERT] getAllAlerts: Database error', error);
           res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
};

export const getAlertById = async (req: AuthRequest, res: Response) => {
    console.log(`[ALERT] getAlertById called by user: ${req.user?.userId}, alertId: ${req.params.id}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [rows] = await pool.query('SELECT * FROM alert WHERE alert_id = ? AND user_id = ?', [id, userId]);
        const alerts = rows as any[];
        if (alerts.length === 0) return res.status(404).json({ message: 'Alert not found' });
        res.json(alerts[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const createAlert = async (req: AuthRequest, res: Response) => {
    console.log(`[ALERT] createAlert called by user: ${req.user?.userId}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const alert = { ...req.body, user_id: userId };
        console.log('Received alert payload:', alert); 
        const [result] = await pool.query('INSERT INTO alert SET ?', [alert]);
        const insertResult = result as ResultSetHeader;

        // Also insert into emergency_log if alert_type is Emergency
        if (alert.alert_type && alert.alert_type.toLowerCase() === 'emergency') {
            try {
                const [emergencyResult] = await pool.query(
                    'INSERT INTO emergency_log (device_id, event_type, status, triggered_by, timestamp) VALUES (?, ?, ?, ?, NOW())',
                    [
                        alert.device_id,
                        alert.alert_type,
                        alert.status || null,
                        alert.trigger_type || null
                    ]
                );
                console.log('[ALERT] Emergency event also written to emergency_log.');

                // Emit real-time emergency alert via socket
                const io = req.app.get('io');
                if (io) {
                    io.emit('emergency_alert', {
                        id: (emergencyResult as ResultSetHeader).insertId,
                        device_id: alert.device_id,
                        type: alert.alert_type,
                        triggered_by: alert.trigger_type || null,
                        status: alert.status || null,
                        timestamp: new Date().toISOString()
                    });
                    console.log(`🚨 Emitting emergency_alert for device ${alert.device_id}`);
                }
            } catch (elogErr) {
                console.error('[ALERT] Failed to write to emergency_log:', elogErr);
            }
        }

        res.status(201).json({ alert_id: insertResult.insertId, ...alert });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const updateAlert = async (req: AuthRequest, res: Response) => {
    console.log(`[ALERT] updateAlert called by user: ${req.user?.userId}, alertId: ${req.params.id}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const alert = req.body;
        const [result] = await pool.query('UPDATE alert SET ? WHERE alert_id = ? AND user_id = ?', [alert, id, userId]);
        const updateResult = result as ResultSetHeader;
        if (updateResult.affectedRows === 0) return res.status(404).json({ message: 'Alert not found' });
        res.json({ alert_id: id, ...alert });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const deleteAlert = async (req: AuthRequest, res: Response) => {
    console.log(`[ALERT] deleteAlert called by user: ${req.user?.userId}, alertId: ${req.params.id}`);
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM alert WHERE alert_id = ? AND user_id = ?', [id, userId]);
        const deleteResult = result as ResultSetHeader;
        if (deleteResult.affectedRows === 0) return res.status(404).json({ message: 'Alert not found' });
        res.json({ message: 'Alert deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

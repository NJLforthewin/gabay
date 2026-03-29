import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query } from '../utils/db';


/**
 * Helper: Format logs with timestamp
 */
const formatLog = (emoji: string, message: string): string => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    return `${now} [INFO]: ${emoji} [server]: ${message}`;
};

// TODO: integrate with IoT device data stream

export const getAllReflectors = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
           if (!userId) {
              return res.status(401).json({ message: 'Unauthorized: No userId in token' });
           }
        const result = await query('SELECT * FROM reflector WHERE user_id = $1', [userId]);
        const rows = result[0];
           res.json(rows);
    } catch (error) {
           res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
};

export const getReflectorById = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const result = await query('SELECT * FROM reflector WHERE reflector_id = $1 AND user_id = $2', [id, userId]);
        const reflectors = result[0];
        if (!reflectors || reflectors.length === 0) return res.status(404).json({ message: 'Reflector not found' });
        res.json(reflectors[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const createReflector = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const reflector = { ...req.body, user_id: userId };
        const { name, description, status, user_id } = reflector;
        const result = await query(
            'INSERT INTO reflector (name, description, status, user_id) VALUES ($1, $2, $3, $4) RETURNING reflector_id',
            [name, description, status, user_id]
        );
        const insertedId = result[0][0]?.reflector_id;
        res.status(201).json({ reflector_id: insertedId, ...reflector });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const updateReflector = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const reflector = req.body;
        const result = await query(
            'UPDATE reflector SET name = $1, description = $2, status = $3 WHERE reflector_id = $4 AND user_id = $5 RETURNING reflector_id',
            [reflector.name, reflector.description, reflector.status, id, userId]
        );
        if (!result[0] || result[0].length === 0) return res.status(404).json({ message: 'Reflector not found' });
        res.json({ reflector_id: id, ...reflector });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const deleteReflector = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const result = await query(
            'DELETE FROM reflector WHERE reflector_id = $1 AND user_id = $2 RETURNING reflector_id',
            [id, userId]
        );
        if (!result[0] || result[0].length === 0) return res.status(404).json({ message: 'Reflector not found' });
        res.json({ message: 'Reflector deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

// ==================== NIGHT REFLECTOR EVENT HANDLING ====================

/**
 * Save night reflector event (dark_detected or light_detected)
 * Called from /api/activity endpoint when Arduino sends night reflector events
 * 
 * Logic:
 * - Check if status has CHANGED from the last recorded status
 * - Only insert to night_reflector_status and sensor_log if status is DIFFERENT
 * - Prevents database bloat from duplicate consecutive events
 */
export const saveNightReflectorEvent = async (
    device_id: number,
    event_type: 'dark_detected' | 'light_detected',
    payload: any
) => {
    try {
        // Use lowercase 'on'/'off' to match the database enum
        const currentStatus = event_type === 'dark_detected' ? 'on' : 'off';
        
        // 1. Get the last recorded status for this device
        const result = await query(
            `SELECT status FROM night_reflector_status WHERE device_id = $1 ORDER BY timestamp DESC LIMIT 1`,
            [device_id]
        );
        
        const lastRecord = result[0];
        const lastStatus = lastRecord && lastRecord.length > 0 ? lastRecord[0]?.status : null;
        
        // 2. Check if status has CHANGED
        const hasStatusChanged = lastStatus !== currentStatus;
        
        if (!hasStatusChanged) {
            console.log(formatLog('🌙', `Night reflector status unchanged (${currentStatus}) - skipped insert`));
            return true; // No action needed, but still return success
        }
        
        // 3. Status has changed - INSERT to both tables
        await query(
            `INSERT INTO night_reflector_status (device_id, status, timestamp) VALUES ($1, $2, $3)`,
            [device_id, currentStatus, new Date()]
        );
        
        console.log(formatLog('🌙', `Night reflector status changed to ${currentStatus}`));
        
        // 4. Log the state change to sensor_log
        const payloadToLog = payload || { 
            led_status: event_type === 'dark_detected' ? 'ON' : 'OFF',
            brightness_level: event_type === 'dark_detected' ? 'low' : 'high'
        };
        
        await query(
            `INSERT INTO sensor_log (device_id, sensor_type, sensor_value, timestamp) VALUES ($1, $2, $3, $4)`,
            [device_id, event_type, JSON.stringify(payloadToLog), new Date()]
        );
        console.log(formatLog('📡', `Night reflector state change logged to sensor_log`));
        
        return true;
    } catch (error) {
        console.error(formatLog('⚠️', 'Night reflector save failed'));
        return false;
    }
};

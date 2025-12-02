import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../../db/db';
import { ResultSetHeader } from 'mysql2';
import { shouldSaveBattery } from '../utils/smartFilters';

export const getAllBatteries = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
           if (!userId) {
              return res.status(401).json({ message: 'Unauthorized: No userId in token' });
           }
        const [rows] = await pool.query('SELECT * FROM battery WHERE user_id = ?', [userId]);
           res.json(rows);
    } catch (error) {
           res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
};

export const getBatteryById = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [rows] = await pool.query('SELECT * FROM battery WHERE battery_id = ? AND user_id = ?', [id, userId]);
        const batteries = rows as any[];
        if (batteries.length === 0) return res.status(404).json({ message: 'Battery not found' });
        res.json(batteries[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const createBattery = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const battery = { ...req.body, user_id: userId };
        const [result] = await pool.query('INSERT INTO battery SET ?', [battery]);
        const insertResult = result as ResultSetHeader;
        res.status(201).json({ battery_id: insertResult.insertId, ...battery });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const updateBattery = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const battery = req.body;
        const [result] = await pool.query('UPDATE battery SET ? WHERE battery_id = ? AND user_id = ?', [battery, id, userId]);
        const updateResult = result as ResultSetHeader;
        if (updateResult.affectedRows === 0) return res.status(404).json({ message: 'Battery not found' });
        res.json({ battery_id: id, ...battery });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const deleteBattery = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM battery WHERE battery_id = ? AND user_id = ?', [id, userId]);
        const deleteResult = result as ResultSetHeader;
        if (deleteResult.affectedRows === 0) return res.status(404).json({ message: 'Battery not found' });
        res.json({ message: 'Battery deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

/**
 * Log device battery status (called by Arduino/ESP32 device)
 * Called when device reports battery level
 * Option A: New dedicated endpoint for device data (no auth required)
 * 
 * Expected payload:
 * {
 *   "device_id": 63,
 *   "battery_level": 85
 * }
 */
export const logBatteryStatus = async (req: Request, res: Response) => {
    try {
        const { device_id, battery_level } = req.body;

        if (!device_id || battery_level === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, battery_level'
            });
        }

        const numLevel = parseFloat(String(battery_level));

        // Verify device exists
        const [deviceRows] = await pool.query(
            'SELECT serial_number FROM device WHERE device_id = ?',
            [device_id]
        );

        if ((deviceRows as any[]).length === 0) {
            return res.status(404).json({ success: false, message: 'Device not found' });
        }

        const serial_number = (deviceRows as any[])[0].serial_number;

        // ✅ SMART FILTER: Check if we should save
        const { shouldSave, reason, lastLevel } = await shouldSaveBattery(
            device_id,
            numLevel,
            pool
        );

        console.log('[Battery Smart Filter]', {
            device_id,
            currentLevel: battery_level,
            lastLevel,
            shouldSave,
            reason
        });

        // ✅ ALWAYS emit socket event (real-time dashboard needs current %)
        const io = req.app.get('io');
        if (io) {
            io.emit('battery_update', {
                device_id,
                serial_number,
                battery_level: numLevel,
                timestamp: new Date().toISOString()
            });
            console.log(`🔋 Battery update emitted for device ${device_id}: ${numLevel}%`);
        }

        // ✅ CONDITIONALLY save to database
        let battery_id = null;
        if (shouldSave) {
            const [result] = await pool.query(
                `INSERT INTO battery_status (device_id, battery_level, timestamp) 
                 VALUES (?, ?, NOW())`,
                [device_id, battery_level]
            );
            battery_id = (result as ResultSetHeader).insertId;
            console.log(`✅ Battery saved: device ${device_id} = ${battery_level}%`);

            // Update device_status for dashboard
            await pool.query(
                `UPDATE device_status 
                 SET battery_level_last = ?, updated_at = NOW()
                 WHERE device_id = ?`,
                [battery_level, device_id]
            ).catch(() => {
                // Silent fail for device_status update
            });

            // If battery is low, create alert
            if (numLevel < 20) {
                try {
                    const [userRows] = await pool.query(
                        'SELECT user_id FROM user WHERE device_id = ?',
                        [device_id]
                    );

                    if ((userRows as any[]).length > 0) {
                        const user_id = (userRows as any[])[0].user_id;
                        await pool.query(
                            `INSERT INTO alert (device_id, user_id, serial_number, alert_type, alert_description, trigger_type, timestamp)
                             VALUES (?, ?, ?, ?, ?, ?, NOW())`,
                            [device_id, user_id, serial_number, 'Low Battery', `Battery level at ${battery_level}%`, 'battery_low']
                        );
                        console.log(`⚠️ Low battery alert created for device ${device_id}`);
                    }
                } catch (alertError) {
                    console.error('[Battery Alert Error]', alertError);
                }
            }
        } else {
            console.log(`⏩ Battery skipped: ${reason}`);
        }

        res.status(201).json({
            success: true,
            message: shouldSave ? 'Battery logged' : 'Battery received (not logged)',
            device_id,
            serial_number,
            battery_level: numLevel,
            battery_id,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('[logBatteryStatus ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to log battery status',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};

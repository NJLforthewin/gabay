
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query } from '../utils/db';
import { ResultSetHeader } from 'mysql2';

// Get device by serial number
export const getDeviceBySerial = async (req: AuthRequest, res: Response) => {
    try {
        const { serial_number } = req.params;
        const [rows] = await query('SELECT * FROM device WHERE serial_number = ?', [serial_number]);
        const devices = rows as any[];
        if (devices.length === 0) return res.status(404).json({ message: 'Device not found' });
        res.json(devices[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

// TODO: integrate with IoT device data stream

export const getAllDevices = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        let rows;
        if (userId) {
            [rows] = await query('SELECT * FROM device WHERE user_id = ?', [userId]);
        } else {
            [rows] = await query('SELECT * FROM device');
        }
        res.json(rows);
    } catch (error) {
        console.error('[DEVICE] getAllDevices: Database error', error);
        res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
};

export const getDeviceById = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        const { id } = req.params;
        let rows;
        if (userId) {
            [rows] = await query('SELECT * FROM device WHERE device_id = ? AND user_id = ?', [id, userId]);
        } else {
            [rows] = await query('SELECT * FROM device WHERE device_id = ?', [id]);
        }
        const devices = rows as any[];
        if (devices.length === 0) return res.status(404).json({ message: 'Device not found' });
        res.json(devices[0]);
    } catch (error) {
        console.error('[DEVICE] getDeviceById: Database error', error);
        res.status(500).json({ message: 'Database error', error: error instanceof Error ? error.message : error });
    }
};

export const createDevice = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const device = { ...req.body, user_id: userId };
        const [result] = await query('INSERT INTO device SET ?', [device]);
        const insertResult = result as ResultSetHeader;
        res.status(201).json({ device_id: insertResult.insertId, ...device });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const updateDevice = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const device = req.body;
        const [result] = await query('UPDATE device SET ? WHERE device_id = ? AND user_id = ?', [device, id, userId]);
        const updateResult = result as ResultSetHeader;
        if (updateResult.affectedRows === 0) return res.status(404).json({ message: 'Device not found' });
        res.json({ device_id: id, ...device });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const deleteDevice = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) return res.status(401).json({ message: 'Unauthorized: No userId in token' });
        const { id } = req.params;
        const [result] = await query('DELETE FROM device WHERE device_id = ? AND user_id = ?', [id, userId]);
        const deleteResult = result as ResultSetHeader;
        if (deleteResult.affectedRows === 0) return res.status(404).json({ message: 'Device not found' });
        res.json({ device_id: id, message: 'Device deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

/**
 * POST /api/devices/battery-status
 * Receive battery status from Arduino/ESP32 device
 * Called every 5 minutes by device
 * 
 * Expected payload:
 * {
 *   "device_id": 118,
 *   "serial_number": "050",
 *   "battery_level": 75,
 *   "is_charging": false,
 *   "timestamp": "2025-12-14T10:30:45Z"
 * }
 */
export const receiveBatteryStatus = async (req: Request, res: Response) => {
    try {
        const { device_id, serial_number, battery_level, is_charging, timestamp } = req.body;

        // Validate required fields
        if (!device_id || !serial_number || battery_level === undefined) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, serial_number, battery_level'
            });
        }

        // Verify device exists and matches serial number
        const [deviceRows] = await query(
            'SELECT device_id FROM device WHERE device_id = ? AND serial_number = ?',
            [device_id, serial_number]
        );

        if ((deviceRows as any[]).length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Device not found or serial number mismatch'
            });
        }

        // Update device table with current battery status
        await query(
            `UPDATE device 
             SET battery_level = ?, is_charging = ?, battery_last_update = NOW()
             WHERE device_id = ?`,
            [battery_level, is_charging ? 1 : 0, device_id]
        );

        // Insert into device_health table for historical tracking
        await query(
            `INSERT INTO device_health (device_id, battery_level, battery_is_charging, timestamp)
             VALUES (?, ?, ?, ?)`,
            [device_id, battery_level, is_charging ? 1 : 0, timestamp || new Date().toISOString()]
        );

        console.log(`[BATTERY] Device ${device_id}: ${battery_level}% ${is_charging ? '(charging)' : '(discharging)'}`);

        return res.status(200).json({
            success: true,
            message: 'Battery status received and stored',
            device_id,
            battery_level,
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('[BATTERY] Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Database error',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};

/**
 * POST /api/devices/health
 * Receive device health/heartbeat data from Arduino/ESP32
 * Called every 30 seconds by device
 * 
 * Expected payload:
 * {
 *   "device_id": 118,
 *   "serial_number": "050",
 *   "wifi_rssi": -55,
 *   "gps_satellites": 8,
 *   "free_ram": 125000,
 *   "uptime_seconds": 3600,
 *   "timestamp": "2025-12-14T10:30:45Z"
 * }
 */
export const receiveDeviceHealth = async (req: Request, res: Response) => {
    try {
        const { device_id, serial_number, wifi_rssi, gps_satellites, free_ram, uptime_seconds, timestamp } = req.body;

        // Validate required fields
        if (!device_id || !serial_number) {
            return res.status(400).json({
                success: false,
                message: 'Missing required fields: device_id, serial_number'
            });
        }

        // Verify device exists
        const [deviceRows] = await query(
            'SELECT device_id FROM device WHERE device_id = ? AND serial_number = ?',
            [device_id, serial_number]
        );

        if ((deviceRows as any[]).length === 0) {
            return res.status(404).json({
                success: false,
                message: 'Device not found or serial number mismatch'
            });
        }

        // Update device table with current health metrics
        await query(
            `UPDATE device 
             SET wifi_rssi = ?, gps_satellites = ?, device_uptime = ?, health_last_update = NOW()
             WHERE device_id = ?`,
            [wifi_rssi || null, gps_satellites || null, uptime_seconds || null, device_id]
        );

        // Insert into device_health table for historical tracking
        await query(
            `INSERT INTO device_health (device_id, wifi_rssi, gps_satellites, device_uptime, free_ram, timestamp)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [device_id, wifi_rssi || null, gps_satellites || null, uptime_seconds || null, free_ram || null, timestamp || new Date().toISOString()]
        );

        console.log(`[HEALTH] Device ${device_id}: WiFi ${wifi_rssi}dBm | GPS ${gps_satellites} sats | Free RAM ${free_ram} bytes`);

        return res.status(200).json({
            success: true,
            message: 'Health status received and stored',
            device_id,
            metrics: { wifi_rssi, gps_satellites, uptime_seconds },
            timestamp: new Date().toISOString()
        });
    } catch (error) {
        console.error('[HEALTH] Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Database error',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};

/**
 * GET /api/devices/:deviceId/health-history
 * Get health history for device (for admin dashboard graphs)
 * Protected endpoint - requires authentication
 * 
 * Query params:
 * - hours: number of hours to retrieve (default 24)
 */
export const getDeviceHealthHistory = async (req: AuthRequest, res: Response) => {
    try {
        const { deviceId } = req.params;
        const hours = parseInt(req.query.hours as string) || 24;

        // Verify device exists
        const [deviceRows] = await query(
            'SELECT device_id, serial_number FROM device WHERE device_id = ?',
            [deviceId]
        );

        if ((deviceRows as any[]).length === 0) {
            return res.status(404).json({ message: 'Device not found' });
        }

        // Get health history
        const [history] = await query(
            `SELECT id, device_id, battery_level, wifi_rssi, gps_satellites, 
                    device_uptime, free_ram, timestamp
             FROM device_health 
             WHERE device_id = ? AND timestamp > DATE_SUB(NOW(), INTERVAL ? HOUR)
             ORDER BY timestamp DESC`,
            [deviceId, hours]
        );

        // Get current device status
        const [currentStatus] = await query(
            `SELECT battery_level, battery_last_update, is_charging, wifi_rssi, 
                    gps_satellites, device_uptime, health_last_update
             FROM device WHERE device_id = ?`,
            [deviceId]
        );

        const current = (currentStatus as any[])[0] || {};

        return res.status(200).json({
            success: true,
            device_id: deviceId,
            hours,
            current_status: {
                battery_level: current.battery_level,
                is_charging: current.is_charging,
                battery_last_update: current.battery_last_update,
                wifi_rssi: current.wifi_rssi,
                gps_satellites: current.gps_satellites,
                device_uptime: current.device_uptime,
                health_last_update: current.health_last_update
            },
            history: history,
            record_count: (history as any[]).length
        });
    } catch (error) {
        console.error('[HEALTH-HISTORY] Error:', error);
        return res.status(500).json({
            success: false,
            message: 'Database error',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};

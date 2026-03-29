import { Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query as dbQuery } from '../utils/db';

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

/**
 * Get current power status and online status of device
 */
export const getPowerStatus = async (req: AuthRequest, res: Response) => {
    try {
        let deviceId = req.params.deviceId;

        // If no deviceId param, use authenticated user's device
        if (!deviceId && req.user?.userId) {
            const [userRows] = await dbQuery('SELECT device_id FROM "user" WHERE user_id = $1', [req.user.userId]);
            const userRowArr = userRows as any[];
            if (userRowArr.length > 0 && userRowArr[0].device_id) {
                deviceId = userRowArr[0].device_id;
            }
        }

        if (!deviceId) {
            return res.status(400).json({ success: false, message: 'No device ID found' });
        }

        const [rows] = await dbQuery(
            'SELECT power_status, last_heartbeat, is_online FROM device_power_control WHERE device_id = $1',
            [deviceId]
        );

        const statusRows = rows as any[];
        if (!statusRows || statusRows.length === 0) {
            return res.status(404).json({ success: false, message: 'Device power status not found' });
        }

        const status = statusRows[0];
        console.log(formatLog('⚡', `Power status retrieved: ${status.power_status} (online: ${status.is_online})`));

        res.json({
            success: true,
            device_id: deviceId,
            power_status: status.power_status,
            is_online: status.is_online === 1,
            last_heartbeat: status.last_heartbeat
        });
    } catch (error) {
        console.error(formatLog('❌', 'Failed to get power status'));
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch power status',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};

/**
 * Toggle device power ON/OFF
 */
export const togglePowerStatus = async (req: AuthRequest, res: Response) => {
    try {
        let deviceId = req.params.deviceId;
        const { action } = req.body;

        // If no deviceId param, use authenticated user's device
        if (!deviceId && req.user?.userId) {
            const [userRows] = await dbQuery('SELECT device_id FROM "user" WHERE user_id = $1', [req.user.userId]);
            const userRowArr = userRows as any[];
            if (userRowArr.length > 0 && userRowArr[0].device_id) {
                deviceId = userRowArr[0].device_id;
            }
        }

        if (!deviceId) {
            return res.status(400).json({ success: false, message: 'No device ID found' });
        }

        // Validate action
        if (!['ON', 'OFF'].includes(action)) {
            return res.status(400).json({ 
                success: false, 
                message: 'Invalid action. Must be ON or OFF' 
            });
        }

        // Update power status
        const [result] = await dbQuery(
            'UPDATE device_power_control SET power_status = $1 WHERE device_id = $2',
            [action, deviceId]
        );

        console.log(formatLog('⚡', `Device power toggled to ${action}`));

        res.json({
            success: true,
            device_id: deviceId,
            power_status: action,
            message: `Device power set to ${action}`
        });
    } catch (error) {
        console.error(formatLog('❌', 'Failed to toggle power status'));
        res.status(500).json({ 
            success: false, 
            message: 'Failed to toggle power status',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};

/**
 * Check if device is online based on last heartbeat
 * A device is online if it sent data within the last 30 seconds
 */
export const getOnlineStatus = async (req: AuthRequest, res: Response) => {
    try {
        let deviceId = req.params.deviceId;

        // If no deviceId param, use authenticated user's device
        if (!deviceId && req.user?.userId) {
            const [userRows] = await dbQuery('SELECT device_id FROM "user" WHERE user_id = $1', [req.user.userId]);
            const userRowArr = userRows as any[];
            if (userRowArr.length > 0 && userRowArr[0].device_id) {
                deviceId = userRowArr[0].device_id;
            }
        }

        if (!deviceId) {
            return res.status(400).json({ success: false, message: 'No device ID found' });
        }

        // Get last location/activity update
        const [locRows] = await dbQuery(
            `SELECT timestamp FROM location_log 
             WHERE device_id = $1 
             ORDER BY timestamp DESC LIMIT 1`,
            [deviceId]
        );

        const locRowsArray = locRows as any[];
        
        if (!locRowsArray || locRowsArray.length === 0) {
            // No data ever received from device
            await dbQuery(
                'UPDATE device_power_control SET is_online = 0 WHERE device_id = $1',
                [deviceId]
            );

            return res.json({ 
                success: true, 
                device_id: deviceId,
                is_online: false, 
                reason: 'No data received from device',
                last_heartbeat: null
            });
        }

        const lastUpdate = new Date(locRowsArray[0].timestamp);
        const now = new Date();
        const secondsSince = (now.getTime() - lastUpdate.getTime()) / 1000;
        const OFFLINE_THRESHOLD = 30; // 30 seconds
        
        const is_online = secondsSince < OFFLINE_THRESHOLD;

        // Update device_power_control table
        await dbQuery(
            'UPDATE device_power_control SET is_online = $1, last_heartbeat = $2 WHERE device_id = $3',
            [is_online ? 1 : 0, lastUpdate, deviceId]
        );

        console.log(formatLog('📡', `Device online status: ${is_online} (last heartbeat: ${secondsSince.toFixed(1)}s ago)`));

        res.json({
            success: true,
            device_id: deviceId,
            is_online,
            last_heartbeat: lastUpdate,
            seconds_since_update: secondsSince.toFixed(1),
            offline_threshold_seconds: OFFLINE_THRESHOLD
        });
    } catch (error) {
        console.error(formatLog('❌', 'Failed to check online status'));
        res.status(500).json({ 
            success: false, 
            message: 'Failed to check online status',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};

/**
 * Initialize power control for a device (called when device first connects)
 */
export const initializePowerControl = async (req: AuthRequest, res: Response) => {
    try {
        const deviceId = req.params.deviceId;

        if (!deviceId) {
            return res.status(400).json({ success: false, message: 'Device ID required' });
        }

        // Check if device already exists in power_control table
        const [existingRows] = await dbQuery(
            'SELECT device_id FROM device_power_control WHERE device_id = $1',
            [deviceId]
        );

        const existingRowsArray = existingRows as any[];
        
        if (existingRowsArray && existingRowsArray.length > 0) {
            return res.json({ 
                success: true, 
                message: 'Device power control already initialized',
                device_id: deviceId
            });
        }

        // Initialize new device power control entry
        await dbQuery(
            'INSERT INTO device_power_control (device_id, power_status, is_online) VALUES ($1, $2, $3)',
            [deviceId, 'ON', 0]
        );

        console.log(formatLog('⚡', `Power control initialized for device ${deviceId}`));

        res.json({
            success: true,
            message: 'Power control initialized',
            device_id: deviceId,
            power_status: 'ON',
            is_online: 0
        });
    } catch (error) {
        console.error(formatLog('❌', 'Failed to initialize power control'));
        res.status(500).json({ 
            success: false, 
            message: 'Failed to initialize power control',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};

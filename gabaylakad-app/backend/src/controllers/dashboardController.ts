import { query as dbQuery } from '../utils/db';
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { RowDataPacket } from 'mysql2';
// Return all devices for dashboard
export const getAllDevices = async (req: Request, res: Response) => {
    try {
        const [result] = await dbQuery('SELECT * FROM device');
        res.json(result);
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
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [req.user.userId]);
        const userRowArr = userRows as RowDataPacket[];
        if (userRowArr.length > 0 && userRowArr[0].device_id) {
            deviceId = userRowArr[0].device_id;
        }
    }
    if (!deviceId) {
        return res.status(400).json({ success: false, message: 'No device ID found for user.' });
    }
    try {
        const [rows] = await dbQuery(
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
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, data: [] });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Fetch the latest 50 sensor events from sensor_log table
        const [rows] = await dbQuery(`
            SELECT sl.sens_log_id as id, sl.device_id, d.serial_number, sl.sensor_type as event_type, sl.sensor_value as payload, sl.timestamp
            FROM sensor_log sl
            JOIN device d ON sl.device_id = d.device_id
            WHERE sl.device_id = ? 
            ORDER BY sl.timestamp DESC
            LIMIT 50
        `, [deviceId]);
        // Format response - parse payload and flatten the fields
        const data = (rows as RowDataPacket[]).map((row: any) => {
            let payload = {};
            try {
                payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {});
            } catch (e) {
                console.error('[getSensorLog] Failed to parse payload:', row.payload, e);
                payload = {};
            }
            
            // Debug log for obstacle events to verify distance is being extracted
            if (row.event_type === 'obstacle') {
                console.log('[getSensorLog] Obstacle event - raw payload:', row.payload, 'parsed:', payload, 'distance:', (payload as any)?.distance);
            }
            
            return {
                id: row.id,
                device_id: row.device_id,
                serial_number: row.serial_number,
                event_type: row.event_type,
                payload: payload,
                timestamp: row.timestamp,
                // Flatten payload fields for easier access in frontend
                distance: (payload as any)?.distance,
                direction: (payload as any)?.direction,
                severity: (payload as any)?.severity,
                button: (payload as any)?.button,
                action: (payload as any)?.action,
                pattern: (payload as any)?.pattern,
                duration_ms: (payload as any)?.duration_ms,
                duration: (payload as any)?.duration,
                signal_strength: (payload as any)?.signal_strength,
                connected: (payload as any)?.connected,
                detected: (payload as any)?.detected,
                step_count: (payload as any)?.step_count,
            };
        });
        res.status(200).json({ success: true, data });
    } catch (error) {
        res.status(200).json({ success: true, data: [] });
    }
};
// Get dashboard device info by serial number
export const getDashboardDeviceBySerial = async (req: AuthRequest, res: Response) => {
    const serialNumber = req.params.serial_number;
    try {
        const [deviceRows] = await dbQuery(
            `SELECT * FROM device WHERE serial_number = ? LIMIT 1`,
            [serialNumber]
        );
        const device = (deviceRows as any[])[0];
        if (!device) {
            return res.status(404).json({ error: 'Device not found in device table' });
        }

        const [locationRows] = await dbQuery(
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
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(200).json({ 
                success: true, 
                status: 'safe',
                message: 'No user',
                timestamp: null 
            });
        }

        // Get user's device_id
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as RowDataPacket[];
        const deviceId = userRowArr.length > 0 ? userRowArr[0].device_id : 118;

        if (!deviceId) {
            return res.status(200).json({ 
                success: true, 
                status: 'safe',
                message: 'No device assigned',
                timestamp: null
            });
        }

        // Get latest panic_button or emergency event from activity_log
        const [rows] = await dbQuery(`
            SELECT 
                event_type,
                payload,
                timestamp,
                TIMESTAMPDIFF(MINUTE, timestamp, NOW()) as minutes_ago
            FROM activity_log
            WHERE device_id = ? AND event_type IN ('panic_button', 'emergency')
            ORDER BY timestamp DESC
            LIMIT 1
        `, [deviceId]);

        const rowArr = rows as RowDataPacket[];

        if (rowArr.length === 0) {
            return res.status(200).json({ 
                success: true, 
                status: 'safe',
                message: 'No emergency events',
                timestamp: null
            });
        }

        const event = rowArr[0];
        let payload = null;

        // Parse payload if it's a JSON string
        if (event.payload) {
            try {
                payload = typeof event.payload === 'string' ? JSON.parse(event.payload) : event.payload;
            } catch (e) {
                console.error('[Emergency Payload Parse Error]', e);
                payload = null;
            }
        }

        res.status(200).json({
            success: true,
            status: 'emergency',
            event_type: event.event_type,
            message: 'Panic button activated',
            timestamp: event.timestamp,
            minutes_ago: event.minutes_ago,
            payload: payload,
            location: payload?.latitude && payload?.longitude ? 
                `https://maps.google.com/?q=${payload.latitude},${payload.longitude}` 
                : null
        });
    } catch (error) {
        console.error('[getEmergencyStatus Error]', error);
        res.status(200).json({ 
            success: true, 
            status: 'safe',
            message: 'Error fetching emergency status',
            timestamp: null
        });
    }
};

export const getNightReflectorStatus = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, data: [] });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get ONLY the latest night reflector event from night_reflector_status table
        // This table stores ONLY night reflector events (dark_detected or light_detected)
        const [rows] = await dbQuery(`
            SELECT 
                device_id, 
                status,
                payload,
                timestamp AS detected_at
            FROM night_reflector_status
            WHERE device_id = ?
            ORDER BY timestamp DESC
            LIMIT 1
        `, [deviceId]);
        
        // Map the status to display format with payload data
        // Status enum in DB is 'on'/'off' (lowercase)
        const mappedRows = (rows as any[]).map(row => {
            let payload:  any ={};
            try {
                if (row.payload) {
                    payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload;
                }
            } catch (e) {
                console.error('[getNightReflectorStatus] Payload parse error:', e);
            }
            
            return {
                device_id: row.device_id,
                event_type: row.status?.toLowerCase() === 'on' ? 'dark_detected' : 'light_detected',
                status: row.status,
                detected_at: row.detected_at,
                payload: payload,
                ldr_value: payload?.ldr_value,
                led_status: payload?.led_status,
                brightness_level: payload?.brightness_level,
                device_timestamp: payload?.timestamp  // Prefer device timestamp if available
            };
        });
        res.status(200).json({ success: true, data: mappedRows });
    } catch (error) {
        res.status(200).json({ success: true, data: [] });
    }
};

export const getActivityLog = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(200).json({ success: true, data: [] });
        }
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, data: [] });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get latest activity logs (not just the most recent one) for THIS user's device
        // Returns user movement activities (walking, idle, running, error)
        const [rows] = await dbQuery(`
            SELECT al.id, al.device_id, al.event_type AS activity_type, al.payload, al.timestamp,
                   d.serial_number
            FROM activity_log al
            JOIN device d ON al.device_id = d.device_id
            WHERE al.device_id = ?
            ORDER BY al.timestamp DESC
            LIMIT 50
        `, [deviceId]);
        
        res.status(200).json({ success: true, data: rows || [] });
    } catch (error) {
        console.error('[getActivityLog Error]', error);
        res.status(200).json({ success: true, data: [] });
    }
};

export const getLocationData = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        const startTime = new Date().toLocaleString('en-US', {
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${startTime} [INFO]: 📍 [server]: Location data request received`);
        
        if (!userId) {
            console.log(`${startTime} [WARN]: ⚠️ [server]: Request missing authentication`);
            return res.status(200).json({ success: true, data: [] });
        }
        
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        
        let deviceId = userRows && Array.isArray(userRows) && userRows.length > 0 ? userRows[0]?.device_id : null;
        
        // If user doesn't have a device_id assigned, try to get the first/most recent device's location
        if (!deviceId) {
            const fallbackTime = new Date().toLocaleString('en-US', {
              year: 'numeric', month: '2-digit', day: '2-digit',
              hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${fallbackTime} [WARN]: ⚠️ [server]: Device not configured - returning empty data`);
            deviceId = 118; // Fallback to device 118 for testing
        }
        
        // Get latest location for this device
        const [rows] = await dbQuery(`
            SELECT l.device_id, d.serial_number, l.latitude, l.longitude, l.timestamp,
                   l.street_name, l.city_name, l.place_name, l.context_tag,
                   l.poi_name, l.poi_type, l.poi_distance_km, l.poi_distance_m
            FROM location_log l
            JOIN device d ON l.device_id = d.device_id
            WHERE l.device_id = ?
            ORDER BY l.timestamp DESC
            LIMIT 1
        `, [deviceId]);
        
        if (!rows || rows.length === 0) {
            const noDataTime = new Date().toLocaleString('en-US', {
              year: 'numeric', month: '2-digit', day: '2-digit',
              hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.log(`${noDataTime} [WARN]: ⚠️ [server]: No location data available`);
            return res.status(200).json({ success: true, data: [] });
        }
        
        const mappedRows = (rows as any[]).map((row: any) => ({
            ...row,
            street_name: row.street_name ?? null,
            city_name: row.city_name ?? null,
            place_name: row.place_name ?? null,
            context_tag: row.context_tag ?? null,
            poi_name: row.poi_name ?? null,
            poi_type: row.poi_type ?? null,
            poi_distance_km: row.poi_distance_km ?? null,
            poi_distance_m: row.poi_distance_m ?? null
        }));
        
        const successTime = new Date().toLocaleString('en-US', {
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.log(`${successTime} [INFO]: ✓ [server]: Location data retrieved successfully`);
        res.status(200).json({ success: true, data: mappedRows });
    } catch (error) {
        const errorTime = new Date().toLocaleString('en-US', {
          year: 'numeric', month: '2-digit', day: '2-digit',
          hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(`${errorTime} [ERROR]: ❌ [server]: Location data retrieval failed`);
        res.status(200).json({ success: true, data: [] });
    }
};

// Device Info Modal endpoint
export const getDeviceInfo = async (req: AuthRequest, res: Response) => {
    const deviceId = req.params.id;
    try {
        // Get device basic info
        const [deviceRows] = await dbQuery(
            `SELECT d.device_id, d.serial_number FROM device d WHERE d.device_id = ? LIMIT 1`,
            [deviceId]
        );
        const deviceResult = deviceRows as any[];
        if (!deviceResult || deviceResult.length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        const device = deviceResult[0];
        
        // Get device status
        const [statusRows] = await dbQuery(
            `SELECT * FROM device_status WHERE device_id = ? LIMIT 1`,
            [deviceId]
        );
        const status = (statusRows as any[])[0] || {};
        
        // Get latest location
        const [locationRows] = await dbQuery(
            `SELECT latitude, longitude, altitude, speed, heading, accuracy, signal_strength, 
                    street_name, place_name, context_tag, city_name, timestamp,
                    poi_name, poi_type, poi_distance_km, poi_distance_m
             FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`,
            [deviceId]
        );
        let location = (locationRows as any[])[0] || {};
        
        // If poi_name is missing, fetch it on-demand using findNearestPOI
        if (!location.poi_name && location.latitude && location.longitude) {
            try {
                const { findNearestPOI } = require('../utils/reverseGeocode');
                const poiData = await findNearestPOI(location.latitude, location.longitude, 2000);
                if (poiData) {
                    location.poi_name = poiData.poi_name;
                    location.poi_type = poiData.poi_type;
                    location.poi_distance_km = poiData.poi_distance_km;
                    location.poi_distance_m = poiData.poi_distance_m;
                } else {
                    // Try with larger radius
                    const poiDataLarge = await findNearestPOI(location.latitude, location.longitude, 20000);
                    if (poiDataLarge) {
                        location.poi_name = poiDataLarge.poi_name;
                        location.poi_type = poiDataLarge.poi_type;
                        location.poi_distance_km = poiDataLarge.poi_distance_km;
                        location.poi_distance_m = poiDataLarge.poi_distance_m;
                    }
                }
            } catch (poiErr) {
                console.warn('[Device Info] Failed to fetch POI on-demand:', poiErr);
            }
        }
        
        res.status(200).json({
            ...device,
            ...status,
            ...location,
            street_name: location.street_name ?? null,
            place_name: location.place_name ?? null,
            context_tag: location.context_tag ?? null,
            city_name: location.city_name ?? null,
            poi_name: location.poi_name ?? null,
            poi_type: location.poi_type ?? null,
            poi_distance_km: location.poi_distance_km ?? null,
            poi_distance_m: location.poi_distance_m ?? null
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
            const [userRows] = await dbQuery('SELECT * FROM user WHERE user_id = ?', [req.user.userId]);
            const userRowArr = userRows as any[];
            if (userRowArr.length > 0) {
                user = { ...userRowArr[0] };
                deviceId = user.device_id;
                // Get device serial_number if user has device_id
                if (user.device_id) {
                    const [deviceRows] = await dbQuery('SELECT serial_number FROM device WHERE device_id = ?', [user.device_id]);
                    const deviceRowArr = deviceRows as any[];
                    if (deviceRowArr.length > 0) {
                        user.serial_number = deviceRowArr[0].serial_number;
                    } else {
                        user.serial_number = null;
                    }
                    
                    // Determine online status based on ACTUAL data received from device in last 30 seconds
                    // Check GPS location data from location_log table
                    const [gpsRows] = await dbQuery(
                        `SELECT MAX(timestamp) as last_timestamp FROM location_log WHERE device_id = ? AND timestamp > DATE_SUB(NOW(), INTERVAL 30 SECOND)`,
                        [user.device_id]
                    );
                    const gpsRowArr = gpsRows as any[];
                    const hasRecentGPS = gpsRowArr.length > 0 && gpsRowArr[0].last_timestamp !== null;
                    
                    // Check sensor log data (obstacles, buttons, water detection, etc.)
                    const [sensorRows] = await dbQuery(
                        `SELECT MAX(timestamp) as last_timestamp FROM sensor_log WHERE device_id = ? AND timestamp > DATE_SUB(NOW(), INTERVAL 30 SECOND)`,
                        [user.device_id]
                    );
                    const sensorRowArr = sensorRows as any[];
                    const hasRecentSensor = sensorRowArr.length > 0 && sensorRowArr[0].last_timestamp !== null;
                    
                    // Device is online if it has sent GPS OR sensor data in last 30 seconds
                    const isOnline = hasRecentGPS || hasRecentSensor;
                    user.device_active = isOnline ? 1 : 0;
                    
                    // Get the most recent timestamp from either GPS or sensor data
                    const gpsTimestamp = gpsRowArr.length > 0 ? gpsRowArr[0].last_timestamp : null;
                    const sensorTimestamp = sensorRowArr.length > 0 ? sensorRowArr[0].last_timestamp : null;
                    const lastTimestamp = [gpsTimestamp, sensorTimestamp].filter(t => t).sort().pop();
                    user.last_heartbeat = lastTimestamp || null;
                    
                    console.log(`[Dashboard] Device ${user.device_id}: GPS=${hasRecentGPS}, Sensor=${hasRecentSensor}, Online=${isOnline}`);
                } else {
                    user.serial_number = null;
                }
            }
        }
        
        // Get basic dashboard data from device_status table instead of non-existent view
        let dashboardData = [];
        if (deviceId) {
            const [statusRows] = await dbQuery(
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
      return res.status(200).json({ success: true, data: [] });
    }
    const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
    const userRowArr = userRows as any[];
    if (!userRowArr.length || !userRowArr[0].device_id) {
      return res.status(200).json({ success: true, data: [] });
    }
    const deviceId = userRowArr[0].device_id;
    
    // Get latest battery status WITH voltage
    const [rows] = await dbQuery(`
      SELECT b.device_id, d.serial_number, b.battery_level, b.voltage, b.timestamp
      FROM battery_status b
      JOIN device d ON b.device_id = d.device_id
      WHERE b.device_id = ?
      ORDER BY b.timestamp DESC, b.battery_id DESC
      LIMIT 1
    `, [deviceId]);
    
    // Get device last online time (from activity_log or location_log)
    const [lastOnlineRows] = await dbQuery(`
      SELECT MAX(timestamp) as last_online 
      FROM activity_log 
      WHERE device_id = ?
      UNION
      SELECT MAX(timestamp) as last_online 
      FROM location_log 
      WHERE device_id = ?
      ORDER BY last_online DESC
      LIMIT 1
    `, [deviceId, deviceId]);
    
    const lastOnlineArr = lastOnlineRows as any[];
    const lastOnline = lastOnlineArr.length > 0 ? lastOnlineArr[0].last_online : null;
    
    const mappedRows = (rows as any[]).map((row: any) => ({
      ...row,
      battery_level: row.battery_level ?? null,
      voltage: row.voltage ?? null,
      timestamp: row.timestamp ?? null,
      last_online: lastOnline
    }));
    res.status(200).json({ success: true, data: mappedRows });
  } catch (error) {
    res.status(200).json({ success: true, data: [] });
  }
}

export const getRecentAlerts = async (req: AuthRequest, res: Response) => {
    res.status(200).json([]); // TODO: Implement real alert aggregation
};

export const getReflectorStatus = async (req: AuthRequest, res: Response) => {
    res.status(200).json([]); // TODO: Implement real reflector status aggregation
};

/**
 * Enhanced activity summary for USER ACTIVITIES ONLY
 * Shows latest user activities: walking, idle, running, etc
 * EXCLUDES sensor events (obstacles, vibrations, button presses, GSM status, water detection)
 * Those sensor events belong in the Sensor Logs component
 * Also calculates total distance traveled from GPS coordinates
 */
export const getActivitySummary = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(200).json({ 
                success: true, 
                data: [],
                summary: { totalDistance: 0, recentActivities: [] }
            });
        }

        const result = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowsArray = Array.isArray(result) ? result[0] : [];
        const userRowArr = Array.isArray(userRowsArray) ? userRowsArray : [];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ 
                success: true, 
                data: [],
                summary: { totalDistance: 0, recentActivities: [] }
            });
        }

        const deviceId = userRowArr[0].device_id;

        const [activityRows] = await dbQuery(`
            SELECT 
                id, 
                device_id, 
                event_type, 
                payload, 
                timestamp
            FROM activity_log
            WHERE device_id = ? 
            ORDER BY timestamp DESC
            LIMIT 10
        `, [deviceId]);
        const activities = (Array.isArray(activityRows) ? activityRows : []).map((row: any) => {
            let payload = {};
            try {
                payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {});
            } catch (e) {
                payload = {};
            }
            return {
                id: row.id,
                device_id: row.device_id,
                event_type: row.event_type,
                payload: payload,
                timestamp: row.timestamp,
                displayText: formatActivityDisplay(row.event_type, payload)
            };
        });

        // 2. Calculate total distance traveled from latest GPS locations
        const [locationRows] = await dbQuery(`
            SELECT latitude, longitude, timestamp
            FROM location_log
            WHERE device_id = ?
            ORDER BY timestamp DESC
            LIMIT 100
        `, [deviceId]);
        const locRowsArray = Array.isArray(locationRows) ? locationRows : [];

        let totalDistance = 0;
        if (locRowsArray && locRowsArray.length > 1) {
            const { calculateDistance } = await import('../utils/gpsUtils');
            for (let i = 0; i < locRowsArray.length - 1; i++) {
                const curr = locRowsArray[i] as RowDataPacket;
                const prev = locRowsArray[i + 1] as RowDataPacket;
                if (curr.latitude && curr.longitude && prev.latitude && prev.longitude) {
                    const dist = calculateDistance(
                        Number(curr.latitude),
                        Number(curr.longitude),
                        Number(prev.latitude),
                        Number(prev.longitude)
                    );
                    totalDistance += dist;
                }
            }
        }

        // Format distance for display
        const formatDistance = (meters: number) => {
            if (meters < 1000) return `${Math.round(meters)} m`;
            return `${(meters / 1000).toFixed(1)} km`;
        };

        res.status(200).json({ 
            success: true, 
            data: activities,
            summary: {
                totalDistance: totalDistance,
                distanceDisplay: formatDistance(totalDistance),
                latestActivity: activities[0] || null,
                activityCount: activities.length
            }
        });
    } catch (error) {
        console.error('[getActivitySummary ERROR]', error);
        res.status(200).json({ 
            success: true, 
            data: [],
            summary: { totalDistance: 0, recentActivities: [] }
        });
    }
}

/**
 * Helper function to format activity display text
 */
function formatActivityDisplay(eventType: string, payload: any): string {
    const distance = (payload as any)?.distance ?? '?';
    const direction = (payload as any)?.direction || 'N/A';
    const button = (payload as any)?.button || 'unknown';
    const pattern = (payload as any)?.pattern || '?';
    const duration_ms = (payload as any)?.duration_ms || 0;
    const connected = (payload as any)?.connected || false;
    const signal_strength = (payload as any)?.signal_strength || 0;
    const detected = (payload as any)?.detected || 0;
    const step_count = (payload as any)?.step_count || 0;
    const error_msg = (payload as any)?.error || 'unknown';

    switch (eventType) {
        case 'obstacle':
            return `🚧 Obstacle: ${distance} cm (${direction})`;
        case 'button_press':
            return `🔔 Button: ${button} pressed`;
        case 'vibration':
            return `📳 Vibration: Pattern ${pattern} (${duration_ms}ms)`;
        case 'gsm_status':
            return `📶 GSM: ${connected ? 'Connected' : 'Disconnected'} (${signal_strength}/31)`;
        case 'water_detected':
            return `💧 Water detected: ${detected ? 'Yes' : 'No'}`;
        case 'walking':
            return `🚶 Walking: ${step_count} steps`;
        case 'idle':
            return `⏸️ Idle`;
        case 'error':
            return `⚠️ Error: ${error_msg}`;
        default:
            return `📝 ${eventType}`;
    }
}

export const getWaterDetectorStatus = async (req: AuthRequest, res: Response) => {
    try {
        // Get current user's device_id
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user.' });
        }
        const deviceId = userRowArr[0].device_id;
        
        // Get latest water detector status ONLY for THIS user's device
        const [rows] = await dbQuery(`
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

/**
 * Get current and historical obstacle detection status
 * Shows distance, direction, and severity of obstacles detected
 */
export const getObstacleStatus = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(200).json({ success: true, current: null, history: [] });
        }

        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as RowDataPacket[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(200).json({ success: true, current: null, history: [] });
        }

        const deviceId = userRowArr[0].device_id;

        // Get current obstacle status from device_status table
        const [statusRows] = await dbQuery(
            `SELECT obstacle_distance, obstacle_severity, updated_at FROM device_status WHERE device_id = ?`,
            [deviceId]
        );

        let currentStatus = null;
        if (Array.isArray(statusRows) && statusRows.length > 0) {
            currentStatus = statusRows[0];
        }

        // Get recent obstacle events from sensor_log
        const [historyRows] = await dbQuery(`
            SELECT 
                sl.sens_log_id as id, 
                sl.device_id, 
                d.serial_number,
                sl.sensor_type as event_type, 
                sl.sensor_value as payload, 
                sl.timestamp
            FROM sensor_log sl
            JOIN device d ON sl.device_id = d.device_id
            WHERE sl.device_id = ? AND sl.sensor_type = 'obstacle'
            ORDER BY sl.timestamp DESC
            LIMIT 50
        `, [deviceId]);

        const history = (historyRows as any[]).map((row: any) => {
            let payload = {};
            try {
                payload = typeof row.payload === 'string' ? JSON.parse(row.payload) : (row.payload || {});
            } catch (e) {
                payload = {};
            }
            return {
                id: row.id,
                device_id: row.device_id,
                serial_number: row.serial_number,
                event_type: row.event_type,
                distance: (payload as any)?.distance ?? 0,
                direction: (payload as any)?.direction ?? null,
                timestamp: row.timestamp
            };
        });

        res.status(200).json({
            success: true,
            current: currentStatus,
            history: history
        });
    } catch (error) {
        console.error('[getObstacleStatus ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch obstacle status',
            error: error instanceof Error ? error.message : error
        });
    }
}

// ============================================================
// USER ACCOUNT ACTIVITY ENDPOINTS
// ============================================================

/**
 * Get user activity summary - latest user account action
 * For the Recent Activity card header
 */
export const getUserActivitySummary = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const [rows] = await dbQuery(
            `SELECT action_type, payload, timestamp 
             FROM user_activity_log 
             WHERE user_id = ? 
             ORDER BY timestamp DESC 
             LIMIT 1`,
            [userId]
        );

        const activities = rows as RowDataPacket[];
        if (activities.length === 0) {
            return res.status(200).json({
                success: true,
                data: {
                    action_type: null,
                    timestamp: null,
                    message: 'No recent activity'
                }
            });
        }

        const latest = activities[0];
        const actionMessages: { [key: string]: string } = {
            'login': 'Logged in',
            'logout': 'Logged out',
            'register': 'Created account',
            'verifyEmail': 'Verified email',
            'changePassword': 'Changed password',
            'resetPassword': 'Reset password',
            'forgotPassword': 'Requested password reset',
            'profile_updated': 'Updated profile',
            'avatar_changed': 'Changed avatar',
            'relationship_updated': 'Updated relationship',
            'blind_profile_updated': 'Updated blind profile',
            'emergency_alert_triggered': 'Triggered emergency alert'
        };

        res.status(200).json({
            success: true,
            data: {
                action_type: latest.action_type,
                message: actionMessages[latest.action_type] || latest.action_type,
                timestamp: latest.timestamp,
                payload: latest.payload
            }
        });
    } catch (error) {
        console.error('[getUserActivitySummary ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user activity summary',
            error: error instanceof Error ? error.message : error
        });
    }
};

/**
 * Get user activity log - list of recent user account actions
 * For the Recent Activity card list
 */
export const getUserActivityLog = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ message: 'Unauthorized' });
        }

        const limit = parseInt(req.query.limit as string) || 10;
        const offset = parseInt(req.query.offset as string) || 0;

        const [rows] = await dbQuery(
            `SELECT id, action_type, payload, timestamp 
             FROM user_activity_log 
             WHERE user_id = ? 
             ORDER BY timestamp DESC 
             LIMIT ? OFFSET ?`,
            [userId, limit, offset]
        );

        const activities = rows as RowDataPacket[];
        
        const actionMessages: { [key: string]: string } = {
            'login': 'Logged in',
            'logout': 'Logged out',
            'register': 'Created account',
            'verifyEmail': 'Verified email',
            'changePassword': 'Changed password',
            'resetPassword': 'Reset password',
            'forgotPassword': 'Requested password reset',
            'profile_updated': 'Updated profile',
            'avatar_changed': 'Changed avatar',
            'relationship_updated': 'Updated relationship',
            'emergency_alert_triggered': 'Triggered emergency alert'
        };

        const formattedActivities = activities.map((activity) => ({
            id: activity.id,
            action_type: activity.action_type,
            message: actionMessages[activity.action_type] || activity.action_type,
            timestamp: activity.timestamp,
            payload: activity.payload
        }));

        res.status(200).json({
            success: true,
            data: formattedActivities,
            count: formattedActivities.length
        });
    } catch (error) {
        console.error('[getUserActivityLog ERROR]', error);
        res.status(500).json({
            success: false,
            message: 'Failed to fetch user activity log',
            error: error instanceof Error ? error.message : error
        });
    }
};

/**
 * Get device connectivity status
 * Checks last sensor/location activity to determine if device is online
 */
export const getDeviceConnectivity = async (req: AuthRequest, res: Response) => {
    try {
        const userId = req.user?.userId;
        if (!userId) {
            return res.status(401).json({ success: false, message: 'Unauthorized' });
        }

        // Get user's device
        const [userRows] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        const userRowArr = userRows as any[];
        if (!userRowArr.length || !userRowArr[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device assigned' });
        }
        const deviceId = userRowArr[0].device_id;

        // Check last sensor/location activity
        const [lastActivity] = await dbQuery(`
            SELECT 
                MAX(CASE 
                    WHEN table_name = 'sensor_log' THEN timestamp 
                END) as last_sensor,
                MAX(CASE 
                    WHEN table_name = 'location_log' THEN timestamp 
                END) as last_location
            FROM (
                SELECT timestamp, 'sensor_log' as table_name FROM sensor_log WHERE device_id = ?
                UNION ALL
                SELECT timestamp, 'location_log' as table_name FROM location_log WHERE device_id = ?
            ) AS combined
        `, [deviceId, deviceId]);

        const lastActivityData = lastActivity as any[];
        const lastActivityTime = lastActivityData?.[0]?.last_sensor || lastActivityData?.[0]?.last_location;
        
        const isOnline = lastActivityTime 
            ? (Date.now() - new Date(lastActivityTime).getTime()) < (5 * 60 * 1000)  // 5 minute threshold
            : false;
        
        const minutesAgo = lastActivityTime 
            ? Math.floor((Date.now() - new Date(lastActivityTime).getTime()) / (1000 * 60))
            : null;

        res.status(200).json({
            success: true,
            data: {
                device_id: deviceId,
                is_online: isOnline,
                last_activity: lastActivityTime,
                minutes_since_activity: minutesAgo,
                status_text: isOnline ? 'Online' : `Offline (${minutesAgo} min ago)`
            }
        });
    } catch (error) {
        console.error('[getDeviceConnectivity Error]', error);
        res.status(500).json({ 
            success: false, 
            message: 'Failed to fetch device connectivity',
            error: error instanceof Error ? error.message : error
        });
    }
};



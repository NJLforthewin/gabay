import { ResultSetHeader } from 'mysql2';
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import pool from '../../db/db';
import { reverseGeocodeNominatim, findNearestPOI } from '../utils/reverseGeocode';

export const getDeviceInfoById = async (req: AuthRequest, res: Response) => {
    const { deviceId } = req.params;
    if (!deviceId) {
        return res.status(400).json({ error: 'Missing deviceId parameter' });
    }
    try {
        // Get device basic info
        const [deviceRows] = await pool.query(
            `SELECT d.device_id, d.serial_number FROM device d
             WHERE d.device_id = ?
             LIMIT 1`,
            [deviceId]
        );
        
        if (!deviceRows || (deviceRows as any[]).length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        const device = (deviceRows as any[])[0];
        
        // Get device status
        try {
            const [statusRows] = await pool.query(
                `SELECT * FROM device_status WHERE device_id = ? LIMIT 1`,
                [deviceId]
            );
            if (statusRows && (statusRows as any[]).length > 0) {
                Object.assign(device, (statusRows as any[])[0]);
            }
        } catch (statusErr) {
            console.error('[getDeviceInfoById - status fetch error]', statusErr);
        }
        
        // Also attempt to fetch latest location entry for this device (if any)
        try {
            const [locRows]: [any[], any] = await pool.query(
                `SELECT * FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`,
                [deviceId]
            );
            if (Array.isArray(locRows) && locRows.length > 0) {
                const loc = locRows[0];
                // Merge location fields into device response where appropriate
                device.latitude = loc.latitude ?? device.latitude ?? null;
                device.longitude = loc.longitude ?? device.longitude ?? null;
                device.location_timestamp = loc.timestamp ?? device.location_timestamp ?? null;
                device.street_name = loc.street_name ?? device.street_name ?? null;
                device.city_name = loc.city_name ?? device.city_name ?? null;
                device.place_name = loc.place_name ?? device.place_name ?? null;
                device.context_tag = loc.context_tag ?? device.context_tag ?? null;
                device.poi_name = loc.poi_name ?? device.poi_name ?? null;
                device.poi_type = loc.poi_type ?? device.poi_type ?? null;
                device.poi_lat = loc.poi_lat ?? device.poi_lat ?? null;
                device.poi_lon = loc.poi_lon ?? device.poi_lon ?? null;
                device.poi_distance_km = loc.poi_distance_km ?? device.poi_distance_km ?? null;
                device.poi_distance_m = loc.poi_distance_m ?? device.poi_distance_m ?? null;
            }
        } catch (locErr) {
            console.error('[getDeviceInfoById - location fetch error]', locErr);
            // continue without location data
        }
        
        res.status(200).json({
            ...device,
            street_name: device.street_name ?? null,
            place_name: device.place_name ?? null,
            context_tag: device.context_tag ?? null,
            city_name: device.city_name ?? null,
            serial_number: device.serial_number ?? null
        });
    } catch (error) {
        console.error('[getDeviceInfoById Error]', error);
        return res.status(500).json({ message: 'Failed to fetch device info by id' });
    }
};
export const getLocationHistoryBySerial = async (req: AuthRequest, res: Response) => {
    const { serial_number } = req.params;
    if (!serial_number) {
        return res.status(400).json({ success: false, message: 'Missing serial_number parameter' });
    }
    try {
        // Always join device table to get serial_number
        const sql = `SELECT ll.*, d.serial_number FROM location_log ll LEFT JOIN device d ON ll.device_id = d.device_id WHERE d.serial_number = ? ORDER BY ll.timestamp DESC LIMIT 100`;
        const queryResult = await pool.query(sql, [serial_number]);
        const rows = Array.isArray(queryResult[0]) ? queryResult[0] : [];
        // Ensure every row has serial_number from device table
        const mapped = rows.map((row: any) => ({
            ...row,
            serial_number: row.serial_number ?? null
        }));
        return res.json({ success: true, data: mapped });
    } catch (error) {
        console.error('[LocationHistoryBySerial SQL Error]', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch location history by serial' });
    }
};

// New: Location history filtering endpoint
export const getLocationLogs = async (req: AuthRequest, res: Response) => {
    // Query params: startDate, endDate, deviceId, eventType
    const { startDate, endDate, deviceId, eventType } = req.query;
    const pool = require('../../db/db').default;
    let queryStr = 'SELECT ll.*, d.serial_number FROM location_log ll LEFT JOIN device d ON ll.device_id = d.device_id WHERE 1=1';
    const params: any[] = [];
    if (deviceId) {
        queryStr += ' AND ll.device_id = ?';
        params.push(deviceId);
    }
    if (eventType) {
        queryStr += ' AND ll.event_type = ?';
        params.push(eventType);
    }
    if (startDate && endDate) {
        queryStr += ' AND ll.timestamp BETWEEN ? AND ?';
        params.push(startDate, endDate);
    }
    queryStr += ' ORDER BY ll.timestamp DESC LIMIT 100';
    try {
        const queryResult = await pool.query(queryStr, params);
        const rows = Array.isArray(queryResult[0]) ? queryResult[0] : [];
        res.json({ success: true, data: rows });
    } catch (error) {
        res.status(500).json({ success: false, message: 'Failed to fetch location logs', error });
    }
};

// Get latest device info including POI fields
export const getDeviceInfo = async (req: AuthRequest, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res.status(401).json({ message: 'Unauthorized: No userId in token' });
    }
    try {
        // Get device_id for authenticated user
        const [userRows]: [any[], any] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        if (!userRows || userRows.length === 0 || !userRows[0].device_id) {
            return res.status(404).json({ message: 'No device found for user' });
        }
        const deviceId = userRows[0].device_id;
        
        // Get device basic info
        const [deviceRows] = await pool.query(
            `SELECT d.device_id, d.serial_number FROM device d WHERE d.device_id = ? LIMIT 1`,
            [deviceId]
        );
        
        if (!deviceRows || (deviceRows as any[]).length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        const device = (deviceRows as any[])[0];
        
        // Get device status
        try {
            const [statusRows] = await pool.query(
                `SELECT * FROM device_status WHERE device_id = ? LIMIT 1`,
                [deviceId]
            );
            if (statusRows && (statusRows as any[]).length > 0) {
                Object.assign(device, (statusRows as any[])[0]);
            }
        } catch (statusErr) {
            console.error('[getDeviceInfo - status fetch error]', statusErr);
        }
        
        // Get latest location
        try {
            const [locRows] = await pool.query(
                `SELECT latitude, longitude, altitude, speed, heading, accuracy, signal_strength, 
                        street_name, place_name, context_tag, city_name, timestamp 
                 FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`,
                [deviceId]
            );
            if (locRows && (locRows as any[]).length > 0) {
                Object.assign(device, (locRows as any[])[0]);
            }
        } catch (locErr) {
            console.error('[getDeviceInfo - location fetch error]', locErr);
        }
        
        res.status(200).json({
            ...device,
            street_name: device.street_name ?? null,
            place_name: device.place_name ?? null,
            context_tag: device.context_tag ?? null,
            city_name: device.city_name ?? null,
            serial_number: device.serial_number ?? null
        });
    } catch (error) {
        console.error('[getDeviceInfo Error]', error);
        return res.status(500).json({ message: 'Failed to fetch device info' });
    }
};
export const getLocationHistory = async (req: AuthRequest, res: Response) => {
    const userId = req.user?.userId;
    if (!userId) {
        return res.status(401).json({ success: false, message: 'Unauthorized: No userId in token' });
    }
    try {
        // Get device_id for authenticated user
        const [userRows]: [any[], any] = await pool.query('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        if (!userRows || userRows.length === 0 || !userRows[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user' });
        }
        const deviceId = userRows[0].device_id;
        const sql = `SELECT * FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 100`;
        const [rows] = await pool.query(sql, [deviceId]);
        return res.json({ success: true, data: rows });
    } catch (error) {
        console.error('[LocationHistory SQL Error]', error);
        return res.status(500).json({ success: false, message: 'Failed to fetch location history' });
    }
};

// TODO: integrate with IoT device data stream
export const getAllLocations = async (req: AuthRequest, res: Response) => {
    try {
        const [rows] = await pool.query('SELECT * FROM location');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const getLocationById = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const [rows] = await pool.query('SELECT * FROM location WHERE location_id = ?', [id]);
        const locations = rows as any[];
        if (locations.length === 0) return res.status(404).json({ message: 'Location not found' });
        res.json(locations[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
// Get latest device info including POI fields
const getDeviceInfo = async (req: Request, res: Response) => {
    const { deviceId } = req.params;
    if (!deviceId) {
        return res.status(400).json({ message: 'Missing deviceId parameter' });
    }
    try {
        // Get latest location log for device
        const sql = `SELECT * FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`;
        const [rows]: [any[], any] = await pool.query(sql, [deviceId]);
        if (!rows || rows.length === 0) {
            return res.status(404).json({ message: 'No location found for device' });
        }
        // Return all fields including POI
        return res.json(rows[0]);
    } catch (error) {
        console.error('[getDeviceInfo Error]', error);
        return res.status(500).json({ message: 'Failed to fetch device info' });
    }
};

    }
};

export const createLocation = async (req: AuthRequest, res: Response) => {
    try {
            // Accept and validate contextual fields for location tracking
            const {
                device_id,
                latitude,
                longitude,
                altitude,
                speed,
                heading,
                accuracy,
                signal_strength,
                street_name,
                city_name,
                place_name,
                context_tag,
                timestamp
            } = req.body;

            if (!device_id || latitude === undefined || longitude === undefined) {
                return res.status(400).json({ message: 'Missing required location fields' });
            }

            // Always fetch serial_number from device table using device_id
            let serial_number: string | null = null;
            try {
                const [deviceRows]: [any[], any] = await pool.query('SELECT serial_number FROM device WHERE device_id = ?', [device_id]);
                if (deviceRows && deviceRows.length > 0) {
                    serial_number = deviceRows[0].serial_number ?? null;
                } else {
                    serial_number = null;
                }
            } catch (err) {
                console.error('[SerialNumber Fetch Error]', err);
                serial_number = null;
        }

        // If any contextual field is missing, perform reverse geocoding
    let finalStreet = street_name;
    let finalCity = city_name;
    let finalPlace = place_name;
    let finalContext = context_tag;
        let poi_name = null, poi_type = null, poi_distance_km = null, poi_distance_m = null, poi_lat = null, poi_lon = null;
        let geo = null;
        let finalBarangay = null;
        if (!street_name || !city_name || !place_name || !context_tag || !req.body.barangay) {
            geo = await reverseGeocodeNominatim(latitude, longitude);
            finalStreet = finalStreet || geo.street_name;
            finalCity = finalCity || geo.city_name;
            finalPlace = finalPlace || geo.place_name;
            finalContext = finalContext || geo.context_tag;
            finalBarangay = req.body.barangay || geo.barangay || null;
        } else {
            finalBarangay = req.body.barangay;
        }
        // Always set a default street name if missing
        if (!finalStreet) {
            finalStreet = 'Unknown Street';
        }
        // Always try to get POI info from reverse geocode (if not already done)
        if (!geo) geo = await reverseGeocodeNominatim(latitude, longitude);
        poi_name = geo.poi_name;
        poi_type = geo.poi_type;
        poi_distance_km = geo.poi_distance_km;
        poi_distance_m = geo.poi_distance_m;
        poi_lat = geo.poi_lat;
        poi_lon = geo.poi_lon;

        // If no POI found, use findNearestPOI to get the closest POI of any type within 2km, then 20km if still not found
        if (!poi_name && latitude && longitude) {
            let nearestPOI = await findNearestPOI(latitude, longitude, 2000);
            if (!nearestPOI) {
                // Try with a much larger radius (20km)
                nearestPOI = await findNearestPOI(latitude, longitude, 20000);
            }
            if (nearestPOI) {
                poi_name = nearestPOI.poi_name;
                poi_type = nearestPOI.poi_type;
                poi_distance_km = nearestPOI.poi_distance_km;
                poi_distance_m = nearestPOI.poi_distance_m;
                poi_lat = nearestPOI.poi_lat;
                poi_lon = nearestPOI.poi_lon;
            } else {
                // Fallback values if no POI found
                poi_name = 'No POI found nearby';
                poi_type = 'none';
                poi_distance_km = -1;
                poi_distance_m = -1;
                poi_lat = null;
                poi_lon = null;
                console.log('[POI Fallback] No POI found for lat:', latitude, 'lon:', longitude);
            }
        }
        // Log POI fields for debugging (after assignment, inside correct scope)
        console.log('[POI Debug]', {
            poi_name: poi_name ?? null,
            poi_type: poi_type ?? null,
            poi_distance_km: poi_distance_km ?? null,
            poi_distance_m: poi_distance_m ?? null,
            poi_lat: poi_lat ?? null,
            poi_lon: poi_lon ?? null
        });

        // Build location object for insertion, including POI fields
    console.log('[LocationController] finalBarangay to insert:', finalBarangay);
        const location = {
            device_id,
            serial_number: serial_number ?? null, // always from device table
            latitude,
            longitude,
            altitude: altitude ?? null,
            speed: speed ?? null,
            heading: heading ?? null,
            accuracy: accuracy ?? null,
            signal_strength: signal_strength ?? null,
            street_name: finalStreet ?? null,
            barangay: finalBarangay ?? null,
            city_name: finalCity ?? null,
            place_name: finalPlace ?? null,
            context_tag: finalContext ?? null,
            timestamp,
            poi_name: poi_name ?? null,
            poi_type: poi_type ?? null,
            poi_distance_m: poi_distance_m ?? null,
            poi_distance_km: poi_distance_km ?? null,
            poi_lat: poi_lat ?? null,
            poi_lon: poi_lon ?? null,
            poi_distance: poi_distance_km ?? null
        };
        console.log('[LocationLog Insert]', location);
        const [result] = await pool.query('INSERT INTO location_log SET ?', [location]);
        const insertResult = result as ResultSetHeader;
        res.status(201).json({
            log_id: insertResult.insertId,
            ...location
        });

        // Emit real-time update if valid coordinates
        if (device_id && latitude && longitude) {
            const io = req.app.get('io');
            if (io) {
                io.emit('location_update', {
                    device_id,
                    serial_number,
                    latitude,
                    longitude,
                    street_name: finalStreet,
                    city_name: finalCity,
                    place_name: finalPlace,
                    context_tag: finalContext,
                    timestamp: timestamp || new Date().toISOString(),
                    poi_name,
                    poi_type,
                    poi_distance_km,
                    poi_distance_m,
                    poi_lat,
                    poi_lon
                });
                console.log(`📡 Emitting location_update for device ${device_id}`);
            }
        }
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const updateLocation = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const location = req.body;
        const [result] = await pool.query('UPDATE location SET ? WHERE location_id = ?', [location, id]);
        const updateResult = result as ResultSetHeader;
        if (updateResult.affectedRows === 0) return res.status(404).json({ message: 'Location not found' });
        res.json({ location_id: id, ...location });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const deleteLocation = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const [result] = await pool.query('DELETE FROM location WHERE location_id = ?', [id]);
        const deleteResult = result as ResultSetHeader;
        if (deleteResult.affectedRows === 0) return res.status(404).json({ message: 'Location not found' });
        res.json({ message: 'Location deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

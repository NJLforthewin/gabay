import { ResultSetHeader } from 'mysql2';
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query as dbQuery } from '../utils/db';
import { reverseGeocodeNominatim, findNearestPOI } from '../utils/reverseGeocode';
import { haversineDistance } from '../utils/distanceCalculations';
import { getMapMatchedWaypoints, Waypoint } from '../utils/mapboxMapMatching';

// Smart Filter Configuration
const DISTANCE_THRESHOLD_METERS = 20;  // Save if moved > 20 meters
const HEARTBEAT_THRESHOLD_MINUTES = 5; // Force save every 5 minutes

/**
 * Helper: Convert kilometers to meters
 */
const kmToMeters = (km: number): number => km * 1000;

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

export const getDeviceInfoById = async (req: AuthRequest, res: Response) => {
    const { deviceId } = req.params;
    if (!deviceId) {
        return res.status(400).json({ error: 'Missing deviceId parameter' });
    }
    try {
        // Get device basic info
        const deviceResult = await dbQuery(
            `SELECT d.device_id, d.serial_number FROM device d
             WHERE d.device_id = ?
             LIMIT 1`,
            [deviceId]
        );
        const deviceRows = Array.isArray(deviceResult) ? deviceResult[0] : deviceResult.rows;
        
        if (!deviceRows || (deviceRows as any[]).length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        const device = (deviceRows as any[])[0];
        
        // Get device status
        try {
            const statusResult = await dbQuery(
                `SELECT * FROM device_status WHERE device_id = ? LIMIT 1`,
                [deviceId]
            );
            const statusRows = Array.isArray(statusResult) ? statusResult[0] : statusResult.rows;
            if (statusRows && (statusRows as any[]).length > 0) {
                Object.assign(device, (statusRows as any[])[0]);
            }
        } catch (statusErr) {
            console.error(formatLog('⚠️', 'Status data unavailable'));
        }
        
        // Also attempt to fetch latest location entry for this device (if any)
        try {
            const locResult = await dbQuery(
                `SELECT * FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`,
                [deviceId]
            );
            const locRows = Array.isArray(locResult) ? locResult[0] : locResult.rows;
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
            console.error(formatLog('⚠️', 'Location data unavailable'));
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
        console.error(formatLog('❌', 'Device information retrieval failed'));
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
        const [rows]: [any[], any] = await dbQuery(sql, [serial_number]);
        // Ensure every row has serial_number from device table
        const mapped = rows.map((row: any) => ({
            ...row,
            serial_number: row.serial_number ?? null
        }));
        return res.json({ success: true, data: mapped });
    } catch (error) {
        console.error(formatLog('❌', 'Location history retrieval failed'));
        return res.status(500).json({ success: false, message: 'Failed to fetch location history by serial' });
    }
};

// New: Location history filtering endpoint
export const getLocationLogs = async (req: AuthRequest, res: Response) => {
    // Query params: startDate, endDate, deviceId, eventType
    const { startDate, endDate, deviceId, eventType } = req.query;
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
        const [rows] = await dbQuery(queryStr, params);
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
        const [userRows]: [any[], any] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        if (!userRows || userRows.length === 0 || !userRows[0].device_id) {
            return res.status(404).json({ message: 'No device found for user' });
        }
        const deviceId = userRows[0].device_id;
        
        // Get device basic info
        const [deviceRows] = await dbQuery(
            `SELECT d.device_id, d.serial_number FROM device d WHERE d.device_id = ? LIMIT 1`,
            [deviceId]
        );
        
        if (!deviceRows || (deviceRows as any[]).length === 0) {
            return res.status(404).json({ error: 'Device not found' });
        }
        
        const device = (deviceRows as any[])[0];
        
        // Get device status
        try {
            const [statusRows] = await dbQuery(
                `SELECT * FROM device_status WHERE device_id = ? LIMIT 1`,
                [deviceId]
            );
            if (statusRows && (statusRows as any[]).length > 0) {
                Object.assign(device, (statusRows as any[])[0]);
            }
        } catch (statusErr) {
            console.error(formatLog('⚠️', 'Status data unavailable'));
        }
        
        // Get latest location
        try {
            const [locRows] = await dbQuery(
                `SELECT latitude, longitude, altitude, speed, heading, accuracy, signal_strength, 
                        street_name, place_name, context_tag, city_name, timestamp 
                 FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 1`,
                [deviceId]
            );
            if (locRows && (locRows as any[]).length > 0) {
                Object.assign(device, (locRows as any[])[0]);
            }
        } catch (locErr) {
            console.error(formatLog('⚠️', 'Location data unavailable'));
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
        const [userRows]: [any[], any] = await dbQuery('SELECT device_id FROM user WHERE user_id = ?', [userId]);
        if (!userRows || userRows.length === 0 || !userRows[0].device_id) {
            return res.status(404).json({ success: false, message: 'No device found for user' });
        }
        const deviceId = userRows[0].device_id;
        const sql = `SELECT * FROM location_log WHERE device_id = ? ORDER BY timestamp DESC LIMIT 100`;
        const [rows] = await dbQuery(sql, [deviceId]);
        return res.json({ success: true, data: rows });
    } catch (error) {
        console.error(formatLog('❌', 'Location history retrieval failed'));
        return res.status(500).json({ success: false, message: 'Failed to fetch location history' });
    }
};

// TODO: integrate with IoT device data stream
export const getAllLocations = async (req: AuthRequest, res: Response) => {
    try {
        const [rows] = await dbQuery('SELECT * FROM location');
        res.json(rows);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const getLocationById = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const [rows] = await dbQuery('SELECT * FROM location WHERE location_id = ?', [id]);
        const locations = rows as any[];
        if (locations.length === 0) return res.status(404).json({ message: 'Location not found' });
        res.json(locations[0]);
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

export const createLocation = async (req: AuthRequest, res: Response) => {
    try {
        // STEP 1: Validate input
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

        // STEP 2: Fetch serial number
        let serial_number: string | null = null;
        try {
            const deviceResult = await dbQuery(
                'SELECT serial_number FROM device WHERE device_id = ?',
                [device_id]
            );
            // Support both tuple and object return formats
            const deviceRows = Array.isArray(deviceResult) ? deviceResult[0] : deviceResult.rows;
            if (deviceRows && deviceRows.length > 0) {
                serial_number = deviceRows[0].serial_number ?? null;
            }
        } catch (err) {
            console.error(formatLog('⚠️', 'Serial number lookup failed'));
            serial_number = null;
        }

        // ============================================
        // STEP 3: SMART FILTER - Decide if we should save
        // ============================================
        let shouldSave = true;  // Default: save (first location ever)
        let distanceMoved_m = 0;
        let minutesSinceLast = 0;
        let filterReason = 'First location';

        try {
            // Get the last location for this device
            const lastResult = await dbQuery(
                `SELECT latitude, longitude, timestamp 
                 FROM location_log 
                 WHERE device_id = ? 
                 ORDER BY timestamp DESC 
                 LIMIT 1`,
                [device_id]
            );
            // Support both tuple and object return formats
            const lastRows = Array.isArray(lastResult) ? lastResult[0] : lastResult.rows;

            if (lastRows && lastRows.length > 0) {
                const lastLog = lastRows[0];

                // Calculate distance moved (in meters)
                const distanceKm = haversineDistance(
                    parseFloat(lastLog.latitude),
                    parseFloat(lastLog.longitude),
                    latitude,
                    longitude
                );
                distanceMoved_m = kmToMeters(distanceKm);

                // Calculate time elapsed (in minutes)
                const now = new Date();
                const lastTime = new Date(lastLog.timestamp);
                minutesSinceLast = (now.getTime() - lastTime.getTime()) / 1000 / 60;

                // DECISION: Save if moved OR heartbeat triggered
                if (
                    distanceMoved_m >= DISTANCE_THRESHOLD_METERS ||
                    minutesSinceLast >= HEARTBEAT_THRESHOLD_MINUTES
                ) {
                    shouldSave = true;
                    filterReason =
                        distanceMoved_m >= DISTANCE_THRESHOLD_METERS
                            ? `Movement detected (${distanceMoved_m.toFixed(1)}m)`
                            : `Heartbeat (${minutesSinceLast.toFixed(1)}min elapsed)`;
                } else {
                    shouldSave = false;
                    filterReason = `Too close & recent (${distanceMoved_m.toFixed(1)}m, ${minutesSinceLast.toFixed(2)}min)`;
                }
            }
        } catch (filterErr) {
            console.error(formatLog('⚠️', 'Smart filter processing failed'));
            shouldSave = true; // Default to save on error
        }

        // Log the filter decision
        if (!shouldSave) {
            console.log(formatLog('⏩', 'Location data filtered'));
        }

        // ============================================
        // STEP 4: CONDITIONAL GEOCODING (Only if saving)
        // ============================================
        let finalStreet = street_name;
        let finalCity = city_name;
        let finalPlace = place_name;
        let finalContext = context_tag;
        let finalBarangay = req.body.barangay ?? null;
        let poi_name = null,
            poi_type = null,
            poi_distance_km = null,
            poi_distance_m = null,
            poi_lat = null,
            poi_lon = null;

        if (shouldSave) {
            // Only run expensive geocoding if we're actually saving
            try {
                const geo = await reverseGeocodeNominatim(latitude, longitude);

                finalStreet = finalStreet || geo.street_name || 'Unknown Street';
                finalCity = finalCity || geo.city_name;
                finalPlace = finalPlace || geo.place_name;
                finalContext = finalContext || geo.context_tag;
                finalBarangay = finalBarangay || geo.barangay || null;

                // Get POI data
                let nearestPOI = null;
                if (!geo.poi_name) {
                    nearestPOI = await findNearestPOI(latitude, longitude, 2000);
                    if (!nearestPOI) {
                        nearestPOI = await findNearestPOI(latitude, longitude, 20000);
                    }
                }

                if (nearestPOI) {
                    poi_name = nearestPOI.poi_name;
                    poi_type = nearestPOI.poi_type;
                    poi_distance_km = nearestPOI.poi_distance_km;
                    poi_distance_m = nearestPOI.poi_distance_m;
                    poi_lat = nearestPOI.poi_lat;
                    poi_lon = nearestPOI.poi_lon;
                } else {
                    poi_name = geo.poi_name || 'No POI found';
                    poi_type = geo.poi_type || 'none';
                    poi_distance_km = -1;
                    poi_distance_m = -1;
                    poi_lat = null;
                    poi_lon = null;
                }

                console.log(formatLog('📍', 'Location data enriched'));
            } catch (geoErr) {
                console.error(formatLog('⚠️', 'Location enrichment partial'));
                // Continue with partial data
                finalStreet = finalStreet || 'Unknown Street';
            }
        } else {
            // Skipping geocoding - use null/placeholder values
            console.log(formatLog('ℹ️', 'Location processing optimized'));
        }

        // ============================================
        // STEP 5: BUILD LOCATION OBJECT
        // ============================================
        // Ensure timestamp is never undefined or null
        const finalTimestamp = timestamp && typeof timestamp === 'string' && timestamp.trim() !== ''
            ? timestamp
            : new Date().toISOString();
        
        const location = {
            device_id,
            serial_number: serial_number ?? null,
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
            timestamp: finalTimestamp,
            poi_name: poi_name ?? null,
            poi_type: poi_type ?? null,
            poi_distance_m: poi_distance_m ?? null,
            poi_distance_km: poi_distance_km ?? null,
            poi_lat: poi_lat ?? null,
            poi_lon: poi_lon ?? null,
            poi_distance: poi_distance_km ?? null
        };

        // ============================================
        // STEP 6: CONDITIONAL DATABASE INSERT
        // ============================================
        let insertId = null;
        if (shouldSave) {
            try {
                const insertQuery = `
                    INSERT INTO location_log (
                        device_id, serial_number, latitude, longitude, altitude, speed, heading, accuracy,
                        signal_strength, street_name, barangay, city_name, place_name, context_tag,
                        poi_name, poi_type, poi_distance_m, poi_distance_km, poi_lat, poi_lon,
                        timestamp
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                `;
                
                // Sanitize all values to convert undefined to null (MySQL2 requirement)
                const insertValues = [
                    location.device_id ?? null,
                    location.serial_number ?? null,
                    location.latitude ?? null,
                    location.longitude ?? null,
                    location.altitude ?? null,
                    location.speed ?? null,
                    location.heading ?? null,
                    location.accuracy ?? null,
                    location.signal_strength ?? null,
                    location.street_name ?? null,
                    location.barangay ?? null,
                    location.city_name ?? null,
                    location.place_name ?? null,
                    location.context_tag ?? null,
                    location.poi_name ?? null,
                    location.poi_type ?? null,
                    location.poi_distance_m ?? null,
                    location.poi_distance_km ?? null,
                    location.poi_lat ?? null,
                    location.poi_lon ?? null,
                    location.timestamp ?? null
                ];
                
                const result = await dbQuery(insertQuery, insertValues);
                insertId = result.insertId || null;
                console.log(formatLog('✓', 'Location data saved successfully'));
            } catch (insertErr) {
                console.error(formatLog('❌', 'Location data save failed'));
                throw insertErr;
            }
        } else {
            console.log(formatLog('⏩', 'Location update skipped'));
        }

        // ============================================
        // STEP 7: GET WAYPOINTS VIA MAP MATCHING
        // ============================================
        let waypoints: Waypoint[] = [{
            latitude,
            longitude,
            distance: 0,
            bearing: 0
        }];

        try {
            // Get previous location for context
            let prevLat: number | undefined;
            let prevLng: number | undefined;
            
            try {
                const prevResult = await dbQuery(
                    `SELECT latitude, longitude FROM location_log 
                     WHERE device_id = ? 
                     ORDER BY timestamp DESC 
                     LIMIT 1`,
                    [device_id]
                );
                const prevRows = Array.isArray(prevResult) ? prevResult[0] : prevResult.rows;
                if (prevRows && prevRows.length > 0) {
                    prevLat = parseFloat(prevRows[0].latitude);
                    prevLng = parseFloat(prevRows[0].longitude);
                }
            } catch (prevErr) {
                console.warn(formatLog('⚠️', 'Could not fetch previous location for context'));
            }

            // Call Mapbox Map Matching to snap to roads
            waypoints = await getMapMatchedWaypoints(latitude, longitude, prevLat, prevLng);
            console.log(formatLog('🛣️', `Map Matched: ${waypoints.length} waypoints extracted`));
        } catch (waypointErr) {
            console.error(formatLog('⚠️', 'Map Matching failed, using single point'));
            waypoints = [{
                latitude,
                longitude,
                distance: 0,
                bearing: 0
            }];
        }

        // ============================================
        // STEP 8: SOCKET.IO EMIT (ALWAYS RUNS)
        // ============================================
        if (device_id && latitude && longitude) {
            const io = req.app.get('io');
            if (io) {
                io.emit('location_update', {
                    device_id,
                    serial_number,
                    latitude,
                    longitude,
                    waypoints, // NEW: Array of road-snapped waypoints
                    street_name: finalStreet || 'Updating...',
                    city_name: finalCity || '...',
                    place_name: finalPlace,
                    context_tag: finalContext,
                    timestamp: timestamp || new Date().toISOString(),
                    poi_name,
                    poi_type,
                    poi_distance_km,
                    poi_distance_m,
                    poi_lat,
                    poi_lon,
                    _is_saved: shouldSave,
                    _filter_reason: filterReason
                });
                console.log(formatLog('📡', `Location update transmitted with ${waypoints.length} waypoints`));
            }
        }

        // ============================================
        // STEP 8: RETURN RESPONSE
        // ============================================
        return res.status(201).json({
            message: shouldSave ? 'Location saved' : 'Location received (not saved)',
            log_id: insertId,
            saved: shouldSave,
            device_id,
            latitude,
            longitude,
            _debug: {
                shouldSave,
                distanceMoved_m: `${distanceMoved_m.toFixed(1)}m`,
                minutesSinceLast: `${minutesSinceLast.toFixed(2)}min`,
                reason: filterReason,
                geocodingSkipped: !shouldSave
            }
        });

    } catch (error) {
        console.error(formatLog('❌', 'Location request processing failed'));
        return res.status(500).json({
            message: 'Database error',
            error: error instanceof Error ? error.message : 'Unknown error'
        });
    }
};

export const updateLocation = async (req: AuthRequest, res: Response) => {
    try {
        const { id } = req.params;
        const location = req.body;
        const [result] = await dbQuery('UPDATE location SET ? WHERE location_id = ?', [location, id]);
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
        const [result] = await dbQuery('DELETE FROM location WHERE location_id = ?', [id]);
        const deleteResult = result as ResultSetHeader;
        if (deleteResult.affectedRows === 0) return res.status(404).json({ message: 'Location not found' });
        res.json({ message: 'Location deleted' });
    } catch (error) {
        res.status(500).json({ message: 'Database error', error });
    }
};

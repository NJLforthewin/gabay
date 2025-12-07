import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import { query } from '../utils/db';
import { RowDataPacket } from 'mysql2';
import { calculateTotalDistance } from '../utils/distanceCalculations';

/**
 * Get comprehensive history statistics for a device within a date range
 * Calculates: peak activity time, average daily distance, most frequent location, device uptime
 */
export const getHistoryStats = async (req: AuthRequest, res: Response) => {
  try {
    const { startDate, endDate, deviceId, serialNumber } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    // Validate dates - return empty stats if not provided
    if (!startDate || !endDate) {
      return res.status(200).json({
        success: true,
        data: {
          peakActivityTime: { hour: '--', label: '--', eventCount: 0 },
          avgDailyDistance: { value: 0, unit: 'km', totalDistance: 0, avgDailyDistance: 0, display: '0 km' },
          mostFrequentLocation: { name: '--', visits: 0, percentage: 0, display: '--' },
          deviceUptime: { percentage: 0, activeDays: 0, totalDays: 0, display: '0%' },
          metadata: { startDate: '', endDate: '', deviceId: 0, calculatedAt: new Date().toISOString() },
        },
      });
    }

    // Determine device_id from either deviceId or serialNumber
    let device_id = deviceId;
    if (!device_id && serialNumber) {
      const [deviceRows] = await query(
        'SELECT device_id FROM device WHERE serial_number = ?',
        [serialNumber]
      );
      const deviceRowArr = deviceRows as RowDataPacket[];
      if (deviceRowArr.length === 0) {
        return res.status(404).json({ success: false, message: 'Device not found' });
      }
      device_id = deviceRowArr[0].device_id;
    }

    if (!device_id) {
      return res.status(400).json({ success: false, message: 'Missing device ID or serial number' });
    }

    const historyTime = new Date().toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${historyTime} [INFO]: 📊 [server]: Historical statistics calculation started`);

    // Calculate all metrics in parallel
    const [peakTime, distances, locations, uptime] = await Promise.all([
      getPeakActivityTime(device_id, startDate, endDate),
      getDistanceMetrics(device_id, startDate, endDate),
      getMostFrequentLocation(device_id, startDate, endDate),
      getDeviceUptime(device_id, startDate, endDate),
    ]);

    res.status(200).json({
      success: true,
      data: {
        peakActivityTime: peakTime,
        avgDailyDistance: distances,
        mostFrequentLocation: locations,
        deviceUptime: uptime,
        metadata: {
          startDate,
          endDate,
          deviceId: device_id,
          calculatedAt: new Date().toISOString(),
        },
      },
    });
  } catch (error) {
    const errorTime = new Date().toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.error(`${errorTime} [ERROR]: ❌ [server]: Statistics calculation failed`);
    res.status(500).json({
      success: false,
      message: 'Failed to calculate history stats',
      error: error instanceof Error ? error.message : error,
    });
  }
};

/**
 * Helper: Find peak activity hour (hour with most events)
 */
async function getPeakActivityTime(
  deviceId: number,
  startDate: string,
  endDate: string
): Promise<any> {
  try {
    const [rows] = await query(
      `
      SELECT HOUR(timestamp) as hour, COUNT(*) as count
      FROM activity_log
      WHERE device_id = ? AND DATE(timestamp) BETWEEN ? AND ?
      GROUP BY HOUR(timestamp)
      ORDER BY count DESC
      LIMIT 1
    `,
      [deviceId, startDate, endDate]
    );

    const rowsArr = rows as RowDataPacket[];

    if (rowsArr.length === 0) {
      return {
        hour: '--',
        label: '--',
        eventCount: 0,
      };
    }

    const hour = rowsArr[0].hour;
    const count = rowsArr[0].count;
    const label = `${hour % 12 || 12}:00 ${hour >= 12 ? 'PM' : 'AM'}`;

    return {
      hour: `${String(hour).padStart(2, '0')}:00`,
      label,
      eventCount: count,
    };
  } catch (error) {
    console.error('[getPeakActivityTime Error]', error);
    return { hour: '--', label: '--', eventCount: 0 };
  }
}

/**
 * Helper: Calculate average daily distance traveled
 */
async function getDistanceMetrics(
  deviceId: number,
  startDate: string,
  endDate: string
): Promise<any> {
  try {
    const [locationRows] = await query(
      `
      SELECT latitude, longitude, timestamp
      FROM location_log
      WHERE device_id = ? AND DATE(timestamp) BETWEEN ? AND ?
      ORDER BY timestamp ASC
    `,
      [deviceId, startDate, endDate]
    );

    const locArray = locationRows as RowDataPacket[];

    if (locArray.length < 2) {
      return {
        value: 0,
        unit: 'km',
        totalDistance: 0,
        avgDailyDistance: 0,
        display: '0 km',
      };
    }

    // Calculate total distance using Haversine
    const locationPoints = locArray.map((row) => ({
      latitude: row.latitude,
      longitude: row.longitude,
    }));

    const totalDistance = calculateTotalDistance(locationPoints);

    // Calculate average per day
    const startDateObj = new Date(startDate);
    const endDateObj = new Date(endDate);
    const daysDiff = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)) + 1;
    const avgDailyDistance = totalDistance / daysDiff;

    return {
      value: parseFloat(avgDailyDistance.toFixed(2)),
      unit: 'km',
      totalDistance: parseFloat(totalDistance.toFixed(2)),
      avgDailyDistance: parseFloat(avgDailyDistance.toFixed(2)),
      display: `${avgDailyDistance.toFixed(2)} km`,
    };
  } catch (error) {
    console.error('[getDistanceMetrics Error]', error);
    return {
      value: 0,
      unit: 'km',
      totalDistance: 0,
      avgDailyDistance: 0,
      display: '0 km',
    };
  }
}

/**
 * Helper: Find most frequent location
 */
async function getMostFrequentLocation(
  deviceId: number,
  startDate: string,
  endDate: string
): Promise<any> {
  try {
    const [rows] = await query(
      `
      SELECT 
        COALESCE(place_name, street_name, city_name, 'Unknown') as location_name,
        COUNT(*) as visits
      FROM location_log
      WHERE device_id = ? AND DATE(timestamp) BETWEEN ? AND ?
      GROUP BY location_name
      ORDER BY visits DESC
      LIMIT 1
    `,
      [deviceId, startDate, endDate]
    );

    const rowsArr = rows as RowDataPacket[];

    if (rowsArr.length === 0) {
      return {
        name: '--',
        visits: 0,
        percentage: 0,
        display: '--',
      };
    }

    // Get total records for percentage calculation
    const [totalRows] = await query(
      `
      SELECT COUNT(*) as total
      FROM location_log
      WHERE device_id = ? AND DATE(timestamp) BETWEEN ? AND ?
    `,
      [deviceId, startDate, endDate]
    );

    const totalRowsArr = totalRows as RowDataPacket[];
    const total = totalRowsArr[0].total || 1;
    const visits = rowsArr[0].visits;
    const percentage = (visits / total) * 100;

    return {
      name: rowsArr[0].location_name,
      visits,
      percentage: parseFloat(percentage.toFixed(1)),
      display: `${rowsArr[0].location_name} (${visits} visits)`,
    };
  } catch (error) {
    console.error('[getMostFrequentLocation Error]', error);
    return {
      name: '--',
      visits: 0,
      percentage: 0,
      display: '--',
    };
  }
}

/**
 * Helper: Calculate device uptime (percentage of days with activity)
 */
async function getDeviceUptime(
  deviceId: number,
  startDate: string,
  endDate: string
): Promise<any> {
  try {
    // Get distinct days with activity from both activity_log and location_log
    const [activeDaysRows] = await query(
      `
      SELECT COUNT(DISTINCT DATE(timestamp)) as active_days
      FROM (
        SELECT timestamp FROM activity_log WHERE device_id = ? AND DATE(timestamp) BETWEEN ? AND ?
        UNION ALL
        SELECT timestamp FROM location_log WHERE device_id = ? AND DATE(timestamp) BETWEEN ? AND ?
      ) combined
    `,
      [deviceId, startDate, endDate, deviceId, startDate, endDate]
    );

    const activeDaysArr = activeDaysRows as RowDataPacket[];
    const activeDays = activeDaysArr[0].active_days || 0;

    // Calculate total days in range
    const startDateObj = new Date(startDate);
    const endDateObj = new Date(endDate);
    const totalDays = Math.ceil((endDateObj.getTime() - startDateObj.getTime()) / (1000 * 60 * 60 * 24)) + 1;

    const percentage = totalDays > 0 ? Math.round((activeDays / totalDays) * 100) : 0;

    return {
      percentage,
      activeDays,
      totalDays,
      display: `${percentage}%`,
    };
  } catch (error) {
    console.error('[getDeviceUptime Error]', error);
    return {
      percentage: 0,
      activeDays: 0,
      totalDays: 0,
      display: '0%',
    };
  }
}

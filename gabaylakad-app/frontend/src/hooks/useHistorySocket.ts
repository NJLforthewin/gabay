import { useEffect, useState, useCallback } from 'react';
import { io, Socket } from 'socket.io-client';

/**
 * Real-time history event types
 */
export interface SensorLogEvent {
  id: string | number;
  device_id: number;
  serial_number?: string;
  event_type: string;
  details: string; // JSON stringified payload
  timestamp: string;
}

export interface EmergencyAlertEvent {
  id: string | number;
  device_id: number;
  type: string;
  triggered_by?: string;
  status?: string;
  timestamp: string;
}

export interface LocationUpdateEvent {
  id?: string | number;
  device_id: number;
  serial_number?: string;
  latitude: number;
  longitude: number;
  street_name?: string;
  city_name?: string;
  place_name?: string;
  barangay?: string;
  context_tag?: string;
  poi_name?: string;
  poi_type?: string;
  poi_distance_km?: number;
  poi_distance_m?: number;
  poi_lat?: number;
  poi_lon?: number;
  timestamp: string;
}

export interface ActivityEventData {
  id: string | number;
  device_id: number;
  activity_type: string;
  timestamp: string;
}

export interface UseHistorySocketReturn {
  sensorLogs: SensorLogEvent[];
  emergencyAlerts: EmergencyAlertEvent[];
  locations: LocationUpdateEvent[];
  activities: ActivityEventData[];
  batchTimestamp: string | null;
  connected: boolean;
  error: string | null;
}

/**
 * Custom hook to listen for real-time history events via Socket.io
 * 
 * Features:
 * - Batches events every 2 minutes (120,000ms)
 * - Listens to: sensor_log, emergency_alert, location_update, activity_event
 * - Returns batched arrays + timestamp of last batch flush
 * - Clears buffers after each batch to prevent duplicates
 * 
 * @param deviceId - Optional: Filter events for specific device
 * @param enabled - Optional: Enable/disable socket connection (default: true)
 * @returns Object with batched event arrays, batch timestamp, connection status, and error state
 */
export function useHistorySocket(
  deviceId?: number,
  enabled: boolean = true
): UseHistorySocketReturn {
  const [sensorLogs, setSensorLogs] = useState<SensorLogEvent[]>([]);
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlertEvent[]>([]);
  const [locations, setLocations] = useState<LocationUpdateEvent[]>([]);
  const [activities, setActivities] = useState<ActivityEventData[]>([]);
  const [batchTimestamp, setBatchTimestamp] = useState<string | null>(null);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Memoized filter function
  const shouldIncludeEvent = useCallback((eventDeviceId?: number) => {
    if (deviceId !== undefined) {
      return eventDeviceId === deviceId;
    }
    return true;
  }, [deviceId]);

  useEffect(() => {
    if (!enabled) return;

    // Buffer to accumulate events (refs for non-blocking access)
    const bufferRef = {
      sensorLogs: [] as SensorLogEvent[],
      emergencyAlerts: [] as EmergencyAlertEvent[],
      locations: [] as LocationUpdateEvent[],
      activities: [] as ActivityEventData[],
    };

    const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

    // Create socket connection
    const socket: Socket = io(backendUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 10
    });

    // Format time as HH:MM
    const formatTimeOnly = (date: Date): string => {
      const hours = String(date.getHours()).padStart(2, '0');
      const mins = String(date.getMinutes()).padStart(2, '0');
      return `${hours}:${mins}`;
    };

    // Flush buffers and update state
    const flushBuffers = () => {
      const now = new Date();
      const timeStr = formatTimeOnly(now);
      
      // Only update state if there are buffered events
      if (bufferRef.sensorLogs.length > 0) {
        setSensorLogs(bufferRef.sensorLogs);
        console.log(`📊 [useHistorySocket] Flushed ${bufferRef.sensorLogs.length} sensor logs at ${timeStr}`);
        bufferRef.sensorLogs = [];
      }
      if (bufferRef.emergencyAlerts.length > 0) {
        setEmergencyAlerts(bufferRef.emergencyAlerts);
        console.log(`🚨 [useHistorySocket] Flushed ${bufferRef.emergencyAlerts.length} emergency alerts at ${timeStr}`);
        bufferRef.emergencyAlerts = [];
      }
      if (bufferRef.locations.length > 0) {
        setLocations(bufferRef.locations);
        console.log(`📍 [useHistorySocket] Flushed ${bufferRef.locations.length} locations at ${timeStr}`);
        bufferRef.locations = [];
      }
      if (bufferRef.activities.length > 0) {
        setActivities(bufferRef.activities);
        console.log(`🎯 [useHistorySocket] Flushed ${bufferRef.activities.length} activities at ${timeStr}`);
        bufferRef.activities = [];
      }

      // Update batch timestamp
      setBatchTimestamp(timeStr);
    };

    // Set up 2-minute batch timer (120,000ms)
    const BATCH_INTERVAL = 120000; // 2 minutes
    const batchTimer = setInterval(flushBuffers, BATCH_INTERVAL);

    // Connection event
    socket.on('connect', () => {
      console.log('✅ [useHistorySocket] Connected to server');
      setConnected(true);
      setError(null);
    });

    // Disconnection event
    socket.on('disconnect', (reason: string) => {
      console.log(`⚠️ [useHistorySocket] Disconnected: ${reason}`);
      setConnected(false);
    });

    // Connection error
    socket.on('connect_error', (err: any) => {
      console.error('❌ [useHistorySocket] Connection error:', err);
      setError(`Connection error: ${err.message}`);
    });

    // Listen for sensor logs (accumulate in buffer)
    socket.on('sensor_log', (data: SensorLogEvent) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('📊 [useHistorySocket] Buffering sensor_log:', data);
        bufferRef.sensorLogs.push(data);
      }
    });

    // Listen for emergency alerts (accumulate in buffer)
    socket.on('emergency_alert', (data: EmergencyAlertEvent) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('🚨 [useHistorySocket] Buffering emergency_alert:', data);
        bufferRef.emergencyAlerts.push(data);
      }
    });

    // Listen for location updates (accumulate in buffer)
    socket.on('location_update', (data: LocationUpdateEvent) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('📍 [useHistorySocket] Buffering location_update:', data);
        bufferRef.locations.push(data);
      }
    });

    // Listen for activity events (accumulate in buffer)
    socket.on('activity_event', (data: ActivityEventData) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('🎯 [useHistorySocket] Buffering activity_event:', data);
        bufferRef.activities.push(data);
      }
    });

    // Generic error handler
    socket.on('error', (err: any) => {
      console.error('❌ [useHistorySocket] Socket error:', err);
      setError(`Socket error: ${err}`);
    });

    // Cleanup on unmount
    return () => {
      console.log('🧹 [useHistorySocket] Cleaning up socket connection and batch timer');
      clearInterval(batchTimer);
      socket.disconnect();
    };
  }, [enabled, shouldIncludeEvent]);

  return {
    sensorLogs,
    emergencyAlerts,
    locations,
    activities,
    batchTimestamp,
    connected,
    error
  };
}

export default useHistorySocket;

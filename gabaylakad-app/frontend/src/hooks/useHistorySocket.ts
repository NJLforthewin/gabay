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
  connected: boolean;
  error: string | null;
}

/**
 * Custom hook to listen for real-time history events via Socket.io
 * 
 * Listens to:
 * - sensor_log: Device sensor and activity events
 * - emergency_alert: Emergency events
 * - location_update: Location tracking updates
 * - activity_event: Activity timeline events
 * 
 * @param deviceId - Optional: Filter events for specific device (if not provided, all events received)
 * @param enabled - Optional: Enable/disable socket connection (default: true)
 * @returns Object with event arrays, connection status, and error state
 */
export function useHistorySocket(
  deviceId?: number,
  enabled: boolean = true
): UseHistorySocketReturn {
  const [sensorLogs, setSensorLogs] = useState<SensorLogEvent[]>([]);
  const [emergencyAlerts, setEmergencyAlerts] = useState<EmergencyAlertEvent[]>([]);
  const [locations, setLocations] = useState<LocationUpdateEvent[]>([]);
  const [activities, setActivities] = useState<ActivityEventData[]>([]);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Memoized filter function
  const shouldIncludeEvent = useCallback((eventDeviceId?: number) => {
    // If deviceId specified, only include events for that device
    if (deviceId !== undefined) {
      return eventDeviceId === deviceId;
    }
    // Include all events if no filter
    return true;
  }, [deviceId]);

  useEffect(() => {
    if (!enabled) return;

    const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

    // Create socket connection
    const socket: Socket = io(backendUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 10
    });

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

    // Listen for sensor logs (activity events: obstacle, button_press, vibration, gsm_status, etc.)
    socket.on('sensor_log', (data: SensorLogEvent) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('📊 [useHistorySocket] Received sensor_log:', data);
        setSensorLogs((prev) => [data, ...prev]);
      }
    });

    // Listen for emergency alerts
    socket.on('emergency_alert', (data: EmergencyAlertEvent) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('🚨 [useHistorySocket] Received emergency_alert:', data);
        setEmergencyAlerts((prev) => [data, ...prev]);
      }
    });

    // Listen for location updates
    socket.on('location_update', (data: LocationUpdateEvent) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('📍 [useHistorySocket] Received location_update:', data);
        setLocations((prev) => [data, ...prev]);
      }
    });

    // Listen for activity events
    socket.on('activity_event', (data: ActivityEventData) => {
      if (shouldIncludeEvent(data.device_id)) {
        console.log('🎯 [useHistorySocket] Received activity_event:', data);
        setActivities((prev) => [data, ...prev]);
      }
    });

    // Generic error handler
    socket.on('error', (err: any) => {
      console.error('❌ [useHistorySocket] Socket error:', err);
      setError(`Socket error: ${err}`);
    });

    // Cleanup on unmount
    return () => {
      console.log('🧹 [useHistorySocket] Cleaning up socket connection');
      socket.disconnect();
    };
  }, [enabled, shouldIncludeEvent]);

  return {
    sensorLogs,
    emergencyAlerts,
    locations,
    activities,
    connected,
    error
  };
}

export default useHistorySocket;

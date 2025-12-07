import { useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';

export interface LocationUpdate {
  serial_number: string;
  latitude: number;
  longitude: number;
  timestamp: string;
  battery_level?: number | null;
  signal_strength?: number | null;
  speed?: number | null;
  altitude?: number | null;
  accuracy?: number | null;
  street_name?: string | null;
  city_name?: string | null;
  place_name?: string | null;
  context_tag?: string | null;
  poi_name?: string | null;
  poi_type?: string | null;
  poi_lat?: number | null;
  poi_lon?: number | null;
  poi_distance_km?: number | null;
  poi_distance_m?: number | null;
}

export function useSocketLocation(serialNumber: string) {
  const [location, setLocation] = useState<LocationUpdate | null>(null);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
    console.log(`🎯 [useSocketLocation] Initializing for serial: ${serialNumber}, backend: ${backendUrl}`);
    const socket: Socket = io(backendUrl, { transports: ['websocket'] });
    
    socket.on('connect', () => {
      console.log(`✅ [useSocketLocation] Connected for serial ${serialNumber}`);
      setConnected(true);
    });
    
    socket.on('disconnect', (reason) => {
      console.warn(`⚠️ [useSocketLocation] Disconnected - reason: ${reason}`);
      setConnected(false);
    });
    
    socket.on('connect_error', (err) => {
      console.error(`❌ [useSocketLocation] Connection error:`, err);
    });
    
    socket.on('error', (err) => {
      console.error(`❌ [useSocketLocation] Socket error:`, err);
    });
    
    socket.on('location_update', (data: LocationUpdate) => {
      console.log(`📍 [useSocketLocation] Received update - serial: ${data.serial_number}, lat: ${data.latitude}, lon: ${data.longitude}`);
      if (data.serial_number === serialNumber) {
        console.log(`   ✅ Serial matches (${serialNumber}), updating state`);
        setLocation(data);
      } else {
        console.log(`   ⏭️ Serial mismatch - listening for ${serialNumber}, received ${data.serial_number}`);
      }
    });
    
    return () => {
      console.log(`🔌 [useSocketLocation] Cleaning up socket for ${serialNumber}`);
      socket.disconnect();
    };
  }, [serialNumber]);

  return { location, connected };
}

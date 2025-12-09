import React, { useEffect, useRef, useState, useCallback } from 'react';
import LocationInfoPanel, { LocationInfoPanelData } from '../components/LocationComp/LocationInfoPanel';
import { Box, Fab, Stack, Tooltip, useTheme } from '@mui/material';
import RefreshIcon from '@mui/icons-material/Refresh';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import Header from '../components/HeaderComp/Header';
import mapboxgl, { Map } from 'mapbox-gl';
import { io, Socket } from 'socket.io-client';
import { fetchWithAuth } from '../utils/fetchWithAuth';
import 'mapbox-gl/dist/mapbox-gl.css';

// Disable Mapbox analytics to prevent blocked requests
const mapboxToken = process.env.REACT_APP_MAPBOX_TOKEN || '';
if (!mapboxToken) {
  console.warn('[Location] Warning: REACT_APP_MAPBOX_TOKEN is not set in .env file. Mapbox features will not work.');
}
(mapboxgl as any).accessToken = mapboxToken;

// --- iOS Design Constants ---
const IOS_BLUE = '#007AFF';
const getIOS_FAB_STYLE = (isDark: boolean) => ({
  backgroundColor: isDark ? 'rgba(60, 60, 67, 0.9)' : 'rgba(255, 255, 255, 0.9)',
  backdropFilter: 'blur(12px)',
  WebkitBackdropFilter: 'blur(12px)',
  color: IOS_BLUE,
  boxShadow: isDark ? '0 8px 24px rgba(0,0,0,0.3)' : '0 8px 24px rgba(0,0,0,0.12)',
  borderRadius: '12px', // Squircle shape
  zIndex: 1100,
  transition: 'all 0.2s ease',
  '&:hover': {
    backgroundColor: isDark ? 'rgba(80, 80, 87, 0.95)' : '#ffffff',
    transform: 'scale(1.05)',
    boxShadow: isDark ? '0 12px 32px rgba(0, 122, 255, 0.35)' : '0 12px 32px rgba(0, 122, 255, 0.25)',
  },
  '&:active': {
    transform: 'scale(0.95)',
  }
});

interface DeviceLocation {
  device_id: number | string;
  serial_number?: string | null;
  device_name?: string | null;
  latitude: number;
  longitude: number;
  timestamp: string;
  waypoints?: Array<{ latitude: number; longitude: number; bearing?: number; distance?: number }>;
}

interface DeviceLocationWithLastSeen extends DeviceLocation {
  lastSeen: number;
}

interface DevicePositionHistory {
  [deviceId: string]: {
    current: { lat: number; lng: number; timestamp: number };
    previous: { lat: number; lng: number; timestamp: number } | null;
  };
}

const INITIAL_POSITION = { lng: 0, lat: 0 }; 

const fetchAllLocations = async (): Promise<DeviceLocation[]> => {
  const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
  const res = await fetchWithAuth(`${backendUrl}/api/dashboard/location`);
  const data = await res.json();
  if (!res.ok || !data) return [];
  return Array.isArray(data.data) ? data.data : Array.isArray(data) ? data : [];
};

const LocationPage: React.FC = () => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [devices, setDevices] = useState<DeviceLocationWithLastSeen[]>([]);
  const [panelInfo, setPanelInfo] = useState<LocationInfoPanelData | null>(null);
  const [isPanelLoading, setIsPanelLoading] = useState(false);
  const [panelHeight, setPanelHeight] = useState<number>(0);
  const [maxPanelHeight, setMaxPanelHeight] = useState<number | null>(null);
  const [compactness, setCompactness] = useState<'tight' | 'medium' | 'spacious'>('medium');
  const isRefreshingRef = useRef(false);
  const refreshDebounceRef = useRef(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  
  // Set document title
  useEffect(() => {
    document.title = 'Location | GabayLakad';
  }, []);
  
  // Measure panel height whenever it opens/closes or resizes
  useEffect(() => {
    if (!panelRef.current) return;

    const measurePanel = () => {
      if (panelRef.current) {
        const rect = panelRef.current.getBoundingClientRect();
        const height = rect.height;
        setPanelHeight(height);
        console.log('📏 Panel height measured:', height);
      }
    };

    // Initial measurement
    setTimeout(measurePanel, 50);

    // Watch for panel size changes
    const resizeObserver = new ResizeObserver(measurePanel);
    resizeObserver.observe(panelRef.current);

    return () => {
      resizeObserver.disconnect();
    };
  }, [panelInfo]);

  // Measure marker position and calculate max panel height
  useEffect(() => {
    if (!panelInfo) {
      setMaxPanelHeight(null);
      return;
    }

    const calculateMaxHeight = () => {
      // Find the first device marker element
      const markerEl = document.querySelector('.device-marker') as HTMLElement;
      if (!markerEl) {
        console.log('📍 Marker element not found, using default maxHeight');
        setMaxPanelHeight(null);
        return;
      }

      // Get marker's bounding position
      const markerRect = markerEl.getBoundingClientRect();
      const markerBottomY = markerRect.top + markerRect.height;

      // Calculate available space below marker
      const windowHeight = window.innerHeight;
      const safeGap = 20; // Safe gap between marker and panel
      const availableHeight = windowHeight - markerBottomY - safeGap;

      // Ensure minimum height for panel content (at least 200px)
      const minHeight = 200;
      const calculatedHeight = Math.max(minHeight, availableHeight);

      setMaxPanelHeight(calculatedHeight);
      console.log(`📐 Marker Y: ${markerBottomY}px, Available height: ${calculatedHeight}px`);

      // Calculate compactness level based on available height
      let level: 'tight' | 'medium' | 'spacious';
      if (calculatedHeight < 350) {
        level = 'tight';
      } else if (calculatedHeight < 500) {
        level = 'medium';
      } else {
        level = 'spacious';
      }
      setCompactness(level);
      console.log(`🎯 Compactness level: ${level} (height: ${calculatedHeight}px)`);
    };

    // Initial calculation
    setTimeout(calculateMaxHeight, 100);

    // Recalculate on window resize
    window.addEventListener('resize', calculateMaxHeight);

    // Recalculate on map movement (marker position changes)
    const intervalId = setInterval(calculateMaxHeight, 500);

    return () => {
      window.removeEventListener('resize', calculateMaxHeight);
      clearInterval(intervalId);
    };
  }, [panelInfo]);
  
  // Handler for reload button - refresh location data with shimmer effect ONLY
  const handleRefresh = async () => {
    // Always show shimmer effect even on rapid clicks
    setIsPanelLoading(true);
    
    // Debounce - ignore rapid API calls but still show shimmer
    if (refreshDebounceRef.current) {
      // Reset shimmer after a short time if already in debounce
      setTimeout(() => {
        setIsPanelLoading(false);
      }, 800);
      return;
    }
    
    refreshDebounceRef.current = true;
    isRefreshingRef.current = true;
    try {
      const locs = await fetchAllLocations();
      setDevices(Array.isArray(locs) ? locs.map(d => ({ ...d, lastSeen: Date.now() })) : []);
    } catch (error) {
      // Handle error silently
    } finally {
      setIsPanelLoading(false);
      // Keep flag active for 1 second to prevent follow-cam during refresh
      setTimeout(() => {
        isRefreshingRef.current = false;
      }, 1000);
      // Allow new refresh after 1.5 seconds
      setTimeout(() => {
        refreshDebounceRef.current = false;
      }, 1500);
    }
  };
  
  const markersRef = useRef<any>(new window.Map());
  const socketRef = useRef<Socket | null>(null);
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const positionHistoryRef = useRef<DevicePositionHistory>({});
  const deviceBearingsRef = useRef<any>(new window.Map());
  
  // Track animation state for smooth marker movement
  const markerAnimationStateRef = useRef<any>(new window.Map()); // {deviceId: {startPos, endPos, startTime, duration, frameId, waypoints, currentWaypointIndex}}
  
  // Current marker positions for camera following (updated in real-time during animation)
  const markerCurrentPositionRef = useRef<any>(new window.Map()); // {deviceId: {lat, lng}}
  
  // NEW: Socket listener setup - moved OUTSIDE panelInfo dependency
  useEffect(() => {
    // Easing function - ease-out for natural deceleration
    function easeOut(t: number): number {
      return 1 - Math.pow(1 - t, 3); // Cubic ease-out
    }

    // Helper to calculate bearing between two coordinates
    function getBearing(lat1: number, lon1: number, lat2: number, lon2: number): number {
      const toRad = (deg: number) => deg * Math.PI / 180;
      const toDeg = (rad: number) => rad * 180 / Math.PI;
      const dLon = toRad(lon2 - lon1);
      const y = Math.sin(dLon) * Math.cos(toRad(lat2));
      const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
                Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
      const brng = Math.atan2(y, x);
      return (toDeg(brng) + 360) % 360;
    }

    // Animate marker position smoothly from start to end
    function animateMarkerPosition(
      marker: mapboxgl.Marker,
      startLat: number,
      startLng: number,
      endLat: number,
      endLng: number,
      duration: number = 1200,
      deviceKey?: string,
      waypoints?: Array<{ latitude: number; longitude: number; bearing?: number }>
    ) {
      const startTime = Date.now();
      const animationState = markerAnimationStateRef.current;
      
      // Find device key if not provided
      let key = deviceKey;
      if (!key) {
        const entries = Array.from(markersRef.current.entries()) as Array<[string, mapboxgl.Marker]>;
        const found = entries.find(([_, m]) => m === marker);
        key = found?.[0];
      }

      if (!key) return;

      // Cancel previous animation if running
      const prevState = animationState.get(key);
      if (prevState?.frameId) {
        cancelAnimationFrame(prevState.frameId);
      }

      // Use waypoints if provided, otherwise use direct start->end
      const animationWaypoints = waypoints && waypoints.length > 0 ? waypoints : [
        { latitude: startLat, longitude: startLng, bearing: 0 },
        { latitude: endLat, longitude: endLng, bearing: 0 }
      ];

      const animate = () => {
        const elapsed = Date.now() - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = easeOut(progress);

        // Interpolate through waypoints proportionally
        const totalWaypoints = animationWaypoints.length;
        const interpolatedIndex = eased * (totalWaypoints - 1);
        const currentWaypointIndex = Math.floor(interpolatedIndex);
        const nextWaypointIndex = Math.min(currentWaypointIndex + 1, totalWaypoints - 1);
        const waypointProgress = interpolatedIndex - currentWaypointIndex;

        const currentWaypoint = animationWaypoints[currentWaypointIndex];
        const nextWaypoint = animationWaypoints[nextWaypointIndex];

        // Interpolate between waypoints
        const currentLat = currentWaypoint.latitude + (nextWaypoint.latitude - currentWaypoint.latitude) * waypointProgress;
        const currentLng = currentWaypoint.longitude + (nextWaypoint.longitude - currentWaypoint.longitude) * waypointProgress;

        // Store current position for camera following
        markerCurrentPositionRef.current.set(key, { lat: currentLat, lng: currentLng });

        marker.setLngLat([currentLng, currentLat]);

        if (progress < 1) {
          const frameId = requestAnimationFrame(animate);
          animationState.set(key, { startLat, startLng, endLat, endLng, startTime, duration, frameId, waypoints: animationWaypoints, currentWaypointIndex });
        } else {
          // Animation complete - ensure final position is exact
          marker.setLngLat([endLng, endLat]);
          markerCurrentPositionRef.current.set(key, { lat: endLat, lng: endLng });
          animationState.delete(key);
        }
      };

      const frameId = requestAnimationFrame(animate);
      animationState.set(key, { startLat, startLng, endLat, endLng, startTime, duration, frameId, waypoints: animationWaypoints, currentWaypointIndex: 0 });
    }

    // Only initialize once
    if (socketRef.current) return;

    const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
    
    // Define load function inside the effect to avoid dependency issues
    const load = async () => {
      try {
        const locs = await fetchAllLocations();
        setDevices(Array.isArray(locs) ? locs.map(d => ({ ...d, lastSeen: Date.now() })) : []);
      } catch (error) {
        // Handle error silently
      }
    };
    
    const socket = io(backendUrl, { 
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5
    });
    socketRef.current = socket;

    socket.on('connect', () => {
      console.log('🔗 [SOCKET] Connected to backend');
      if (pollingRef.current) {
        clearInterval(pollingRef.current);
        pollingRef.current = null;
        console.log('📊 [POLL] Stopped fallback polling - using socket');
      }
    });

    socket.on('disconnect', () => {
      console.warn('⚠️ [SOCKET] Disconnected - starting fallback polling');
      if (!pollingRef.current) {
        load();
        pollingRef.current = setInterval(load, 10000);
      }
    });

    socket.on('location_update', (data: DeviceLocation) => {
      console.log('📍 [LOCATION_UPDATE] Received:', {
        device_id: (data as any).device_id,
        serial_number: (data as any).serial_number,
        latitude: data.latitude,
        longitude: data.longitude,
        timestamp: new Date().toISOString(),
      });
      
      const id = (data as any).device_id ?? (data as any).serial_number ?? null;
      if (id && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        console.log(`✅ [LOCATION_UPDATE] Valid data for device ${id}, updating state + bearing`);
        
        // Update position history and calculate bearing
        const history = positionHistoryRef.current;
        const key = String(id);
        const now = Date.now();
        const current = { lat: data.latitude, lng: data.longitude, timestamp: now };
        
        // Calculate bearing if we have previous position
        if (history[key]?.current) {
          const prev = history[key].current;
          const dist = Math.sqrt(
            Math.pow(current.lat - prev.lat, 2) +
            Math.pow(current.lng - prev.lng, 2)
          );
          // Only calculate if moved > 0.00005 deg (~5m) or threshold time passed
          if (dist > 0.00005 || now - prev.timestamp > 5000) {
            const bearing = getBearing(prev.lat, prev.lng, current.lat, current.lng);
            deviceBearingsRef.current.set(key, bearing);
            console.log(`   📐 Bearing calculated for device ${id}: ${bearing.toFixed(1)}°`);

            // Track velocity: convert degree distance to km
            // 1 degree latitude ≈ 111 km, 1 degree longitude varies by latitude
            const latKm = dist * 111;
            velocityHistoryRef.current.push({ timestamp: now, distance: latKm });
            
            // Keep only last 30 seconds of velocity data
            velocityHistoryRef.current = velocityHistoryRef.current.filter(
              v => now - v.timestamp < 30000
            );
          }
        }
        
        // Update history
        history[key] = {
          current,
          previous: history[key]?.current ?? null
        };

        // **NEW: Trigger smooth animation for existing markers with waypoints**
        const marker = markersRef.current.get(key);
        if (marker && history[key].previous) {
          const prevPos = history[key].previous;
          if (prevPos) {
            const waypoints = (data as any).waypoints;
            console.log(`   🎬 Animating marker for device ${id} with ${waypoints?.length || 0} waypoints`);
            animateMarkerPosition(marker, prevPos.lat, prevPos.lng, current.lat, current.lng, 1200, key, waypoints);
          }
        }
        
        // Update devices state
        setDevices((prev) => {
          const idx = prev.findIndex((d) => String(d.device_id) === String(id));
          if (idx !== -1) {
            console.log(`   🔄 Updating existing device ${id}`);
            const updated = [...prev];
            updated[idx] = { ...updated[idx], ...data, device_id: (data as any).device_id ?? updated[idx].device_id, lastSeen: now } as DeviceLocationWithLastSeen;
            return updated;
          } else {
            console.log(`   ➕ Adding new device ${id}`);
            const entry = { ...data, device_id: (data as any).device_id ?? (data as any).serial_number, lastSeen: now } as DeviceLocationWithLastSeen;
            return [...prev, entry];
          }
        });
      }
    });

    // Listen for sensor events
    socket.on('sensor_log', (data: any) => {
      console.log('📊 [SENSOR_LOG] Received:', data);
      // Sensor logging is tracked but obstacle detection is no longer displayed in UI
    });

    socket.on('connect_error', (error: any) => {
      console.error('❌ [SOCKET] Connection error:', error);
      if (!pollingRef.current) {
        console.log('📊 [POLL] Starting fallback polling');
        load();
        pollingRef.current = setInterval(load, 10000);
      }
    });

    // Initial load
    load();

    return () => {
      socket.disconnect();
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []); // ✅ FIXED: No dependency on panelInfo - runs once and listener stays alive

  // Handle theme changes - update map style
  useEffect(() => {
    if (!mapRef.current) return;
    const newStyle = isDark ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/streets-v11';
    mapRef.current.setStyle(newStyle);
  }, [isDark]);

  // Mapbox map and markers management
  useEffect(() => {
    if (!mapContainerRef.current) return;
    if (mapRef.current) return; // Already initialized

    // Capture refs for cleanup inside the effect body (not inside return)
    const markers = markersRef.current;
    const animationState = markerAnimationStateRef.current; // ✅ Copied to variable here

    let map: Map | null = null;
    try {
      const mapStyle = isDark ? 'mapbox://styles/mapbox/dark-v11' : 'mapbox://styles/mapbox/streets-v11';
      map = new mapboxgl.Map({
        container: mapContainerRef.current,
        style: mapStyle,
        center: [INITIAL_POSITION.lng, INITIAL_POSITION.lat],
        zoom: 13,
        minZoom: 12,
        maxZoom: 17,
        attributionControl: true,
      });

      map.on('error', (e: any) => {
        console.error('Mapbox error:', e.error);
      });

      map.on('load', () => {
        console.log('Mapbox map loaded successfully');
        
        if (!map) {
          console.error('Map is null in load handler');
          return;
        }
        
        // TEST: Add a debug marker to verify markers are visible
        const testEl = document.createElement('div');
        testEl.style.width = '40px';
        testEl.style.height = '40px';
        testEl.style.background = '#FF0000';
        testEl.style.borderRadius = '50%';
        testEl.style.border = '3px solid #FFFF00';
        testEl.style.display = 'flex';
        testEl.style.alignItems = 'center';
        testEl.style.justifyContent = 'center';
        testEl.style.color = '#FFFF00';
        testEl.style.fontWeight = 'bold';
        testEl.style.fontSize = '18px';
        testEl.style.zIndex = '1000';
        testEl.textContent = '✓';
        testEl.title = 'Debug Test Marker - This should be visible!';
        testEl.style.cursor = 'pointer';
        
        const testMarker = new mapboxgl.Marker({ element: testEl, offset: [-20, -20] })
          .setLngLat([0, 0])
          .addTo(map);
        console.log('✅ Debug test marker added with element:', testMarker.getElement());
        console.log('   Marker DOM:', testMarker.getElement()?.outerHTML);
      });

      map.on('style.load', () => {
        console.log('Mapbox style loaded');
      });

      // Store reference after successful creation
      mapRef.current = map;
    } catch (error) {
      console.error('Failed to initialize Mapbox:', error);
      if (map) {
        map.remove();
      }
      return;
    }

    // Cleanup on unmount
    return () => {
      // Use the 'animationState' variable captured above, NOT markerAnimationStateRef.current
      if (mapRef.current) {
        try {
          // Cancel all ongoing animations
          animationState.forEach((state: any) => {
            if (state.frameId) cancelAnimationFrame(state.frameId);
          });
          animationState.clear();
          
          markers.forEach((marker: mapboxgl.Marker) => marker.remove());
          markers.clear();
          mapRef.current.remove();
          mapRef.current = null;
        } catch (e) {
          console.warn('Error during cleanup:', e);
        }
      }
    };
  }, [isDark]);

  // Fetch device info WITHOUT shimmer effect (used by info button and marker clicks)
  const handleInfoClickSilent = useCallback(async (deviceId: string | number) => {
    // IMMEDIATE: Show panel with cached data from devices state for zero-delay UX
    const device = devices.find(d => String(d.device_id) === String(deviceId));
    if (device) {
      // Only show panel if it's not already open (to avoid replacing current data with nulls)
      if (!panelInfo) {
        const cachedPanelData: LocationInfoPanelData = {
          device_name: device.device_name ?? null,
          street_name: null,
          city_name: null,
          place_name: null,
          poi_name: null,
          poi_type: null,
          poi_distance_km: null,
          poi_distance_m: null,
          isOnline: true,
          timestamp: device.timestamp ?? null,
          latitude: device.latitude ?? null,
          longitude: device.longitude ?? null,
        };
        // Show panel immediately with cached data
        setPanelInfo(cachedPanelData);
      }
    }

    // ASYNC: Fetch fresh detailed data in background (non-blocking)
    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
      const deviceRes = await fetchWithAuth(`${backendUrl}/api/dashboard/device/${deviceId}`, {
        headers: { 'Content-Type': 'application/json' }
      });

      if (!deviceRes.ok) throw new Error(`Failed to fetch device info: ${deviceRes.statusText}`);
      
      const raw = await deviceRes.json();
      let payload: any = raw;
      if (raw && raw.success && Array.isArray(raw.data)) {
        payload = raw.data[0] ?? null;
      } else if (Array.isArray(raw) && raw.length > 0) {
        payload = raw[0];
      }

      // Update LocationInfoPanel with fresh device data (enriched with location details)
      // Only update fields that have actual values - preserve existing panel data for missing fields
      const panelData: LocationInfoPanelData = {
        device_name: payload?.device_name ?? panelInfo?.device_name ?? null,
        street_name: payload?.street_name ?? panelInfo?.street_name ?? null,
        city_name: payload?.city_name ?? panelInfo?.city_name ?? null,
        place_name: payload?.place_name ?? panelInfo?.place_name ?? null,
        poi_name: payload?.poi_name ?? panelInfo?.poi_name ?? null,
        poi_type: payload?.poi_type ?? panelInfo?.poi_type ?? null,
        poi_distance_km: payload?.poi_distance_km ?? panelInfo?.poi_distance_km ?? null,
        poi_distance_m: payload?.poi_distance_m ?? panelInfo?.poi_distance_m ?? null,
        isOnline: true,
        timestamp: payload?.location_timestamp ?? payload?.timestamp ?? panelInfo?.timestamp ?? null,
        latitude: payload?.latitude ?? panelInfo?.latitude ?? null,
        longitude: payload?.longitude ?? panelInfo?.longitude ?? null,
      };
      setPanelInfo(panelData);
      console.log('✅ Panel info updated with fresh data from backend');
    } catch (err) {
      console.error('Error fetching device info:', err);
      // Keep cached data visible if API fails - don't clear the panel
    }
  }, [devices, panelInfo]);

  useEffect(() => {
    if (!mapRef.current) {
      console.log('Map not initialized yet');
      return;
    }
    const map = mapRef.current;
    
    if (!devices || devices.length === 0) {
      console.log('No devices to display');
      return;
    }
    
    console.log('🔄 Updating markers, devices count:', devices.length);
    
    const markers = markersRef.current;
    const bearings = deviceBearingsRef.current;
    
    // Remove markers for devices not seen recently
    const now = Date.now();
    markers.forEach((marker: mapboxgl.Marker, key: string) => {
      const found = devices.find(d => String(d.device_id) === key && now - d.lastSeen < 60000);
      if (!found) {
        try {
          marker.remove();
          markers.delete(key);
          bearings.delete(key);
          console.log('Removed marker for device:', key);
        } catch (e) {
          console.warn('Error removing marker:', e);
        }
      }
    });
    
    // Add/update markers for current devices
    devices.filter(d => now - d.lastSeen < 60000).forEach(d => {
      const key = String(d.device_id);
      const bearing = bearings.get(key) ?? 0;
      
      if (markers.has(key)) {
        // Update rotation only (animation handles position)
        try {
          const marker = markers.get(key)!;
          
          // Update marker rotation in real-time
          const el = marker.getElement();
          if (el) {
            el.style.transition = 'transform 0.5s ease-out';
            el.style.transformOrigin = 'center';
            el.style.transform = `rotate(${bearing}deg)`;
          }
          console.log(`✅ Updated marker rotation for device ${d.device_id}: bearing=${bearing.toFixed(1)}°`);
        } catch (e) {
          console.warn('Error updating marker rotation:', e);
        }
      } else {
        // Create custom HTML marker
        try {
          console.log('Creating marker for device:', d.device_id, 'at', d.latitude, d.longitude);
          
          // Ensure map has a valid container
          if (!map.getContainer()) {
            console.error('Map container not found!');
            return;
          }
          
          const el = document.createElement('div');
          el.className = 'device-marker';
          el.style.width = '48px';
          el.style.height = '48px';
          el.style.display = 'flex';
          el.style.alignItems = 'center';
          el.style.justifyContent = 'center';
          el.style.border = '2px solid #007AFF';
          el.style.background = 'rgba(255,255,255,0.8)';
          el.style.borderRadius = '50%';
          el.style.boxShadow = '0 2px 8px rgba(0,0,0,0.15)';
          el.style.cursor = 'pointer';
          el.style.zIndex = '999';
          el.style.transition = 'transform 0.5s ease-out';
          el.style.transformOrigin = 'center';
          
          // Use text arrow directly - will rotate based on bearing
          el.textContent = '▲';
          el.style.fontSize = '28px';
          el.style.color = '#007AFF';
          el.style.fontWeight = 'bold';
          el.style.lineHeight = '1';
          
          // Apply initial bearing rotation
          el.style.transform = `rotate(${bearing}deg)`;
          
          el.addEventListener('click', () => {
            console.log('Marker clicked for device:', d.device_id);
            if (map && typeof d.latitude === 'number' && typeof d.longitude === 'number') {
              const maxZoom = map.getMaxZoom();
              map.flyTo({ 
                center: [d.longitude, d.latitude], 
                zoom: maxZoom, 
                essential: true,
                duration: 1200
              });
              // Ensure zoom reaches maximum after animation completes
              setTimeout(() => {
                map.zoomTo(maxZoom, { duration: 0 });
              }, 1200);
            }
            handleInfoClickSilent(d.device_id);
          });
          
          const marker = new mapboxgl.Marker({ element: el, offset: [-0, -0] })
            .setLngLat([d.longitude, d.latitude])
            .addTo(map);
          markers.set(key, marker);
          console.log('✅ Marker created and added to map for device:', d.device_id, 'with bearing:', bearing.toFixed(1) + '°');
        } catch (e) {
          console.error('❌ Error creating marker for device', d.device_id, ':', e);
        }
      }
    });
  }, [devices, handleInfoClickSilent]);

  const handleFabInfoClick = async () => {
    if (devices.length > 0) {
      const firstDevice = devices[0];
      const map = mapRef.current;
      if (map && typeof firstDevice.latitude === 'number' && typeof firstDevice.longitude === 'number') {
        const maxZoom = map.getMaxZoom();
        map.flyTo({ 
          center: [firstDevice.longitude, firstDevice.latitude], 
          zoom: maxZoom, 
          essential: true,
          duration: 1200
        });
        // Ensure zoom reaches maximum after animation completes
        setTimeout(() => {
          map.zoomTo(maxZoom, { duration: 0 });
        }, 1200);
      }
      await handleInfoClickSilent(firstDevice.device_id);
    }
  };

  // Auto-focus on first device when data loads (but only on initial load, not on refresh)
  const hasInitializedRef = useRef(false);
  const lastFollowCamUpdateRef = useRef<number>(0);
  const velocityHistoryRef = useRef<{ timestamp: number; distance: number }[]>([]);
  const smoothBearingRef = useRef<number>(0);

  // Calculate movement speed from position history
  function calculateSpeed(): number {
    const history = velocityHistoryRef.current;
    if (history.length < 2) return 0;
    
    const recent = history.filter(h => Date.now() - h.timestamp < 10000); // Last 10 seconds
    if (recent.length < 2) return 0;
    
    const totalDistance = recent.reduce((sum, h) => sum + h.distance, 0);
    const timeWindow = Date.now() - recent[0].timestamp;
    const metersPerSecond = (totalDistance / 1000) / (timeWindow / 1000); // km to meters
    return Math.max(0, metersPerSecond);
  }

  // Smoothly interpolate bearing to avoid camera jitter during turns
  function interpolateBearing(targetBearing: number, currentBearing: number, factor: number = 0.2): number {
    let diff = targetBearing - currentBearing;
    
    // Handle 360-degree wraparound (e.g., 350° to 10°)
    if (diff > 180) diff -= 360;
    if (diff < -180) diff += 360;
    
    return (currentBearing + diff * factor + 360) % 360;
  }

  useEffect(() => {
    if (!mapRef.current || devices.length === 0) return;
    const map = mapRef.current;
    const device = devices[0];
    if (typeof device.latitude !== 'number' || typeof device.longitude !== 'number') return;

    // Only auto-follow on initial load, not when user already has panel open
    if (!hasInitializedRef.current && !panelInfo) {
      hasInitializedRef.current = true;
      map.flyTo({
        center: [device.longitude, device.latitude],
        zoom: 16,
        essential: true,
        duration: 1000
      });
      console.log('Flying to first device:', device.longitude, device.latitude);
      return; // Exit early, don't do the follow-cam effect on initial load
    }

    // Only do follow-cam effect if user has a panel open (intentional viewing)
    // But skip if we're just refreshing data (refresh button pressed)
    if (!panelInfo || isRefreshingRef.current) return;

    // Throttle follow-cam updates to smooth motion
    const now = Date.now();
    if (now - lastFollowCamUpdateRef.current < 300) return; // Update every 300ms for smooth rotation
    lastFollowCamUpdateRef.current = now;

    // Get bearing for the device (direction of travel)
    const key = String(device.device_id);
    const bearing = deviceBearingsRef.current.get(key) ?? 0;
    const speed = calculateSpeed();

    // **NEW: Use actual animated marker position, not stale device state**
    const currentMarkerPos = markerCurrentPositionRef.current.get(key) || { 
      lat: device.latitude, 
      lng: device.longitude 
    };

    // Smoothly interpolate bearing for natural turn following
    // Higher speed = faster camera rotation, slower speed = slower rotation
    const smoothFactor = 0.15 + (Math.min(speed / 10, 1) * 0.25); // 0.15-0.4 based on speed
    const smoothBearing = interpolateBearing(bearing, smoothBearingRef.current, smoothFactor);
    smoothBearingRef.current = smoothBearing;

    // Dynamic camera parameters based on speed and movement
    const speedFactor = Math.min(speed / 5, 1); // Normalize to 0-1 (5 m/s = max)
    
    // Adaptive pitch - higher when moving fast, lower when slow
    // This creates the "looking down the road" effect
    const basePitch = 45; // Start at 45° for road view
    const maxPitch = 70;  // Up to 70° when moving fast
    const pitch = basePitch + (maxPitch - basePitch) * speedFactor;

    // Adaptive offset distance - behind marker but visible
    // Faster = larger offset, slower = tighter offset
    const baseOffset = 0.00008; // ~8m very close
    const maxOffset = 0.0004;   // ~40m when moving fast
    const offsetDistance = baseOffset + (maxOffset - baseOffset) * speedFactor;

    // Adaptive zoom - further when moving fast, closer when slow
    const baseZoom = 17.5;
    const zoomOut = -2.5; // Zoom out 2.5 levels when fast
    const zoomLevel = baseZoom + (zoomOut * speedFactor);

    // Position camera BEHIND the marker, in the opposite direction of travel
    // This creates the "following" effect where marker is ahead of camera
    const bearingRad = smoothBearing * Math.PI / 180;
    const offsetLat = currentMarkerPos.lat - offsetDistance * Math.cos(bearingRad);
    const offsetLng = currentMarkerPos.lng - offsetDistance * Math.sin(bearingRad);

    // Apply navigation mode camera movement
    // Key: bearing changes smoothly, camera follows turns, marker stays centered
    map.easeTo({
      center: [offsetLng, offsetLat],
      zoom: zoomLevel,
      pitch: Math.round(pitch),
      bearing: Math.round(smoothBearing), // Camera rotation matches road direction
      duration: 300, // Smooth transitions
      essential: true
    });

    console.log(`🛣️ Navigation: speed=${speed.toFixed(1)}m/s, bearing=${smoothBearing.toFixed(0)}°, pitch=${Math.round(pitch)}°, zoom=${zoomLevel.toFixed(1)}`);
  }, [devices, panelInfo]);

  return (
    <Box sx={{ height: '100vh', width: '100vw', position: 'relative', overflow: 'hidden' }}>
      <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', zIndex: 1100 }}>
        <Header sx={{ bgcolor: 'transparent', boxShadow: 'none' }} />
      </Box>
      <div ref={mapContainerRef} style={{ 
        height: '100%', 
        width: '100%', 
        zIndex: 1,
        paddingBottom: panelInfo ? 'calc(100vh - 40vh - 80px)' : '0',
        transition: 'padding 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
        boxSizing: 'border-box'
      }} />
      
      {/* Mapbox Logo - Always Visible */}
     <style>{`
        .mapboxgl-ctrl-bottom-left {
          position: fixed !important;
          left: 12px !important;
          z-index: 1000 !important;
          transition: bottom 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
          bottom: ${panelInfo && panelHeight > 0 ? `${panelHeight + 12}px` : '12px'} !important;
        }
        
        .mapboxgl-ctrl-logo {
          display: block !important;
          opacity: 1 !important;
          visibility: visible !important;
        }
        /* Hide right-side attribution */
        .mapboxgl-ctrl-bottom-right {
          display: none !important;
        }
        
        /* Dark mode styles for Mapbox logo */
        ${isDark ? `
          .mapboxgl-ctrl-logo {
            padding: 4px !important;
            border-radius: 4px !important;
          }
          .mapboxgl-ctrl-logo svg {
            filter: brightness(0) invert(1) !important;
          }
        ` : ''}
      
      `}</style>
      
      
      <Stack
        spacing={2}
        sx={{
          position: 'fixed',
          zIndex: 1150,
          transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
          
          // Mobile (xs: 0-600px)
          right: '12px',
          left: 'auto',
          bottom: panelInfo && panelHeight > 0 ? `${panelHeight + 12}px` : '24px',
          
          // Tablet landscape (sm: 600-960px)
          '@media (min-width: 600px)': {
            right: '16px',
            bottom: panelInfo && panelHeight > 0 ? `${panelHeight + 12}px` : '24px',
          },
          
          // Tablet (md: 960-1200px)
          '@media (min-width: 960px)': {
            right: '24px',
            left: 'auto',
            bottom: panelInfo && panelHeight > 0 ? `${panelHeight + 12}px` : '24px',
          },
          
          // Desktop (lg: 1200px+)
          '@media (min-width: 1200px)': {
            bottom: '24px',
            right: panelInfo ? '404px' : '24px',
            left: 'auto',
          },
        }}
      >
        <Tooltip title="Show Device Info" placement="left" arrow>
          <Fab 
            aria-label="device info" 
            onClick={handleFabInfoClick} 
            size="medium"
            sx={getIOS_FAB_STYLE(isDark)}
          >
            <InfoOutlinedIcon sx={{ fontSize: 26 }} />
          </Fab>
        </Tooltip>

        <Tooltip title="Refresh Location" placement="left" arrow>
          <Fab 
            aria-label="reload" 
            onClick={handleRefresh} 
            size="medium"
            sx={getIOS_FAB_STYLE(isDark)}
          >
            <RefreshIcon sx={{ fontSize: 26 }} />
          </Fab>
        </Tooltip>
      </Stack>
      <LocationInfoPanel data={panelInfo} onClose={() => setPanelInfo(null)} isLoading={isPanelLoading} panelRef={panelRef} maxHeight={maxPanelHeight} compactness={compactness} />
    </Box>
  );
};

export default LocationPage;
import React, { useEffect, useRef, useState } from 'react';
import LocationInfoPanel, { LocationInfoPanelData } from '../components/LocationComp/LocationInfoPanel';
import { Box, Fab, Stack, Tooltip, useTheme } from '@mui/material'; // Added Tooltip and useTheme
import RefreshIcon from '@mui/icons-material/Refresh';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined'; // Switched to Outlined for iOS look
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
}

interface DeviceLocationWithLastSeen extends DeviceLocation {
  lastSeen: number;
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
  const isRefreshingRef = useRef(false);
  const refreshDebounceRef = useRef(false);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<Map | null>(null);
  
  // Set document title
  useEffect(() => {
    document.title = 'Location | GabayLakad';
  }, []);
  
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
  useEffect(() => {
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
        street_name: (data as any).street_name,
        city_name: (data as any).city_name,
        place_name: (data as any).place_name,
        timestamp: new Date().toISOString(),
        fullData: data
      });
      
      const id = (data as any).device_id ?? (data as any).serial_number ?? null;
      if (id && typeof data.latitude === 'number' && typeof data.longitude === 'number') {
        console.log(`✅ [LOCATION_UPDATE] Valid data for device ${id}, updating state`);
        setDevices((prev) => {
          const now = Date.now();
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
      } else {
        console.warn(`❌ [LOCATION_UPDATE] Invalid data - missing id or coordinates`, { id, lat: data.latitude, lng: data.longitude });
      }
    });

    // Listen for sensor events (including obstacle detection)
    socket.on('sensor_log', (data: any) => {
      console.log('📊 [SENSOR_LOG] Received:', data);
      if (data.event_type === 'obstacle' && panelInfo) {
        // Update panel with new obstacle data if panel is open
        try {
          const details = typeof data.details === 'string' ? JSON.parse(data.details) : (data.details || {});
          setPanelInfo((prev) => prev ? {
            ...prev,
            obstacle_distance: details.distance ?? prev.obstacle_distance,
            obstacle_severity: details.severity ?? prev.obstacle_severity,
            obstacle_history: prev.obstacle_history 
              ? [{
                  id: data.id ?? Date.now(),
                  distance: details.distance ?? 0,
                  direction: details.direction ?? null,
                  timestamp: data.timestamp ?? new Date().toISOString()
                }, ...prev.obstacle_history.slice(0, 9)]
              : [{
                  id: data.id ?? Date.now(),
                  distance: details.distance ?? 0,
                  direction: details.direction ?? null,
                  timestamp: data.timestamp ?? new Date().toISOString()
                }]
          } : prev);
          console.log('✅ Panel updated with new obstacle data');
        } catch (err) {
          console.error('Error parsing sensor event:', err);
        }
      }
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
  }, [panelInfo]);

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

    // Capture refs for cleanup
    const markers = markersRef.current;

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
      if (mapRef.current) {
        try {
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
    
    console.log('🔄 Updating markers, devices count:', devices.length, 'Devices:', devices.map(d => ({ id: d.device_id, lat: d.latitude, lng: d.longitude })));
    
    const markers = markersRef.current;
    // Remove markers for devices not seen recently
    const now = Date.now();
    markers.forEach((marker: mapboxgl.Marker, key: string) => {
      const found = devices.find(d => String(d.device_id) === key && now - d.lastSeen < 60000);
      if (!found) {
        try {
          marker.remove();
          markers.delete(key);
          console.log('Removed marker for device:', key);
        } catch (e) {
          console.warn('Error removing marker:', e);
        }
      }
    });
    
    // Add/update markers for current devices
    devices.filter(d => now - d.lastSeen < 60000).forEach(d => {
      const key = String(d.device_id);
      if (markers.has(key)) {
        // Update position
        try {
          markers.get(key)!.setLngLat([d.longitude, d.latitude]);
          console.log('Updated marker position for device:', d.device_id);
        } catch (e) {
          console.warn('Error updating marker position:', e);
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
          
          // Use text arrow directly
          el.textContent = '▲';
          el.style.fontSize = '28px';
          el.style.color = '#007AFF';
          el.style.fontWeight = 'bold';
          el.style.lineHeight = '1';
          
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
          console.log('✅ Marker created and added to map for device:', d.device_id, 'at', [d.longitude, d.latitude]);
        } catch (e) {
          console.error('❌ Error creating marker for device', d.device_id, ':', e);
        }
      }
    });
  }, [devices]);

  // Fetch device info WITHOUT shimmer effect (used by info button and marker clicks)
  const handleInfoClickSilent = async (deviceId: string | number) => {
    // NO setIsPanelLoading - fetch silently without shimmer
    try {
      const [deviceRes, obstacleRes] = await Promise.all([
        fetchWithAuth(`/api/dashboard/device/${deviceId}`, {
          headers: { 'Content-Type': 'application/json' }
        }),
        fetchWithAuth(`/api/dashboard/obstacle`, {
          headers: { 'Content-Type': 'application/json' }
        })
      ]);

      if (!deviceRes.ok) throw new Error(`Failed to fetch device info: ${deviceRes.statusText}`);
      
      const raw = await deviceRes.json();
      let payload: any = raw;
      if (raw && raw.success && Array.isArray(raw.data)) {
        payload = raw.data[0] ?? null;
      } else if (Array.isArray(raw) && raw.length > 0) {
        payload = raw[0];
      }

      // Fetch obstacle data
      let obstacleData: any = null;
      if (obstacleRes.ok) {
        const obstacleRaw = await obstacleRes.json();
        if (obstacleRaw.success && obstacleRaw.current) {
          obstacleData = obstacleRaw.current;
        }
      }

      // Update LocationInfoPanel with device data
      const panelData: LocationInfoPanelData = {
        device_name: payload?.device_name ?? null,
        street_name: payload?.street_name ?? null,
        city_name: payload?.city_name ?? null,
        place_name: payload?.place_name ?? null,
        poi_name: payload?.poi_name ?? null,
        poi_type: payload?.poi_type ?? null,
        poi_distance_km: payload?.poi_distance_km ?? null,
        poi_distance_m: payload?.poi_distance_m ?? null,
        isOnline: true,
        timestamp: payload?.location_timestamp ?? payload?.timestamp ?? null,
        latitude: payload?.latitude ?? null,
        longitude: payload?.longitude ?? null,
        // Obstacle data
        obstacle_distance: obstacleData?.obstacle_distance ?? null,
        obstacle_severity: obstacleData?.obstacle_severity ?? null,
      };
      setPanelInfo(panelData);
    } catch (err) {
      console.error('Error fetching device info:', err);
      setPanelInfo(null);
    }
  };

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

  const prevPositionRef = useRef<{lat: number, lng: number} | null>(null);
  const prevBearingRef = useRef<number>(0);

  // Auto-focus on first device when data loads (but only on initial load, not on refresh)
  const hasInitializedRef = useRef(false);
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

    // Calculate bearing if previous position exists
    let bearing = prevBearingRef.current;
    let shouldUpdateBearing = false;
    if (prevPositionRef.current) {
      const dist = Math.sqrt(
        Math.pow(device.latitude - prevPositionRef.current.lat, 2) +
        Math.pow(device.longitude - prevPositionRef.current.lng, 2)
      );
      // Only update bearing if moved > 0.00005 deg (~5m)
      if (dist > 0.00005) {
        bearing = getBearing(
          prevPositionRef.current.lat,
          prevPositionRef.current.lng,
          device.latitude,
          device.longitude
        );
        shouldUpdateBearing = true;
      }
    } else {
      bearing = map.getBearing();
      shouldUpdateBearing = true;
    }
    prevPositionRef.current = { lat: device.latitude, lng: device.longitude };
    if (shouldUpdateBearing) prevBearingRef.current = bearing;

    // Offset camera center slightly behind device (chase cam effect)
    const offsetDistance = 0.0003; // ~30m, adjust as needed
    const bearingRad = (bearing + 180) * Math.PI / 180; // "behind" the device
    const offsetLat = device.latitude + offsetDistance * Math.cos(bearingRad);
    const offsetLng = device.longitude + offsetDistance * Math.sin(bearingRad);

    // Smoothly move camera to follow marker with tilt and bearing
    map.easeTo({
      center: [offsetLng, offsetLat],
      zoom: Math.max(map.getZoom(), 15),
      pitch: 60,
      bearing,
      duration: 800,
      essential: true
    });

    // Rotate marker <div> element according to bearing
    const markers = markersRef.current;
    const key = String(device.device_id);
    if (markers.has(key)) {
      const marker = markers.get(key);
      if (marker && marker.getElement()) {
        marker.getElement().style.transition = 'transform 0.6s ease';
        marker.getElement().style.transformOrigin = 'center';
        marker.getElement().style.transform = `rotate(${bearing}deg)`;
      }
    }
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
        
        /* Responsive positioning for mobile */
        @media (max-width: 1200px) {
          .mapboxgl-ctrl-bottom-left {
            bottom: ${panelInfo ? 'calc(50vh)' : ''} !important;
            transition: bottom 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) !important;
          }
        }
      
      `}</style>
      
      <Stack
        spacing={2}
        sx={{
          position: 'fixed',
          bottom: {
            xs: panelInfo ? 'calc(100vh - 45vh - 30px)' : '24px',
            lg: '24px',
          },
          right: {
            xs: '12px',
            lg: panelInfo ? 'auto' : '24px',
          },
          left: {
            xs: 'auto',
            lg: panelInfo ? 'calc(100% - 350px - 24px - 24px - 48px)' : 'auto',
          },
          zIndex: 1100,
          transition: 'all 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)',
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
      <LocationInfoPanel data={panelInfo} onClose={() => setPanelInfo(null)} isLoading={isPanelLoading} />
    </Box>
  );
};

export default LocationPage;
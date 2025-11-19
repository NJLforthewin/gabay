import { useSocketLocation } from '../../../hooks/useSocketLocation';
  import React, { useState, useEffect, useMemo } from 'react';
  import { DeviceInfo } from '../../LocationComp/DeviceInfoModal';
  import DashboardCardBoundary from './DashboardCardBoundary';
  import LoadingValue from '../../utils/LoadingValue';
  import { Paper, Stack, Typography } from '@mui/material';
  import LocationOnIcon from '@mui/icons-material/LocationOn';
  import { fetchWithAuth } from '../../../utils/fetchWithAuth';
  import { useTheme } from '@mui/material/styles';

const fetchLocation = async () => {
  const res = await fetchWithAuth('/api/dashboard/location');
  if (!res.ok) throw new Error('Failed to fetch device locations');
  return await res.json();
};



interface DashboardLocationCardProps {
  serialNumber: string;
}



const DashboardLocationCard: React.FC<DashboardLocationCardProps> = ({ serialNumber }) => {
  const { location: socketLocation } = useSocketLocation(serialNumber);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const theme = useTheme();

  useEffect(() => {
    let mounted = true;
    let lastData: any = null;
    const fetchAndUpdate = () => {
      setLoading(true);
      fetchLocation().then(res => {
        // DEBUG: Log backend response
        if (mounted) {
          setLoading(false);
          // Backend now returns a single row array for the current user's device
          const deviceData = Array.isArray(res.data) ? res.data[0] : null;
          if (deviceData) {
            setData(deviceData);
            lastData = deviceData;
          } else if (lastData) {
            setData(lastData);
          } else {
            setData(null);
          }
        }
      }).catch(() => {
        setLoading(false);
        if (mounted && lastData) {
          setData(lastData);
        }
      });
    };
    fetchAndUpdate();
    const interval = setInterval(fetchAndUpdate, 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, [serialNumber]);

  const info: DeviceInfo | null = useMemo(() => {
    let lat, lng, ts;
    if (socketLocation) {
      lat = socketLocation.latitude;
      lng = socketLocation.longitude;
      ts = socketLocation.timestamp;
      return {
        latitude: lat,
        longitude: lng,
        timestamp: ts,
        battery_level: socketLocation.battery_level ?? null,
        signal_strength: socketLocation.signal_strength ?? null,
        speed: socketLocation.speed ?? null,
        altitude: socketLocation.altitude ?? null,
        accuracy: socketLocation.accuracy ?? null,
        street_name: socketLocation.street_name ?? null,
        city_name: socketLocation.city_name ?? null,
        place_name: socketLocation.place_name ?? null,
        context_tag: socketLocation.context_tag ?? null,
        poi_name: socketLocation.poi_name ?? null,
        poi_type: socketLocation.poi_type ?? null,
        poi_lat: socketLocation.poi_lat ?? null,
        poi_lon: socketLocation.poi_lon ?? null,
        poi_distance_km: socketLocation.poi_distance_km ?? null,
        poi_distance_m: socketLocation.poi_distance_m ?? null
      };
    } else {
      const loc = data;
      lat = loc?.latitude;
      lng = loc?.longitude;
      ts = loc?.timestamp || loc?.location_timestamp;
      return lat !== undefined ? {
        latitude: lat,
        longitude: lng,
        timestamp: ts,
        battery_level: loc?.battery_level ?? null,
        signal_strength: loc?.signal_strength ?? null,
        speed: loc?.speed ?? null,
        altitude: loc?.altitude ?? null,
        accuracy: loc?.accuracy ?? null,
        street_name: loc?.street_name ?? null,
        city_name: loc?.city_name ?? null,
        place_name: loc?.place_name ?? null,
        context_tag: loc?.context_tag ?? null,
        poi_name: loc?.poi_name ?? null,
        poi_type: loc?.poi_type ?? null,
        poi_lat: loc?.poi_lat ?? null,
        poi_lon: loc?.poi_lon ?? null,
        poi_distance_km: loc?.poi_distance_km ?? null,
        poi_distance_m: loc?.poi_distance_m ?? null
      } : null;
    }
  }, [socketLocation, data]);
  
  const displayStreet = !loading && info && info.street_name && String(info.street_name).trim()
    ? info.street_name
    : '';
  const displayPlace = !loading && info && info.place_name && String(info.place_name).trim()
    ? info.place_name
    : '';

  return (
    <DashboardCardBoundary>
      <Paper 
        elevation={2} 
        sx={{ 
          p: 2, 
          borderRadius: 3, 
          height: 180, 
          minHeight: 180, 
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'space-between' 
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Typography variant="body2" fontWeight="600" color="text.secondary">
            LOCATION
          </Typography>
          <LocationOnIcon sx={{ color: theme.palette.primary.main, fontSize: '2rem' }} />
        </Stack>
        <Stack spacing={0.5}>
          <Typography variant="caption" color="text.secondary">
            Street
          </Typography>
            <Typography  component="span" >
              <LoadingValue loading={loading} value={displayStreet} height="1.48em" />
            </Typography>
        </Stack>
        <Stack spacing={0.5} sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Place
          </Typography>
            <Typography component="span" >
              <LoadingValue loading={loading} value={displayPlace}  height="1.48em" />
            </Typography>
        </Stack>
      </Paper>
    </DashboardCardBoundary>
  );

};

export default DashboardLocationCard;

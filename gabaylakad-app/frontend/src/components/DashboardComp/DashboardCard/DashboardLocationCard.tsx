import React, { useState, useEffect, useMemo } from 'react';
import { useSocketLocation } from '../../../hooks/useSocketLocation';
import DashboardCardBoundary from './DashboardCardBoundary';
import { useLanguage } from '../../../context/LanguageContext';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchLocation = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/location');
    if (!res.ok) {
      if (res.status === 404) return { data: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { data: [] };
  }
};

const DashboardLocationCard: React.FC<{ serialNumber: string }> = ({ serialNumber }) => {
  const { t } = useLanguage();
  const { location: socketLocation } = useSocketLocation(serialNumber);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const COLOR = '#007AFF';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true); else setLoading(true);
      try {
        const res = await fetchLocation();
        if (mounted && res) {
            const deviceData = Array.isArray(res.data) ? res.data[0] : null;
            if (deviceData) {
              console.log('📊 [DASHBOARD-REST] Fetched location data:', {
                street_name: deviceData.street_name,
                city_name: deviceData.city_name,
                place_name: deviceData.place_name,
                latitude: deviceData.latitude,
                longitude: deviceData.longitude,
                timestamp: new Date().toISOString()
              });
              setData(deviceData);
            } else {
              console.warn('📊 [DASHBOARD-REST] No data in response');
            }
        }
      } catch (error) {
        console.error('📊 [DASHBOARD-REST] Fetch error:', error);
      } finally {
        if (mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, [serialNumber]);

  const info = useMemo(() => {
      if (socketLocation) {
        console.log('📱 [DASHBOARD-SOCKET] Using socket location:', {
          street_name: socketLocation.street_name,
          place_name: socketLocation.place_name,
          city_name: socketLocation.city_name
        });
        return { ...socketLocation, street_name: socketLocation.street_name, place_name: socketLocation.place_name };
      }
      if (data) {
        console.log('📱 [DASHBOARD-REST-DISPLAY] Using REST location:', {
          street_name: data.street_name,
          place_name: data.place_name,
          city_name: data.city_name
        });
        return { ...data, street_name: data.street_name, place_name: data.place_name };
      }
      console.log('📱 [DASHBOARD-DISPLAY] No location data available');
      return null;
  }, [socketLocation, data]);

  const hasValidData = info && (info.street_name || info.place_name);
  const street = hasValidData ? info.street_name : null;
  const place = hasValidData ? info.place_name : null;
  const isStale = !hasValidData && !loading;

  return (
    <DashboardCardBoundary>
      <Paper 
        elevation={0}
        sx={{ 
          p: 2.5, 
          borderRadius: '24px', 
          minHeight: 180, // Removed height: 100%
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'space-between',
          bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
          border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
          position: 'relative',
          overflow: 'hidden'
        }}
      >
        {refreshing && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 2, background: `linear-gradient(90deg, transparent, ${theme.palette.primary.main}, transparent)`, animation: 'loadingScan 1.5s infinite linear', '@keyframes loadingScan': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } } }} />
        )}
        
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}` }}>
            <LocationOnIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
            {t('dashboard.location')}
          </Typography>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', transition: 'all 0.2s ease-in-out' }}>
            
            {/* Slot A: LABEL (Always Visible) */}
            <Box sx={{ minHeight: 20, mb: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block', lineHeight: 1 }}>
                {t('dashboard.currentlyAt')}
              </Typography>
            </Box>

            {/* Slot B: VALUE (Skeleton inside) */}
            <Typography variant="h6" fontWeight={800} sx={{ 
              color: isStale ? (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)') : (isDark ? '#FFF' : '#1C1C1E'),
              lineHeight: 1.2,
              overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2,
              minHeight: '29px' // Force exact height
            }}>
              {loading && !refreshing ? <Skeleton width="60%" /> : (isStale ? 'Syncing...' : (street || 'Syncing...'))}
            </Typography>

            {/* Slot C: FOOTER (Skeleton inside) */}
            <Box sx={{ minHeight: 20, mt: 0.75, overflow: 'hidden' }}>
              <Typography variant="body2" sx={{ 
                color: isStale ? (isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)') : (isDark ? '#AEAEB2' : '#8E8E93'),
                fontWeight: 500, lineHeight: 1, display: 'flex', alignItems: 'center'
              }}>
                {loading && !refreshing ? <Skeleton width="80%" /> : (place || (isStale ? 'Waiting for GPS...' : ''))}
              </Typography>
            </Box>
        </Box>
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardLocationCard;
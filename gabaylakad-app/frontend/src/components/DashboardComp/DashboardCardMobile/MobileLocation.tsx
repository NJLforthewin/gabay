import React, { useState, useEffect, useMemo } from 'react';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import { useLanguage } from '../../../context/LanguageContext';
import { useSocketLocation } from '../../../hooks/useSocketLocation';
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

const MobileLocation: React.FC<{ serialNumber?: string }> = ({ serialNumber = '' }) => {
  const { t } = useLanguage();
  const { location: socketLocation } = useSocketLocation(serialNumber);
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const COLOR = '#007AFF'; // System Blue

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetchLocation();
        if (mounted && res) {
          const deviceData = Array.isArray(res.data) ? res.data[0] : null;
          if (deviceData) setData(deviceData);
        }
      } finally {
        if (mounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, [serialNumber]);

  const info = useMemo(() => {
    // Prioritize socket location over REST data
    if (socketLocation) {
      return { street_name: socketLocation.street_name, place_name: socketLocation.place_name };
    }
    if (data) {
      return { street_name: data.street_name, place_name: data.place_name };
    }
    return null;
  }, [socketLocation, data]);

  const hasValidData = info && (info.street_name || info.place_name);
  const street = hasValidData ? info.street_name : null;
  const place = hasValidData ? info.place_name : null;
  const isStale = !hasValidData && !loading;

  const LoadingSkeleton = () => (
    <Box>
      <Skeleton variant="text" width="85%" height={28} sx={{ mb: 1 }} />
      <Skeleton variant="text" width="65%" height={20} />
    </Box>
  );

  return (
    <Paper 
      elevation={0}
      sx={{ 
        p: 2.5, 
        borderRadius: '24px', 
        height: 180, 
        minHeight: 180, 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'space-between',
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        boxShadow: isDark ? 'none' : '0 8px 24px rgba(0,0,0,0.04)',
        position: 'relative',
        overflow: 'hidden'
      }}
    >
      {refreshing && (
        <Box 
          sx={{ 
            position: 'absolute', top: 0, left: 0, width: '100%', height: 2, 
            background: `linear-gradient(90deg, transparent, ${theme.palette.primary.main}, transparent)`,
            animation: 'loadingScan 1.5s infinite linear',
            '@keyframes loadingScan': {
              '0%': { transform: 'translateX(-100%)' },
              '100%': { transform: 'translateX(100%)' }
            }
          }} 
        />
      )}
      {/* Header with Icon and Label - Always Visible */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Box sx={{ 
          width: 36, height: 36, borderRadius: '10px',
          background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}`
        }}>
          <LocationOnIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          {t('dashboard.location')}
        </Typography>
      </Stack>

      {/* Content Area - Animated */}
      {loading && !info && !refreshing ? (
        <LoadingSkeleton />
      ) : isStale ? (
        // No Data State
        <Box sx={{ transition: 'all 0.2s ease-in-out' }}>
          <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
            {t('dashboard.currentlyAt')}
          </Typography>
          <Typography variant="h6" fontWeight={800} sx={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)', lineHeight: 1.2 }}>
            Location Unavailable
          </Typography>
          <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)', mt: 0.5, fontWeight: 500 }}>
            Waiting for GPS...
          </Typography>
        </Box>
      ) : (
        // Valid Data State
        <Box sx={{ transition: 'all 0.2s ease-in-out' }}>
          <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
            {t('dashboard.currentlyAt')}
          </Typography>
          <Typography variant="h6" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', lineHeight: 1.2 }}>
            {street || 'Location Unavailable'}
          </Typography>
          <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 0.5, fontWeight: 500 }}>
            {place || 'No place data'}
          </Typography>
        </Box>
      )}
    </Paper>
  );
};

export default MobileLocation;
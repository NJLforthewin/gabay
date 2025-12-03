import React, { useState, useEffect } from 'react';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import HighlightIcon from '@mui/icons-material/Highlight';
import { useLanguage } from '../../../context/LanguageContext';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchNightReflector = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/nightreflector');
    if (!res.ok) {
      if (res.status === 404) return { data: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { data: [] };
  }
};

const MobileNightReflector: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const COLOR = '#AF52DE';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetchNightReflector();
        if (mounted && res) setData(res);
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
  }, []);

  const refl = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const rawStatus = refl ? (refl.status || refl.reflector_status) : null;
  const lastChecked = refl ? refl.last_checked : null;
  
  // Status determination
  let statusLabel = null;
  if (rawStatus) {
    const s = String(rawStatus).toLowerCase();
    if (s === 'on' || s === 'active') statusLabel = 'On';
    else if (s === 'off' || s === 'inactive') statusLabel = 'Off';
    else statusLabel = String(rawStatus);
  }
  
  const isOn = statusLabel === 'On';

  const LoadingSkeleton = () => (
    <Box>
      <Skeleton variant="text" width={100} height={36} />
      <Skeleton variant="text" width={120} height={20} sx={{ mt: 1 }} />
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
        // Ambient glow if ON
        background: isOn 
          ? (isDark ? `linear-gradient(180deg, #1C1C1E 0%, ${alpha(COLOR, 0.2)} 100%)` : `linear-gradient(180deg, #FFFFFF 0%, ${alpha(COLOR, 0.05)} 100%)`)
          : (isDark ? '#1C1C1E' : '#FFFFFF'),
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        boxShadow: isOn && !isDark ? `0 8px 24px ${alpha(COLOR, 0.15)}` : 'none',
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
          <HighlightIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          {t('dashboard.lights')}
        </Typography>
      </Stack>

      {/* Content Area - Animated */}
      {loading && !refreshing ? (
        <LoadingSkeleton />
      ) : statusLabel === null ? (
        // No Data State
        <Box sx={{ transition: 'all 0.2s ease-in-out' }}>
          <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
            {t('dashboard.mode')}
          </Typography>
          <Typography variant="h5" fontWeight={800} sx={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)' }}>
            Syncing...
          </Typography>
          {/* Only show checked label if lastChecked exists */}
        </Box>
      ) : (
        // Valid Data State
        <Box sx={{ transition: 'all 0.2s ease-in-out' }}>
          <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
            {t('dashboard.mode')}
          </Typography>
          <Typography variant="h5" fontWeight={800} sx={{ color: isOn ? COLOR : (isDark ? '#FFF' : '#1C1C1E') }}>
            {statusLabel}
          </Typography>
          {/* Conditionally render checked label only if lastChecked exists */}
          {lastChecked !== null && lastChecked !== undefined && (
            <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 0.5, fontWeight: 500 }}>
              {t('dashboard.checked')}: {lastChecked}
            </Typography>
          )}
        </Box>
      )}
    </Paper>
  );
};

export default MobileNightReflector;
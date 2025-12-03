import React, { useState, useEffect } from 'react';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import { useLanguage } from '../../../context/LanguageContext';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchEmergency = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/emergency');
    if (!res.ok) {
      if (res.status === 404) return { data: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { data: [] };
  }
};

const MobileEmergency: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const COLOR = '#FF3B30';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetchEmergency();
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

  const emer = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const rawStatus = emer ? (emer.alert_type || emer.status) : null;
  const trigger = emer ? emer.trigger_type : null;
  
  // Status determination
  const status = rawStatus ? String(rawStatus) : null;
  const isAlert = status && status.toLowerCase() !== 'safe' && status.toLowerCase() !== 'ready' && status.toLowerCase() !== 'unknown';

  const LoadingSkeleton = () => (
    <Box>
      <Skeleton variant="text" width={120} height={36} />
      <Skeleton variant="text" width={140} height={20} sx={{ mt: 1 }} />
    </Box>
  );  return (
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
        // Dynamic Background based on Alert Status
        bgcolor: isAlert 
          ? (isDark ? alpha(COLOR, 0.15) : '#FFEFEE') 
          : (isDark ? '#1C1C1E' : '#FFFFFF'),
        border: isAlert 
          ? `1px solid ${COLOR}` 
          : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)'),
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
          <WarningIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isAlert ? COLOR : (isDark ? '#8E8E93' : '#C7C7CC'), letterSpacing: 1 }}>
          {t('dashboard.emergency')}
        </Typography>
      </Stack>

      {/* Content Area - Animated */}
      {loading && !refreshing ? (
        <LoadingSkeleton />
      ) : status === null ? (
        // No Data State
        <Box sx={{ transition: 'all 0.2s ease-in-out' }}>
          <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5}>
            {t('dashboard.status')}
          </Typography>
          <Typography variant="h5" fontWeight={800} sx={{ color: isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)', textTransform: 'capitalize' }}>
            System Ready
          </Typography>
          {/* Only show checked label if trigger exists */}
        </Box>
      ) : (
        // Valid Data State
        <Box sx={{ transition: 'all 0.2s ease-in-out' }}>
          <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5}>
            {t('dashboard.status')}
          </Typography>
          <Typography variant="h5" fontWeight={800} sx={{ color: isAlert ? COLOR : (isDark ? '#FFF' : '#1C1C1E'), textTransform: 'capitalize' }}>
            {status}
          </Typography>
          {/* Conditionally render checked label only if trigger exists */}
          {trigger !== null && trigger !== undefined && (
            <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 0.5, fontWeight: 500 }}>
              {t('dashboard.checked')}: {trigger}
            </Typography>
          )}
        </Box>
      )}
    </Paper>
  );
};

export default MobileEmergency;
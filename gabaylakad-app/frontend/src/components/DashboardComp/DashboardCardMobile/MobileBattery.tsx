import React, { useState, useEffect } from 'react';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import BatteryStdIcon from '@mui/icons-material/BatteryStd';
import { useLanguage } from '../../../context/LanguageContext';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';
import { motion, AnimatePresence } from 'framer-motion';

const fetchBattery = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/battery');
    if (!res.ok) {
      if (res.status === 404) return { data: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { data: [] };
  }
};

const MobileBattery: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true);
      else setLoading(true);
      try {
        const res = await fetchBattery();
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

  let batt: any = null;
  if (Array.isArray(data?.data) && data.data.length > 0) batt = data.data[0];
  else if (data && !Array.isArray(data)) batt = data;
  
  const level = batt?.level ?? batt?.battery_level;
  const validLevel = !loading && level !== undefined && level !== null ? level : null;
  const hasNoData = !loading && validLevel === null;
  
  // Color Logic
  let COLOR = '#34C759';
  if (validLevel && validLevel < 20) COLOR = '#FF3B30';
  else if (validLevel && validLevel < 50) COLOR = '#FF9500';

  // Skeleton Component
  const LoadingSkeleton = () => (
    <Box>
      <Skeleton variant="text" width="70%" height={48} sx={{ mb: 1 }} />
      <Skeleton variant="text" width="60%" height={20} />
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
          <BatteryStdIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          {t('dashboard.battery')}
        </Typography>
      </Stack>

      {/* Content Area - Animated */}
      {loading && !refreshing ? (
        <LoadingSkeleton />
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={validLevel}
            initial={loading ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={loading ? { duration: 0.5 } : { duration: 0 }}
          >
            <Typography variant="h4" fontWeight={800} sx={{ 
              color: hasNoData ? (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)') : (isDark ? '#FFF' : '#1C1C1E'),
              letterSpacing: '-1px' 
            }}>
              {validLevel !== null ? `${validLevel}%` : '--'}
            </Typography>
            {/* Only show label if data exists */}
            {validLevel !== null ? (
              <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 1, fontWeight: 500 }}>
                {t('dashboard.lastUpdatedJustNow')}
              </Typography>
            ) : (
              <Typography variant="body2" sx={{ color: isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)', mt: 1, fontWeight: 500 }}>
                Waiting for device...
              </Typography>
            )}
          </motion.div>
        </AnimatePresence>
      )}
    </Paper>
  );
};

export default MobileBattery;
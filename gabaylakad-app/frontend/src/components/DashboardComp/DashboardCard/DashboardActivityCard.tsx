import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '@mui/material/styles';
import { Paper, Stack, Typography, Box, Skeleton, alpha } from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline'; 
import { fetchWithAuth } from '../../../utils/fetchWithAuth';
import { motion, AnimatePresence } from 'framer-motion';

const fetchActivity = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/activity');
    if (!res.ok) {
      if (res.status === 404) {
        return { data: [] }; // No device - return empty data
      }
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    console.error('[DashboardActivityCard] Fetch error:', err);
    return { data: [] }; // Return empty data on error
  }
};

const DashboardActivityCard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true); // Initial load
  const [refreshing, setRefreshing] = useState(false); // Background refresh
  const [error, setError] = useState<string | null>(null);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  useEffect(() => {
    let mounted = true;
    
    const fetchData = async (isBackground = false) => {
      if (!isBackground) setLoading(true);
      else setRefreshing(true);
      
      try {
        const res = await fetchActivity();
        if (mounted) {
          if (res && Object.keys(res).length > 0) {
            setData(res);
          }
          setError(null);
        }
      } catch (err) {
        if (mounted) {
          console.error('[DashboardActivityCard] Fetch error:', err);
          // Don't clear data on background error, just show indicator if needed
          if (!isBackground) setError(t('dashboard.unavailable'));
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
  }, [t]);

  const act = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const activity = act && (act.activity_type || act.event_type || act.last_activity || act.activity) 
    ? act.activity_type ?? act.event_type ?? act.last_activity ?? act.activity : t('dashboard.none');
  const steps = act?.payload?.steps ? act.payload.steps : 0;

  // Skeleton Component - Only for content (not labels)
  const LoadingSkeleton = () => (
    <Box>
      <Skeleton variant="text" width={140} height={40} sx={{ mb: 1 }} />
      <Stack direction="row" alignItems="baseline" spacing={0.5} mt={1}>
        <Skeleton variant="text" width={50} height={28} />
        <Skeleton variant="text" width={100} height={16} />
      </Stack>
    </Box>
  );

  return (
    <DashboardCardBoundary>
      <Paper 
        elevation={0}
        sx={{ 
          p: 2.5, 
          borderRadius: '24px', 
          height: '100%', 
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
        {/* Pulse indicator for auto-refresh */}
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
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Box sx={{ 
            width: 36, height: 36, borderRadius: '10px',
            background: `linear-gradient(135deg, #FF9500 0%, ${alpha('#FF9500', 0.7)} 100%)`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: `0 4px 12px ${alpha('#FF9500', 0.3)}`
          }}>
            <TimelineIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
            {t('dashboard.activity')}
          </Typography>
        </Stack>

        {/* Content Area - Animated */}
        {loading && !refreshing ? (
          <LoadingSkeleton />
        ) : error ? (
          <Typography color="error" variant="body2">{error}</Typography>
        ) : (
          <AnimatePresence mode="wait">
            <motion.div
              key={activity}
              initial={loading ? { opacity: 0, y: 5 } : false}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -5 }}
              transition={loading ? { duration: 0.3 } : { duration: 0 }}
            >
              
                  <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
                    {t('dashboard.status')}
                  </Typography>
                  <Box>
                  <Typography variant="h5" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', textTransform: 'capitalize' }}>
                    {activity}
                  </Typography>
                  
                  <Stack direction="row" alignItems="baseline" spacing={0.5} mt={1}>
                     <Typography variant="h6" fontWeight={700} sx={{ color: '#FF9500' }}>
                       {steps}
                     </Typography>
                     <Typography variant="caption" fontWeight={600} color={isDark ? '#AEAEB2' : '#8E8E93'}>
                       {t('dashboard.stepsToday')}
                     </Typography>
                  </Stack>
               </Box>
            </motion.div>
          </AnimatePresence>
        )}
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardActivityCard;
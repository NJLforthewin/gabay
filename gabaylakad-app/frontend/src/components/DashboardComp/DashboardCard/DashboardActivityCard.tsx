import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import { useLanguage } from '../../../context/LanguageContext';
import { useTheme } from '@mui/material/styles';
import { Paper, Stack, Typography, Box, Skeleton, alpha } from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline'; 
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchActivity = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/activity');
    if (!res.ok) {
      if (res.status === 404) return { data: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (err) {
    return { data: [] };
  }
};

const DashboardActivityCard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (!isBackground) setLoading(true); else setRefreshing(true);
      try {
        const res = await fetchActivity();
        if (mounted) {
          if (res && Object.keys(res).length > 0) setData(res);
          setError(null);
        }
      } catch (err) {
        if (mounted && !isBackground) setError(t('dashboard.unavailable'));
      } finally {
        if (mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, [t]);

  const act = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const rawActivity = act?.activity_type || act?.event_type || act?.last_activity || act?.activity;
  const activity = rawActivity ? rawActivity : null;
  const steps = act?.payload?.steps !== undefined && act?.payload?.steps !== null ? act.payload.steps : null;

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
          p: 2.5, borderRadius: '24px', height: '100%', minHeight: 180, display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
          bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
          border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
          boxShadow: isDark ? 'none' : '0 8px 24px rgba(0,0,0,0.04)',
          position: 'relative', overflow: 'hidden'
        }}
      >
        {refreshing && (
           <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 2, background: `linear-gradient(90deg, transparent, ${theme.palette.primary.main}, transparent)`, animation: 'loadingScan 1.5s infinite linear', '@keyframes loadingScan': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } } }} />
        )}

        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', background: `linear-gradient(135deg, #FF9500 0%, ${alpha('#FF9500', 0.7)} 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${alpha('#FF9500', 0.3)}` }}>
            <TimelineIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
            {t('dashboard.activity')}
          </Typography>
        </Stack>

        {loading && !refreshing ? (
          <LoadingSkeleton />
        ) : error ? (
          <Typography color="error" variant="body2">{error}</Typography>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column',  transition: 'all 0.2s ease-in-out' }}>
            
            <Box sx={{ minHeight: 20, mb: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block', lineHeight: 1 }}>
                {t('dashboard.status')}
              </Typography>
            </Box>

            <Typography variant="h6" fontWeight={800} sx={{ 
              color: activity === null ? (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)') : (isDark ? '#FFF' : '#1C1C1E'),
              textTransform: 'capitalize', lineHeight: 1.2, 
              overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2
            }}>
              {activity === null ? 'Syncing...' : activity}
            </Typography>

            <Box sx={{ minHeight: 20, mt: 0.75, overflow: 'hidden' }}>
              <Stack direction="row" alignItems="baseline" spacing={0.5}>
                <Typography variant="h6" fontWeight={700} sx={{ color: '#FF9500', lineHeight: 1 }}>
                  {steps !== null ? steps : '--'}
                </Typography>
                <Typography variant="caption" fontWeight={600} color={isDark ? '#AEAEB2' : '#8E8E93'} sx={{ lineHeight: 1 }}>
                  {t('dashboard.stepsToday')}
                </Typography>
              </Stack>
            </Box>
          </Box>
        )}
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardActivityCard;
import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import { useLanguage } from '../../../context/LanguageContext';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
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

const DashboardEmergencyCard: React.FC = () => {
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
      if (isBackground) setRefreshing(true); else setLoading(true);
      try {
        const res = await fetchEmergency();
        if (mounted && res) setData(res);
      } finally {
        if (mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const emer = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const rawStatus = emer ? (emer.alert_type || emer.status) : null;
  const trigger = emer ? emer.trigger_type : null;
  
  const status = rawStatus ? String(rawStatus) : null;
  const isAlert = status && status.toLowerCase() !== 'safe' && status.toLowerCase() !== 'ready' && status.toLowerCase() !== 'unknown';

  return (
    <DashboardCardBoundary>
      <Paper
        elevation={0}
        sx={{
          p: 2.5, borderRadius: '24px', 
          minHeight: 180, // Removed height: 100%
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'space-between',
          background: isAlert ? (isDark ? alpha(COLOR, 0.15) : '#FFEFEE') : (isDark ? '#1C1C1E' : '#FFFFFF'),
          border: isAlert ? `1px solid ${COLOR}` : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)'),
          position: 'relative', overflow: 'hidden'
        }}
      >
        {refreshing && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 2, background: `linear-gradient(90deg, transparent, ${theme.palette.primary.main}, transparent)`, animation: 'loadingScan 1.5s infinite linear', '@keyframes loadingScan': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } } }} />
        )}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}` }}>
            <WarningIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Typography variant="caption" fontWeight={700} sx={{ color: isAlert ? COLOR : (isDark ? '#8E8E93' : '#C7C7CC'), letterSpacing: 1 }}>
            {t('dashboard.emergency')}
          </Typography>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', transition: 'all 0.2s ease-in-out' }}>
            
            {/* Slot A: LABEL (Always Visible) */}
            <Box sx={{ minHeight: 20, mb: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block', lineHeight: 1 }}>
                {t('dashboard.status')}
              </Typography>
            </Box>

            {/* Slot B: VALUE (Skeleton inside) */}
            <Typography variant="h6" fontWeight={800} sx={{ 
              color: status === null ? (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)') : (isAlert ? COLOR : (isDark ? '#FFF' : '#1C1C1E')),
              textTransform: 'capitalize', lineHeight: 1.2, 
              overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2,
              minHeight: '29px'
            }}>
              {loading && !refreshing ? <Skeleton width="50%" /> : (status === null ? 'Syncing...' : status)}
            </Typography>

            {/* Slot C: FOOTER (Skeleton inside) */}
            <Box sx={{ minHeight: 20, mt: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" sx={{ 
                color: isDark ? '#8E8E93' : '#A9A9AE', fontWeight: 400, lineHeight: 1, overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center'
              }}>
                {loading && !refreshing ? <Skeleton width="70%" /> : (trigger !== null && trigger !== undefined ? `${t('dashboard.checked')}: ${trigger}` : (emer?.last_updated || emer?.timestamp ? `${t('dashboard.lastUpdated')}: ${emer.last_updated || emer.timestamp}` : 'Waiting for device...'))}
              </Typography>
            </Box>
        </Box>
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardEmergencyCard;
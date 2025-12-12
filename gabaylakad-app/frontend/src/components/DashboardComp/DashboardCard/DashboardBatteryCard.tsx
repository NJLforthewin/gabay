import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import { useLanguage } from '../../../context/LanguageContext';
import BatteryStdIcon from '@mui/icons-material/BatteryStd';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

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

const DashboardBatteryCard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true); else setLoading(true);
      try {
        const res = await fetchBattery();
        if (mounted && res) setData(res);
      } finally {
        if (mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  let batt: any = null;
  if (Array.isArray(data?.data) && data.data.length > 0) batt = data.data[0];
  else if (data && !Array.isArray(data) && data.data && Array.isArray(data.data)) batt = data.data[0];
  else if (data && !Array.isArray(data)) batt = data;
  
  const level = batt?.level ?? batt?.battery_level;
  const voltage = batt?.voltage;
  const lastOnline = batt?.last_online;
  const validLevel = !loading && level !== undefined && level !== null ? level : null;
  const validVoltage = !loading && voltage !== undefined && voltage !== null ? voltage : null;
  const hasNoData = !loading && validLevel === null && validVoltage === null;
  
  let COLOR = '#34C759';
  if (validLevel && validLevel < 20) COLOR = '#FF3B30';
  else if (validLevel && validLevel < 50) COLOR = '#FF9500';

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
          bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
          border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
          position: 'relative', overflow: 'hidden'
        }}
      >
        {refreshing && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 2, background: `linear-gradient(90deg, transparent, ${theme.palette.primary.main}, transparent)`, animation: 'loadingScan 1.5s infinite linear', '@keyframes loadingScan': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } } }} />
        )}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}` }}>
            <BatteryStdIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
            {t('dashboard.battery')}
          </Typography>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', transition: 'all 0.2s ease-in-out' }}>
            
            {/* Slot A: LABEL (Always Visible) */}
            <Box sx={{ minHeight: 20, mb: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block', lineHeight: 1 }}>
                {t('STATUS')}
              </Typography>
            </Box>

            {/* Slot B: VALUE - Show Voltage */}
            <Typography variant="h6" fontWeight={800} sx={{ 
              color: hasNoData ? (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)') : (isDark ? '#FFF' : '#1C1C1E'),
              lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2,
              minHeight: '29px'
            }}>
              {loading && !refreshing ? <Skeleton width="40%" /> : (validVoltage !== null ? `${validVoltage}mV` : 'Syncing...')}
            </Typography>

            {/* Slot C: FOOTER - Show Last Online Time */}
            <Box sx={{ minHeight: 20, mt: 0.75, overflow: 'hidden' }}>
              <Typography variant="body2" sx={{ 
                color: hasNoData ? (isDark ? 'rgba(255,255,255,0.4)' : 'rgba(0,0,0,0.4)') : (isDark ? '#AEAEB2' : '#8E8E93'),
                fontWeight: 500, lineHeight: 1, display: 'flex', alignItems: 'center'
              }}>
                {loading && !refreshing ? <Skeleton width="80%" /> : (lastOnline ? `Last online: ${new Date(lastOnline).toLocaleTimeString()}` : 'Waiting for device...')}
              </Typography>
            </Box>
        </Box>
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardBatteryCard;
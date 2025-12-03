import React, { useState, useEffect } from 'react';
import { Paper, Stack, Typography, List, ListItem, ListItemText, ListItemIcon, Box, Skeleton, useTheme, alpha } from '@mui/material';
import { useLanguage } from '../../../context/LanguageContext';
import SensorsIcon from '@mui/icons-material/Sensors';
import SettingsInputComponentIcon from '@mui/icons-material/SettingsInputComponent';
import PhonelinkRingIcon from '@mui/icons-material/PhonelinkRing';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchSensorData = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/sensor');
    if (!res.ok) {
      if (res.status === 404) return { data: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { data: [] };
  }
};

const DashboardSensorCard: React.FC = () => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if(!isBackground) setLoading(true); else setRefreshing(true);
      try {
        const res = await fetchSensorData();
        if(mounted) {
           const newLogs = Array.isArray(res?.data) ? res.data : [];
           setLogs(newLogs);
        }
      } finally {
        if(mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 60000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const relevantLogs = logs?.filter(l => ['obstacle', 'vibration', 'button_press'].includes(l.event_type)) || [];
  const isLoadingState = loading && !refreshing;

  // Render 20 skeletons to ensure it fills any screen size
  const renderSkeletons = () => (
    <>
      {Array.from({ length: 20 }).map((_, i) => (
        <ListItem key={i} sx={{ mb: 1, display: 'flex', alignItems: 'flex-start', width: '100%', px: 0 }}>
             <Skeleton variant="circular" width={40} height={40} sx={{ mr: 2, flexShrink: 0 }} />
             <Box sx={{ flex: 1, width: '100%' }}>
               <Skeleton variant="text" width="100%" height={20} sx={{ mb: 0.5 }} />
               <Skeleton variant="text" width="70%" height={16} />
             </Box>
        </ListItem>
      ))}
    </>
  );

  const renderLogItem = (log: any, idx: number) => {
    let icon = <SensorsIcon sx={{ color: '#007AFF' }} />;
    let borderColor = '#007AFF';
    let text = log.event_type;
    
    if(log.event_type === 'obstacle') { icon = <SettingsInputComponentIcon sx={{ color: '#FF9500' }} />; borderColor = '#FF9500'; text = `Obstacle: ${log.distance ?? '?'}cm`; } 
    else if (log.event_type === 'vibration') { icon = <PhonelinkRingIcon sx={{ color: '#AF52DE' }} />; borderColor = '#AF52DE'; text = t('dashboard.vibrationDetected'); }

    return (
      <ListItem key={idx} sx={{ bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#F2F2F7', borderRadius: '12px', mb: 1, borderLeft: `4px solid ${borderColor}` }}>
        <ListItemIcon sx={{ minWidth: 36 }}>{icon}</ListItemIcon>
        <ListItemText primary={<Typography variant="body2" fontWeight={600} color={isDark ? '#FFF' : '#000'}>{text}</Typography>} secondary={<Typography variant="caption" color="text.secondary">{log.timestamp}</Typography>} />
      </ListItem>
    );
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2, borderRadius: '24px', width: '100%', height: '100%', minHeight: 200,
        display: 'flex', flexDirection: 'column', bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        overflow: 'hidden'
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2, flexShrink: 0 }}>
        <Box sx={{ p: 0.5, borderRadius: '8px', bgcolor: alpha(theme.palette.secondary.main, 0.1) }}>
           <SensorsIcon color="secondary" sx={{ fontSize: '1.2rem' }} />
        </Box>
        <Typography variant="h6" fontWeight="600" color={isDark ? '#FFF' : 'text.secondary'}>{t('dashboard.sensorLog')}</Typography>
      </Stack>

      {/* 
          SINGLE ROBUST CONTAINER 
          - flex: 1 ensures it fills the remaining height.
          - overflowY: 'auto' handles scrolling natively for both loading and data states.
      */}
      <Box sx={{ 
        flex: 1, 
        minHeight: 0, 
        overflowY: 'auto',
        // Custom Scrollbar Styling for Webkit (Chrome/Safari)
        '&::-webkit-scrollbar': { width: '6px' },
        '&::-webkit-scrollbar-track': { background: 'transparent' },
        '&::-webkit-scrollbar-thumb': { 
            background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)', 
            borderRadius: '3px' 
        },
        '&::-webkit-scrollbar-thumb:hover': { 
            background: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)' 
        }
      }}>
         <List sx={{ p: 0 }}>
            {isLoadingState ? renderSkeletons() : (
               relevantLogs.length > 0 ? relevantLogs.map(renderLogItem) : (
                 <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 2 }}>{t('dashboard.noEventsRecorded')}</Typography>
               )
            )}
         </List>
      </Box>
    </Paper>
  );
};

export default DashboardSensorCard;
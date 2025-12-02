import React, { useState, useEffect } from 'react';
import { Paper, Stack, Typography, List, ListItem, ListItemText, ListItemIcon, Box, Skeleton, useTheme, alpha } from '@mui/material';
import { useLanguage } from '../../../context/LanguageContext';
import SensorsIcon from '@mui/icons-material/Sensors';
import SettingsInputComponentIcon from '@mui/icons-material/SettingsInputComponent';
import PhonelinkRingIcon from '@mui/icons-material/PhonelinkRing';
import { Scrollbar } from 'react-scrollbars-custom';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchSensorData = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/sensor');
    if (!res.ok) {
      if (res.status === 404) {
        return { data: [] }; // No device - return empty data
      }
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { data: [] }; // Return empty data on error
  }
};

const DashboardSensorCard: React.FC = () => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 600;

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if(!logs) setLoading(true);
      if(isBackground) setRefreshing(true);
      try {
        const res = await fetchSensorData();
        if(mounted) {
           const newLogs = Array.isArray(res?.data) ? res.data : [];
           setLogs(newLogs);
        }
      } finally {
        if(mounted) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    };
    fetchData();
    // Poll every 60 seconds instead of 5 seconds to reduce server load
    const interval = setInterval(() => fetchData(true), 60000);
    return () => { mounted = false; clearInterval(interval); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const renderLogItem = (log: any, idx: number) => {
    // Simplified logic for brevity, matching your structure
    let icon = <SensorsIcon sx={{ color: '#007AFF' }} />;
    let borderColor = '#007AFF';
    let text = log.event_type;
    
    if(log.event_type === 'obstacle') {
       icon = <SettingsInputComponentIcon sx={{ color: '#FF9500' }} />;
       borderColor = '#FF9500';
       text = `Obstacle: ${log.distance ?? '?'}cm`;
    } else if (log.event_type === 'vibration') {
       icon = <PhonelinkRingIcon sx={{ color: '#AF52DE' }} />;
       borderColor = '#AF52DE';
       text = t('dashboard.vibrationDetected');
    }

    return (
      <ListItem
        key={idx}
        sx={{
          bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#F2F2F7',
          borderRadius: '12px',
          mb: 1,
          borderLeft: `4px solid ${borderColor}`
        }}
      >
        <ListItemIcon sx={{ minWidth: 36 }}>{icon}</ListItemIcon>
        <ListItemText 
          primary={<Typography variant="body2" fontWeight={600} color={isDark ? '#FFF' : '#000'}>{text}</Typography>}
          secondary={<Typography variant="caption" color="text.secondary">{log.timestamp}</Typography>}
        />
      </ListItem>
    );
  };

  const SkeletonList = () => (
    <Box>
      {[1,2,3].map(i => (
        <Skeleton key={i} variant="rectangular" height={60} sx={{ mb: 1, borderRadius: '12px' }} />
      ))}
    </Box>
  );

  const relevantLogs = logs?.filter(l => ['obstacle', 'vibration', 'button_press'].includes(l.event_type)) || [];

  return (
    <Paper
      elevation={0}
      sx={{
        p: 2,
        borderRadius: '24px',
        width: '100%',
        height: '100%',
        minHeight: 200,
        display: 'flex',
        flexDirection: 'column',
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        overflow: 'hidden'
      }}
    >
      <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
        <Box sx={{ p: 0.5, borderRadius: '8px', bgcolor: alpha(theme.palette.secondary.main, 0.1) }}>
           <SensorsIcon color="secondary" sx={{ fontSize: '1.2rem' }} />
        </Box>
        <Typography variant="h6" fontWeight="600" color={isDark ? '#FFF' : 'text.secondary'}>
          {t('dashboard.sensorLog')}
        </Typography>
      </Stack>

      <Box sx={{ flex: 1, minHeight: 0, position: 'relative', transition: 'all 0.2s ease-in-out' }}>
        {loading && !logs && !refreshing ? (
          <SkeletonList />
        ) : relevantLogs.length > 0 ? (
            isMobile ? (
               <Box sx={{ overflowY: 'auto', maxHeight: 300 }}>
                  <List sx={{ p: 0 }}>{relevantLogs.map(renderLogItem)}</List>
               </Box>
            ) : (
               <Scrollbar style={{ width: '100%', height: '100%' }}>
                  <List sx={{ p: 0 }}>{relevantLogs.map(renderLogItem)}</List>
               </Scrollbar>
            )
         ) : (
            <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 2 }}>
               {t('dashboard.noEventsRecorded')}
            </Typography>
         )}
      </Box>
    </Paper>
  );
};

export default DashboardSensorCard;
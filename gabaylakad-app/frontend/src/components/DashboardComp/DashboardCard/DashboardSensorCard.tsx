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
  const [windowSize, setWindowSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1000,
    height: typeof window !== 'undefined' ? window.innerHeight : 951
  }));
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = windowSize.width <= 600;
  const isTablet = windowSize.width > 600 && windowSize.width < 1000;

  useEffect(() => {
    const handleResize = () => {
      setWindowSize({
        width: window.innerWidth,
        height: window.innerHeight
      });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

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

  // Skeleton List - Responsive to container height
  const SkeletonList = () => {
    // Show 8 skeleton items that will fill the space nicely
    const itemCount = isMobile ? 5 : isTablet ? 8 : 8;
    
    const skeletonList = (
      <List sx={{ p: 0 }}>
        {Array.from({ length: itemCount }).map((_, i) => (
          <ListItem 
            key={i} 
            sx={{ 
              mb: 1,
              display: 'flex',
              alignItems: 'flex-start',
              width: '100%'
            }}
          >
             <Skeleton variant="circular" width={40} height={40} sx={{ mr: 2, flexShrink: 0 }} />
             <Box sx={{ flex: 1, width: '100%' }}>
               <Skeleton variant="text" width="100%" height={20} sx={{ mb: 0.5 }} />
               <Skeleton variant="text" width="70%" height={16} />
             </Box>
          </ListItem>
        ))}
      </List>
    );

    // MUST match the content wrapper structure exactly
    if (isMobile || isTablet) {
      const maxHeightValue = isMobile ? 250 : Math.max(200, windowSize.height - 450);
      return (
        <Box sx={{ 
          overflowY: 'auto',
          maxHeight: `${maxHeightValue}px`,
          flex: isTablet ? 1 : '0 1 auto',
          '&::-webkit-scrollbar': {
            width: '6px'
          },
          '&::-webkit-scrollbar-track': {
            background: 'transparent'
          },
          '&::-webkit-scrollbar-thumb': {
            background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
            borderRadius: '3px',
            '&:hover': {
              background: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)'
            }
          }
        }}>
          {skeletonList}
        </Box>
      );
    }

    // Desktop: wrap in Scrollbar just like content does
    return (
      <Scrollbar style={{ width: '100%', height: '100%', flex: '1' }}>
        {skeletonList}
      </Scrollbar>
    );
  };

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

      <Box sx={{ flex: 1, minHeight: 0, position: 'relative', transition: 'all 0.2s ease-in-out', display: 'flex', flexDirection: 'column' }}>
        {loading && !logs && !refreshing ? (
          <SkeletonList />
        ) : relevantLogs.length > 0 ? (
            isMobile || isTablet ? (
               <Box sx={{ 
                 overflowY: 'auto',
                 maxHeight: isMobile ? '250px' : `${Math.max(200, windowSize.height - 450)}px`,
                 flex: isTablet ? 1 : '0 1 auto',
                 '&::-webkit-scrollbar': {
                   width: '6px'
                 },
                 '&::-webkit-scrollbar-track': {
                   background: 'transparent'
                 },
                 '&::-webkit-scrollbar-thumb': {
                   background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)',
                   borderRadius: '3px',
                   '&:hover': {
                     background: isDark ? 'rgba(255,255,255,0.3)' : 'rgba(0,0,0,0.2)'
                   }
                 }
               }}>
                  <List sx={{ p: 0 }}>{relevantLogs.slice(0, isMobile ? 5 : 8).map(renderLogItem)}</List>
               </Box>
            ) : (
               <Box sx={{ flex: 1, minHeight: 0, width: '100%' }}>
                  <Scrollbar style={{ width: '100%', height: '100%' }}>
                     <List sx={{ p: 0 }}>{relevantLogs.map(renderLogItem)}</List>
                  </Scrollbar>
               </Box>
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
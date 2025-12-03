import React, { useState, useEffect, useRef } from 'react';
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
  
  // DYNAMIC CALCULATION STATE
  const [skeletonCount, setSkeletonCount] = useState(0); 
  const containerRef = useRef<HTMLDivElement>(null);

  // Layout Detection
  const [windowSize, setWindowSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1000,
    height: typeof window !== 'undefined' ? window.innerHeight : 951
  }));
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = windowSize.width <= 600;
  const isTablet = windowSize.width > 600 && windowSize.width < 1000;

  useEffect(() => {
    const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // --- THE FIX: DYNAMICALLY CALCULATE SKELETON COUNT ---
  useEffect(() => {
    const calculateSkeletons = () => {
      if (containerRef.current) {
        const height = containerRef.current.clientHeight;
        const ITEM_HEIGHT_PX = 72; // Approximate height of one list item (including margins)
        // Dynamically math out exactly how many fit
        const count = Math.ceil(height / ITEM_HEIGHT_PX) + 1; 
        setSkeletonCount(count);
      }
    };

    // Calculate immediately
    calculateSkeletons();

    // Recalculate on any size change (Zoom, Resize, etc.)
    const observer = new ResizeObserver(() => {
      calculateSkeletons();
    });

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => observer.disconnect();
  }, []);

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

  const renderSkeletons = () => (
    <>
      {Array.from({ length: skeletonCount }).map((_, i) => (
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

  const shouldUseNativeScroll = isMobile || isTablet;
  const mobileHeight = isMobile ? '250px' : `${Math.max(200, windowSize.height - 450)}px`;
  const isLoadingState = loading && !refreshing;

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

      {/* Main Content Area - Attach REF here to measure actual pixels */}
      <Box ref={containerRef} sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
        
        {isLoadingState ? (
             // LOADING STATE: No scrollbars, just fill the space with calculated skeletons
             <Box sx={{ flex: 1, width: '100%', height: '100%', overflow: 'hidden' }}>
                 <List sx={{ p: 0 }}>
                    {renderSkeletons()}
                 </List>
             </Box>
        ) : shouldUseNativeScroll ? (
           // DATA STATE (Mobile/Tablet)
           <Box sx={{ 
             overflowY: 'auto', maxHeight: mobileHeight, flex: isTablet ? 1 : '0 1 auto', height: '100%',
             '&::-webkit-scrollbar': { width: '6px' },
             '&::-webkit-scrollbar-track': { background: 'transparent' },
             '&::-webkit-scrollbar-thumb': { background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)', borderRadius: '3px' }
           }}>
              <List sx={{ p: 0 }}>
                   {relevantLogs.length > 0 ? relevantLogs.slice(0, isMobile ? 5 : 8).map(renderLogItem) : (
                     <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 2 }}>{t('dashboard.noEventsRecorded')}</Typography>
                   )}
              </List>
           </Box>
        ) : (
           // DATA STATE (Desktop)
           <Box sx={{ width: '100%', height: '100%' }}>
              <Scrollbar style={{ width: '100%', height: '100%' }}>
                 <List sx={{ p: 0 }}>
                    {relevantLogs.length > 0 ? relevantLogs.map(renderLogItem) : (
                         <Typography variant="body2" color="text.secondary" align="center" sx={{ mt: 2 }}>{t('dashboard.noEventsRecorded')}</Typography>
                    )}
                 </List>
              </Scrollbar>
           </Box>
        )}
      </Box>
    </Paper>
  );
};

export default DashboardSensorCard;
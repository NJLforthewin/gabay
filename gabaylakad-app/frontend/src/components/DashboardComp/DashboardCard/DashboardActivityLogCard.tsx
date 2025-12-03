import React, { useState, useEffect } from 'react';
import {
  Paper, Stack, Typography, IconButton, List, ListItem, 
  ListItemText, Dialog, DialogTitle, DialogContent, Box, 
  ListItemIcon, Skeleton, useTheme, alpha
} from '@mui/material';
import { Maximize2, X } from 'lucide-react'; 
import { Scrollbar } from 'react-scrollbars-custom';
import { useLanguage } from '../../../context/LanguageContext';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutline';
import ErrorIcon from '@mui/icons-material/Error';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchActivityLog = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/activitylog');
    if (!res.ok) {
      if (res.status === 404) {
        return { logs: [] }; // No device - return empty logs
      }
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    console.error("Log fetch failed", error);
    return { logs: [] }; // Return empty logs on error
  }
};

const DashboardActivityLogCard: React.FC = () => {
  const { t } = useLanguage();
  const [logs, setLogs] = useState<any[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [windowSize, setWindowSize] = useState(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1000,
    height: typeof window !== 'undefined' ? window.innerHeight : 951
  }));
  const theme = useTheme();
  const isMobile = windowSize.width <= 600;
  const isTablet = windowSize.width > 600 && windowSize.width < 1000;
  const isDark = theme.palette.mode === 'dark';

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
      if(!logs) setLoading(true); // Only show full skeleton on first load
      if(isBackground) setRefreshing(true);
      try {
        const res = await fetchActivityLog();
        if (mounted) {
          const newLogs = Array.isArray(res?.logs) ? res.logs : Array.isArray(res?.data) ? res.data : [];
          setLogs(newLogs);
        }
      } catch (error) {
        console.error("Log fetch failed", error);
      } finally {
        if (mounted) {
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

  // Skeleton List - Responsive to container height
  const LogSkeleton = () => {
    // Show 8 skeleton items that will fill the space nicely
    const itemCount = isMobile ? 5 : isTablet ? 8 : 8;
    
    const skeletonList = (
      <List sx={{ p: 0 }}>
        {Array.from({ length: itemCount }).map((_, i) => (
          <ListItem 
            key={i} 
            sx={{ 
              mb: 1.5, 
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

  const renderLogItem = (log: any, idx: number) => {
    const action = log.activity_type ?? log.event_type ?? log.action ?? 'Unknown';
    const date = log.timestamp ?? '';
    let icon = <AccessTimeIcon sx={{ color: '#007AFF' }} />;
    let bgColor = alpha('#007AFF', 0.1);

    if (/walk|run/i.test(action)) {
      icon = <DirectionsWalkIcon sx={{ color: '#34C759' }} />;
      bgColor = alpha('#34C759', 0.1);
    } else if (/idle|rest/i.test(action)) {
      icon = <PauseCircleOutlineIcon sx={{ color: '#FF9500' }} />;
      bgColor = alpha('#FF9500', 0.1);
    } else if (/error/i.test(action)) {
      icon = <ErrorIcon sx={{ color: '#FF3B30' }} />;
      bgColor = alpha('#FF3B30', 0.1);
    }

    return (
      <ListItem 
        key={idx} 
        sx={{ 
          bgcolor: isDark ? alpha(bgColor, 0.05) : '#F2F2F7', 
          borderRadius: '12px', 
          mb: 1.5,
          border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)'}` 
        }}
      >
        <ListItemIcon sx={{ minWidth: 44 }}>
          <Box sx={{ p: 1, borderRadius: '8px', bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF', display: 'flex' }}>
             {icon}
          </Box>
        </ListItemIcon>
        <ListItemText
          primary={<Typography variant="body2" fontWeight="600">{action}</Typography>}
          secondary={<Typography variant="caption" color="text.secondary">{date}</Typography>}
        />
      </ListItem>
    );
  };

  const CardContent = () => {
    // Compute dynamic max height based on viewport size
    const getMaxHeight = () => {
      if (isMobile) return 250; // Mobile: compact
      if (isTablet) return Math.max(200, windowSize.height - 450); // Tablet: responsive to height
      return '100%'; // Desktop: full flex height
    };

    const maxHeightValue = getMaxHeight();
    const itemsToShow = isMobile ? 5 : isTablet ? 8 : 0; // 0 means show all

    return (
      <>
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
           <Typography variant="h6" fontWeight="700" sx={{ fontSize: '1rem', color: isDark ? '#FFF' : '#1C1C1E' }}>
             {t('dashboard.recentActivity')}
           </Typography>
           {!isMobile && (
              <IconButton size="small" onClick={() => setModalOpen(true)}>
                 <Maximize2 size={18} color={isDark ? '#FFF' : '#000'} />
              </IconButton>
           )}
        </Stack>
        
        <Box sx={{ 
          flex: 1, 
          minHeight: 0, 
          position: 'relative', 
          transition: 'all 0.2s ease-in-out',
          display: 'flex',
          flexDirection: 'column'
        }}>
          {loading && !logs && !refreshing ? (
            <LogSkeleton />
          ) : logs && logs.length > 0 ? (
             isMobile || isTablet ? (
               <Box sx={{ 
                 overflowY: 'auto',
                 maxHeight: typeof maxHeightValue === 'number' ? `${maxHeightValue}px` : maxHeightValue,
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
                  <List sx={{ p: 0 }}>
                    {(itemsToShow > 0 ? logs.slice(0, itemsToShow) : logs).map(renderLogItem)}
                  </List>
               </Box>
             ) : (
               <Box sx={{ flex: 1, minHeight: 0, width: '100%' }}>
                  <Scrollbar style={{ width: '100%', height: '100%' }}>
                     <List sx={{ p: 0 }}>{logs.map(renderLogItem)}</List>
                  </Scrollbar>
               </Box>
             )
          ) : (
             <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 4 }}>
               {t('dashboard.noLogsAvailable')}
             </Typography>
          )}
        </Box>
      </>
    );
  };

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
      <CardContent />
      
      {/* Desktop Modal */}
      <Dialog open={modalOpen} onClose={() => setModalOpen(false)} fullWidth maxWidth="sm">
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {t('dashboard.recentActivity')}
          <IconButton onClick={() => setModalOpen(false)}><X size={20} /></IconButton>
        </DialogTitle>
        <DialogContent dividers>
           <List>{logs?.map(renderLogItem)}</List>
        </DialogContent>
      </Dialog>
    </Paper>
  );
};

export default DashboardActivityLogCard;
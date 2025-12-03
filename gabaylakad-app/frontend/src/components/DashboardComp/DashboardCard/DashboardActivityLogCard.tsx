import React, { useState, useEffect } from 'react';
import { Paper, Stack, Typography, IconButton, List, ListItem, ListItemText, Dialog, DialogTitle, DialogContent, Box, ListItemIcon, Skeleton, useTheme, alpha } from '@mui/material';
import { Maximize2, X } from 'lucide-react'; 
import { Scrollbar } from 'react-scrollbars-custom';
import { useLanguage } from '../../../context/LanguageContext';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import PauseCircleOutlineIcon from '@mui/icons-material/PauseCircleOutline';
import ErrorIcon from '@mui/icons-material/Error';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

// --- STYLES ---
const scrollbarStyles = {
  scrollbarWidth: 'thin',
  '&::-webkit-scrollbar': { width: '8px' },
  '&::-webkit-scrollbar-track': { background: 'transparent' },
  '&::-webkit-scrollbar-thumb': { background: 'rgba(0,0,0,0.2)', borderRadius: '4px' },
  '&::-webkit-scrollbar-thumb:hover': { background: 'rgba(0,0,0,0.3)' },
};

const scrollbarStylesDark = {
  scrollbarWidth: 'thin',
  '&::-webkit-scrollbar': { width: '8px' },
  '&::-webkit-scrollbar-track': { background: 'transparent' },
  '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.2)', borderRadius: '4px' },
  '&::-webkit-scrollbar-thumb:hover': { background: 'rgba(255,255,255,0.3)' },
};

const fetchActivityLog = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/activitylog');
    if (!res.ok) {
      if (res.status === 404) return { logs: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { logs: [] };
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
    const handleResize = () => setWindowSize({ width: window.innerWidth, height: window.innerHeight });
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if(!isBackground) setLoading(true); else setRefreshing(true);
      try {
        const res = await fetchActivityLog();
        if (mounted) {
          const newLogs = Array.isArray(res?.logs) ? res.logs : Array.isArray(res?.data) ? res.data : [];
          setLogs(newLogs);
        }
      } catch (error) {
        console.error("Log fetch failed", error);
      } finally {
        if (mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 60000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const isLoadingState = loading && !refreshing;
  const shouldUseNativeScroll = isMobile || isTablet;
  const mobileHeight = isMobile ? '250px' : `${Math.max(200, windowSize.height - 450)}px`;
  const itemsToShow = isMobile ? 5 : isTablet ? 8 : 0;

  const renderLogItem = (log: any, idx: number) => {
    const action = log.activity_type ?? log.event_type ?? log.action ?? 'Unknown';
    const date = log.timestamp ?? '';
    let icon = <AccessTimeIcon sx={{ color: '#007AFF' }} />;
    let bgColor = alpha('#007AFF', 0.1);
    if (/walk|run/i.test(action)) { icon = <DirectionsWalkIcon sx={{ color: '#34C759' }} />; bgColor = alpha('#34C759', 0.1); } 
    else if (/idle|rest/i.test(action)) { icon = <PauseCircleOutlineIcon sx={{ color: '#FF9500' }} />; bgColor = alpha('#FF9500', 0.1); } 
    else if (/error/i.test(action)) { icon = <ErrorIcon sx={{ color: '#FF3B30' }} />; bgColor = alpha('#FF3B30', 0.1); }

    return (
      <ListItem key={idx} sx={{ bgcolor: isDark ? alpha(bgColor, 0.05) : '#F2F2F7', borderRadius: '12px', mb: 1.5, border: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.02)'}` }}>
        <ListItemIcon sx={{ minWidth: 44 }}>
          <Box sx={{ p: 1, borderRadius: '8px', bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#FFFFFF', display: 'flex' }}>{icon}</Box>
        </ListItemIcon>
        <ListItemText primary={<Typography variant="body2" fontWeight="600">{action}</Typography>} secondary={<Typography variant="caption" color="text.secondary">{date}</Typography>} />
      </ListItem>
    );
  };

  // --- CONTENT RENDERER ---
  let content;
  if (isLoadingState) {
      // FORCE 25 SKELETONS
      content = (
        <List sx={{ p: 0 }}>
          {Array.from({ length: 25 }).map((_, i) => (
              <ListItem key={i} sx={{ mb: 1.5, display: 'flex', alignItems: 'flex-start', width: '100%', px: 0 }}>
                <Skeleton variant="circular" width={40} height={40} sx={{ mr: 2, flexShrink: 0 }} />
                <Box sx={{ flex: 1, width: '100%' }}>
                  <Skeleton variant="text" width="100%" height={20} sx={{ mb: 0.5 }} />
                  <Skeleton variant="text" width="70%" height={16} />
                </Box>
              </ListItem>
          ))}
        </List>
      );
  } else if (logs && logs.length > 0) {
      const itemsToRender = (shouldUseNativeScroll && itemsToShow > 0) ? logs.slice(0, itemsToShow) : logs;
      content = <List sx={{ p: 0 }}>{itemsToRender.map(renderLogItem)}</List>;
  } else {
      content = <Typography variant="caption" color="text.secondary" sx={{ display: 'block', textAlign: 'center', mt: 4 }}>{t('dashboard.noLogsAvailable')}</Typography>;
  }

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
        <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2, flexShrink: 0 }}>
           <Typography variant="h6" fontWeight="700" sx={{ fontSize: '1rem', color: isDark ? '#FFF' : '#1C1C1E' }}>{t('dashboard.recentActivity')}</Typography>
           {!isMobile && (
              <IconButton size="small" onClick={() => setModalOpen(true)}>
                 <Maximize2 size={18} color={isDark ? '#FFF' : '#000'} />
              </IconButton>
           )}
        </Stack>
        
        {/* Main Content Wrapper */}
        <Box sx={{ flex: 1, minHeight: 0, position: 'relative', display: 'flex', flexDirection: 'column' }}>
          
          {shouldUseNativeScroll ? (
             <Box sx={{ 
               overflowY: isLoadingState ? 'hidden' : 'auto', 
               maxHeight: mobileHeight, flex: 1, height: '100%',
               '&::-webkit-scrollbar': { width: '6px' },
               '&::-webkit-scrollbar-track': { background: 'transparent' },
               '&::-webkit-scrollbar-thumb': { background: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)', borderRadius: '3px' }
             }}>
                {content}
             </Box>
          ) : (
             <Box sx={{ width: '100%', height: '100%', overflow: isLoadingState ? 'hidden' : 'hidden' }}>
                {isLoadingState ? (
                    <Box sx={{ width: '100%', height: '100%', overflow: 'hidden' }}>{content}</Box>
                ) : (
                    <Scrollbar style={{ width: '100%', height: '100%' }}>
                       {content}
                    </Scrollbar>
                )}
             </Box>
          )}
        </Box>
      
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
import React, { useRef, useEffect } from 'react';
import { useHeaderTour } from '../../HeaderComp/HeaderTourContext';
import { useLanguage } from '../../../context/LanguageContext';
import { Paper, Avatar, Stack, Typography, Box, Skeleton, useTheme, alpha } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import SensorsIcon from '@mui/icons-material/Sensors';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import { motion, AnimatePresence } from 'framer-motion';

interface DashboardHeaderCardProps {
  initials: string;
  blindFullName: string;
  impairmentLevel: string;
  serial: string;
  isOnline: boolean;
  lastSync: string;
  loading?: boolean; // Added loading prop
  onStartTour?: () => void;
}

const DashboardHeaderCard: React.FC<DashboardHeaderCardProps> = ({
  initials,
  blindFullName,
  impairmentLevel,
  serial,
  isOnline,
  lastSync,
  loading = false,
  onStartTour
}) => {
  const { t } = useLanguage();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const headerRef = useRef<HTMLDivElement>(null);
  
  // Tour Logic
  const { registerTourCallback } = useHeaderTour();
  useEffect(() => {
    registerTourCallback(() => {
      if (onStartTour) onStartTour();
    });
    return () => registerTourCallback(() => {});
  }, [registerTourCallback, onStartTour]);

  // --- STYLES ---
  const AVATAR_GRADIENT = isDark 
    ? 'linear-gradient(135deg, #0A84FF 0%, #0055D4 100%)' 
    : 'linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%)';

  const ONLINE_COLOR = '#34C759';
  const OFFLINE_COLOR = '#FF3B30';
  const STATUS_BG = isOnline 
    ? (isDark ? alpha(ONLINE_COLOR, 0.2) : alpha(ONLINE_COLOR, 0.1))
    : (isDark ? alpha(OFFLINE_COLOR, 0.2) : alpha(OFFLINE_COLOR, 0.1));
  const STATUS_TEXT = isOnline ? ONLINE_COLOR : OFFLINE_COLOR;

  // --- COMPONENTS ---

  const SkeletonLoader = () => (
    <Stack 
      direction={{ xs: 'column', md: 'row' }} 
      alignItems="center" 
      spacing={3} 
      sx={{ width: '100%' }}
    >
      <Skeleton variant="circular" width={100} height={100} />
      <Stack spacing={1} sx={{ flexGrow: 1, alignItems: { xs: 'center', md: 'flex-start' }, width: '100%' }}>
         <Skeleton variant="text" width={200} height={40} />
         <Stack direction="row" spacing={1}>
            <Skeleton variant="rounded" width={100} height={24} />
            <Skeleton variant="rounded" width={120} height={24} />
         </Stack>
      </Stack>
      <Stack alignItems={{ xs: 'center', md: 'flex-end' }} spacing={1}>
         <Skeleton variant="rounded" width={90} height={32} />
         <Skeleton variant="text" width={120} height={20} />
      </Stack>
    </Stack>
  );

  return (
    <Paper
      ref={headerRef}
      elevation={0}
      sx={{
        p: { xs: 3, md: 4 },
        borderRadius: '28px', // iOS rounded corners
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: 'center',
        gap: 3,
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        color: 'text.primary',
        // iOS Diffused Shadow or subtle border in dark mode
        boxShadow: isDark ? 'none' : '0 12px 40px rgba(0, 0, 0, 0.04)',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        mb: 3,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <AnimatePresence mode="wait">
        {loading ? (
          <motion.div
            key="skeleton"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{ width: '100%' }}
          >
            <SkeletonLoader />
          </motion.div>
        ) : (
          <motion.div
            key="content"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
            style={{ display: 'flex', flexDirection: 'inherit', alignItems: 'center', gap: '24px', width: '100%' }}
          >
            {/* 1. AVATAR */}
            <Avatar
              sx={{
                width: { xs: 80, md: 100 },
                height: { xs: 80, md: 100 },
                fontSize: { xs: '2rem', md: '2.5rem' },
                background: AVATAR_GRADIENT,
                color: '#FFF',
                fontWeight: 600,
                boxShadow: `0 8px 24px ${isDark ? 'rgba(10, 132, 255, 0.3)' : 'rgba(0, 122, 255, 0.25)'}`,
              }}
            >
              {initials}
            </Avatar>

            {/* 2. USER INFO */}
            <Stack spacing={1} sx={{ flexGrow: 1, alignItems: { xs: 'center', sm: 'flex-start' } }}>
              <Typography 
                variant="h4" 
                fontWeight={800} 
                noWrap 
                sx={{ 
                  textAlign: { xs: 'center', sm: 'left' },
                  letterSpacing: '-0.02em',
                  color: isDark ? '#FFF' : '#1C1C1E'
                }}
              >
                {blindFullName}
              </Typography>

              <Stack 
                direction="row" 
                spacing={1} 
                alignItems="center" 
                flexWrap="wrap"
                justifyContent={{ xs: 'center', sm: 'flex-start' }}
              >
                {/* Impairment Badge */}
                <Box sx={{ 
                  display: 'flex', alignItems: 'center', gap: 0.5,
                  px: 1.5, py: 0.5, borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#F2F2F7',
                  color: isDark ? '#AEAEB2' : '#636366',
                  border: '1px solid transparent'
                }}>
                  <VisibilityIcon sx={{ fontSize: 14 }} />
                  <Typography variant="caption" fontWeight={600}>{impairmentLevel}</Typography>
                </Box>

                {/* Device Serial Badge */}
                <Box sx={{ 
                  display: 'flex', alignItems: 'center', gap: 0.5,
                  px: 1.5, py: 0.5, borderRadius: '12px',
                  bgcolor: isDark ? 'rgba(10, 132, 255, 0.15)' : '#F0F6FF',
                  color: '#007AFF'
                }}>
                  <SensorsIcon sx={{ fontSize: 14 }} />
                  <Typography variant="caption" fontWeight={600}>#{serial}</Typography>
                </Box>
              </Stack>
            </Stack>

            {/* 3. STATUS INDICATOR */}
            <Stack 
              alignItems={{ xs: 'center', sm: 'flex-end' }} 
              spacing={0.5} 
              sx={{ ml: { sm: 3 }, minWidth: '130px' }}
            >
              <Box sx={{ 
                display: 'flex', alignItems: 'center', gap: 1,
                px: 2, py: 0.8, borderRadius: '20px',
                bgcolor: STATUS_BG,
                color: STATUS_TEXT,
                backdropFilter: 'blur(8px)',
                mb: 0.5
              }}>
                <FiberManualRecordIcon sx={{ fontSize: 12 }} />
                <Typography variant="body2" fontWeight={700}>
                  {isOnline ? t('dashboard.online') : t('dashboard.offline')}
                </Typography>
              </Box>
              
              <Typography variant="caption" sx={{ color: isDark ? '#8E8E93' : '#86868B', fontWeight: 500 }}>
                {t('dashboard.lastSync')}: {lastSync}
              </Typography>
            </Stack>
          </motion.div>
        )}
      </AnimatePresence>
    </Paper>
  );
};

export default DashboardHeaderCard;
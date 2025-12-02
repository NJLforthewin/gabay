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
    <Box
      sx={{ 
        display: 'flex', 
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: { xs: 1.5, sm: 2, md: 3 },
        width: '100%' 
      }}
    >
      {/* Avatar Skeleton */}
      <Skeleton 
        variant="circular" 
        sx={{ 
          width: { xs: 70, sm: 80, md: 90 },
          height: { xs: 70, sm: 80, md: 90 },
          flexShrink: 0 
        }}
      />
      
      {/* User Info Skeleton */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Stack spacing={0.5}>
          <Skeleton variant="text" width="80%" height={28} />
          <Box sx={{ display: 'flex', gap: 0.8, flexWrap: 'wrap' }}>
            <Skeleton variant="rounded" width={100} height={28} />
            <Skeleton variant="rounded" width={120} height={28} />
          </Box>
        </Stack>
      </Box>

      {/* Status Skeleton */}
      <Box sx={{ flexShrink: 0, minWidth: '120px' }}>
        <Stack spacing={0.3} alignItems="flex-end">
          <Skeleton variant="rounded" width={110} height={32} />
          <Skeleton variant="text" width={100} height={16} />
        </Stack>
      </Box>
    </Box>
  );

  return (
    <Paper
      ref={headerRef}
      elevation={0}
      sx={{
        p: { xs: 1.5, sm: 2, md: 3 },
        borderRadius: '20px',
        display: 'flex',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: { xs: 1.5, sm: 2, md: 3 },
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        color: 'text.primary',
        boxShadow: isDark ? 'none' : '0 12px 40px rgba(0, 0, 0, 0.04)',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        mb: 2,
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
            style={{ display: 'flex', flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: '16px', width: '100%' }}
          >
            {/* 1. AVATAR */}
            <Avatar
              sx={{
                width: { xs: 70, sm: 80, md: 90 },
                height: { xs: 70, sm: 80, md: 90 },
                fontSize: { xs: '1.8rem', sm: '2rem', md: '2.2rem' },
                background: AVATAR_GRADIENT,
                color: '#FFF',
                fontWeight: 600,
                flexShrink: 0,
                boxShadow: `0 8px 24px ${isDark ? 'rgba(10, 132, 255, 0.3)' : 'rgba(0, 122, 255, 0.25)'}`,
              }}
            >
              {initials}
            </Avatar>

            {/* 2. USER INFO */}
            <Stack spacing={0.5} sx={{ flex: 1, alignItems: 'flex-start', minWidth: 0 }}>
              <Typography 
                variant="h6" 
                fontWeight={800} 
                noWrap 
                sx={{ 
                  letterSpacing: '-0.02em',
                  color: isDark ? '#FFF' : '#1C1C1E',
                  fontSize: { xs: '1rem', sm: '1.1rem', md: '1.25rem' }
                }}
              >
                {blindFullName}
              </Typography>

              <Stack 
                direction="row" 
                spacing={0.8} 
                alignItems="center" 
                sx={{ width: '100%', flexWrap: 'wrap', gap: '0.5rem' }}
              >
                {/* Impairment Badge */}
                <Box sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 0.4,
                  px: 1, 
                  py: 0.4, 
                  borderRadius: '10px',
                  bgcolor: isDark ? 'rgba(255,255,255,0.08)' : '#F2F2F7',
                  color: isDark ? '#AEAEB2' : '#636366',
                  border: '1px solid transparent',
                  whiteSpace: 'nowrap',
                  fontSize: '0.7rem'
                }}>
                  <VisibilityIcon sx={{ fontSize: 12 }} />
                  <Typography variant="caption" fontWeight={600} sx={{ fontSize: '0.7rem' }}>{impairmentLevel}</Typography>
                </Box>

                {/* Device Serial Badge */}
                <Box sx={{ 
                  display: 'flex', 
                  alignItems: 'center', 
                  gap: 0.4,
                  px: 1, 
                  py: 0.4, 
                  borderRadius: '10px',
                  bgcolor: isDark ? 'rgba(10, 132, 255, 0.12)' : '#F0F6FF',
                  color: isDark ? '#0A84FF' : '#007AFF',
                  border: isDark ? '1px solid rgba(10, 132, 255, 0.2)' : '1px solid rgba(0, 122, 255, 0.1)',
                  whiteSpace: 'nowrap',
                  fontSize: '0.7rem'
                }}>
                  <SensorsIcon sx={{ fontSize: 12 }} />
                  <Typography variant="caption" fontWeight={600} sx={{ fontSize: '0.7rem' }}>#{serial}</Typography>
                </Box>
              </Stack>
            </Stack>

            {/* 3. STATUS INDICATOR */}
            <Stack 
              alignItems="flex-end" 
              spacing={0.3} 
              sx={{ flexShrink: 0, minWidth: '120px' }}
            >
              <Box sx={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: 0.6,
                px: 1.5, 
                py: 0.6, 
                borderRadius: '18px',
                bgcolor: STATUS_BG,
                color: STATUS_TEXT,
                backdropFilter: 'blur(8px)',
              }}>
                <FiberManualRecordIcon sx={{ fontSize: 9 }} />
                <Typography variant="caption" fontWeight={700} sx={{ fontSize: '0.65rem' }}>
                  {isOnline ? t('dashboard.online') : t('dashboard.offline')}
                </Typography>
              </Box>
              
              <Typography 
                variant="caption" 
                sx={{ 
                  color: isDark ? '#8E8E93' : '#86868B', 
                  fontWeight: 500,
                  fontSize: '0.65rem',
                  textAlign: 'right'
                }}
              >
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
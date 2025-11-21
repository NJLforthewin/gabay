import React from 'react';
import { Paper, Avatar, Chip, Stack, Typography, Box, useTheme } from '@mui/material';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import SensorsIcon from '@mui/icons-material/Sensors';

interface MobileHeaderCardProps {
  initials: string;
  isOnline: boolean;
  serial: string;
}

const MobileHeaderCard: React.FC<MobileHeaderCardProps> = ({ initials, isOnline, serial }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Paper
      elevation={0}
      sx={{
        p: 3,
        borderRadius: '20px',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 2,
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        color: 'text.primary',
        boxShadow: isDark ? 'none' : '0 4px 20px rgba(0, 0, 0, 0.03)',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        mb: 2
      }}
    >
      <Avatar
        sx={{
          width: 88,
          height: 88,
          fontSize: '2.5rem',
          bgcolor: isDark ? '#0A84FF' : '#007AFF', // System Blue
          color: 'white',
          fontWeight: 600,
          boxShadow: '0 8px 16px rgba(0,122,255,0.2)',
        }}
      >
        {initials}
      </Avatar>

      <Stack spacing={0.5} alignItems="center">
        <Typography variant="h6" fontWeight={700} sx={{ color: isDark ? '#FFF' : '#1C1C1E' }}>
          Smart Cane
        </Typography>
        
        <Stack direction="row" spacing={1} alignItems="center">
          {/* Status Indicator */}
          <Box sx={{ 
            display: 'flex', alignItems: 'center', gap: 0.5,
            px: 1.5, py: 0.5, borderRadius: '12px',
            bgcolor: isOnline ? (isDark ? 'rgba(48,209,88,0.2)' : '#E8F8F0') : (isDark ? 'rgba(255,69,58,0.2)' : '#FEECEB'),
          }}>
            <Box sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: isOnline ? '#34C759' : '#FF3B30' }} />
            <Typography variant="caption" fontWeight={600} sx={{ color: isOnline ? '#34C759' : '#FF3B30' }}>
              {isOnline ? 'Online' : 'Offline'}
            </Typography>
          </Box>

          {/* Serial Indicator */}
          <Box sx={{ 
            display: 'flex', alignItems: 'center', gap: 0.5,
            px: 1.5, py: 0.5, borderRadius: '12px',
            bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#F2F2F7'
          }}>
            <SensorsIcon sx={{ fontSize: 12, color: isDark ? '#AEAEB2' : '#8E8E93' }} />
            <Typography variant="caption" fontWeight={600} sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', fontFamily: 'monospace' }}>
              #{serial}
            </Typography>
          </Box>
        </Stack>
      </Stack>
    </Paper>
  );
};

export default MobileHeaderCard;
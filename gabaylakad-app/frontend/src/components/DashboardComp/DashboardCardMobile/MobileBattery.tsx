import React from 'react';
import { Paper, Stack, Typography, Box, alpha, useTheme } from '@mui/material';
import BatteryStdIcon from '@mui/icons-material/BatteryStd';
import LoadingValue from '../../utils/LoadingValue';

const MobileBattery: React.FC<{ batteryLevel?: string | number; chargingStatus?: string; loading?: boolean }> = ({ batteryLevel, chargingStatus, loading = false }) => {
  const level = batteryLevel !== undefined && String(batteryLevel).trim() ? batteryLevel : '';
  const status = chargingStatus && chargingStatus.trim() ? chargingStatus : '';
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // Dynamic Color Logic
  const numLevel = parseInt(String(level));
  let COLOR = '#34C759'; // Green
  if (!isNaN(numLevel) && numLevel < 20) COLOR = '#FF3B30'; // Red
  else if (!isNaN(numLevel) && numLevel < 50) COLOR = '#FF9500'; // Orange

  return (
    <Paper 
      elevation={0}
      sx={{ 
        p: 2.5, 
        borderRadius: '24px', 
        height: 180, 
        minHeight: 180, 
        display: 'flex', 
        flexDirection: 'column', 
        justifyContent: 'space-between',
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        boxShadow: isDark ? 'none' : '0 8px 24px rgba(0,0,0,0.04)'
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
         <Box sx={{ 
          width: 36, height: 36, borderRadius: '10px',
          background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}`
        }}>
          <BatteryStdIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          BATTERY
        </Typography>
      </Stack>

      <Box>
        <Typography variant="h3" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', letterSpacing: '-1px' }}>
          <LoadingValue loading={loading} value={level ? `${level}%` : ''} />
        </Typography>
        <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 1, fontWeight: 500, fontSize: '0.8rem' }} noWrap>
          <LoadingValue loading={loading} value={status} />
        </Typography>
      </Box>
    </Paper>
  );
};

export default MobileBattery;
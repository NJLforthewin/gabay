import React from 'react';
import { Paper, Stack, Typography, Box, alpha, useTheme } from '@mui/material';
import SensorsIcon from '@mui/icons-material/Sensors';
import LoadingValue from '../../utils/LoadingValue';

interface MobileSensorCardProps {
  heartRate: string | number;
  oxygenLevel: string | number;
  loading: boolean;
}

const MobileSensorCard: React.FC<MobileSensorCardProps> = ({ heartRate, oxygenLevel, loading }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  const COLOR = '#30B0C7'; // System Teal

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
          <SensorsIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          SENSORS
        </Typography>
      </Stack>

      <Box>
        <Stack spacing={1}>
          <Box>
            <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600}>
              HEART RATE
            </Typography>
            <Typography variant="h6" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E' }}>
              <LoadingValue loading={loading} value={heartRate} />
            </Typography>
          </Box>
          
          <Box>
            <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600}>
              OXYGEN
            </Typography>
            <Typography variant="body1" fontWeight={700} sx={{ color: isDark ? '#FFF' : '#1C1C1E' }}>
              <LoadingValue loading={loading} value={oxygenLevel ? `${oxygenLevel}%` : ''} />
            </Typography>
          </Box>
        </Stack>
      </Box>
    </Paper>
  );
};

export default MobileSensorCard;
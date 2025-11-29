import React from 'react';
import { Paper, Stack, Typography, Box, alpha, useTheme } from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline';
import LoadingValue from '../../utils/LoadingValue';
import { useLanguage } from '../../../context/LanguageContext';

const MobileActivity: React.FC<{ activity: string; steps: string | number; loading?: boolean }> = ({ activity, steps, loading = false }) => {
  const { t } = useLanguage();
  const status = activity && String(activity).trim() ? activity : '';
  const stepsText = steps !== undefined && steps !== null && String(steps).trim() ? `${steps}` : '';
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  const COLOR = '#FF9500'; // System Orange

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
          <TimelineIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          {t('dashboard.activity')}
        </Typography>
      </Stack>

      <Box>
        <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
          {t('dashboard.status')}
        </Typography>
        <Typography variant="h5" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', textTransform: 'capitalize' }}>
          <LoadingValue loading={loading} value={status} />
        </Typography>
        <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 0.5, fontWeight: 500 }}>
          <LoadingValue loading={loading} value={stepsText ? `${stepsText} ${t('dashboard.steps')}` : ''} />
        </Typography>
      </Box>
    </Paper>
  );
};

export default MobileActivity;
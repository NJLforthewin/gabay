import React from 'react';
import { Paper, Stack, Typography, Box, alpha, useTheme } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import LoadingValue from '../../utils/LoadingValue';
import { useLanguage } from '../../../context/LanguageContext';

const MobileEmergency: React.FC<{ status: string; triggerType: string; loading?: boolean }> = ({ 
  status = 'READY',
  triggerType = 'Unknown',
  loading = false
}) => {
  const { t } = useLanguage();
  const state = status && String(status).trim() ? status : '';
  const trigger = triggerType && String(triggerType).trim() ? triggerType : '';
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const COLOR = '#FF3B30'; // System Red
  const isAlert = state.toLowerCase() !== 'safe' && state.toLowerCase() !== 'ready';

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
        bgcolor: isAlert ? (isDark ? alpha(COLOR, 0.15) : '#FFF5F5') : (isDark ? '#1C1C1E' : '#FFFFFF'),
        border: isAlert ? `1px solid ${COLOR}` : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)'),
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
          <WarningIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isAlert ? COLOR : (isDark ? '#8E8E93' : '#C7C7CC'), letterSpacing: 1 }}>
          EMERGENCY
        </Typography>
      </Stack>

      <Box>
        <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
          {t('dashboard.status')}
        </Typography>
        <Typography variant="h5" fontWeight={800} sx={{ color: isAlert ? COLOR : (isDark ? '#FFF' : '#1C1C1E'), textTransform: 'uppercase' }}>
          <LoadingValue loading={loading} value={state} />
        </Typography>
        <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 0.5, fontWeight: 500 }}>
          Trigger: <LoadingValue loading={loading} value={trigger} />
        </Typography>
      </Box>
    </Paper>
  );
};

export default MobileEmergency;
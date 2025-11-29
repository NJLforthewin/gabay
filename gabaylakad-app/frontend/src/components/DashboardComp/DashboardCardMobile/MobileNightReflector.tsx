import React from 'react';
import { Paper, Stack, Typography, Box, alpha, useTheme } from '@mui/material';
import HighlightIcon from '@mui/icons-material/Highlight';
import LoadingValue from '../../utils/LoadingValue';
import { useLanguage } from '../../../context/LanguageContext';

const MobileNightReflector: React.FC<{ status?: string; lastChecked?: string; loading?: boolean }> = ({ status, lastChecked, loading = false }) => {
  const { t } = useLanguage();
  const statusText = status && String(status).trim() ? status : '';
  const checkedText = lastChecked && String(lastChecked).trim() ? lastChecked : '';
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  let statusLabel = 'Unknown';
  if (statusText && statusText !== 'Missing') {
    const s = String(statusText).toLowerCase();
    if (s === 'on' || s === 'active') statusLabel = 'On';
    else if (s === 'off' || s === 'inactive') statusLabel = 'Off';
    else statusLabel = String(statusText);
  } else if (statusText === 'Missing') statusLabel = 'Missing';

  const COLOR = '#AF52DE'; // System Purple
  const isOn = statusLabel === 'On';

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
        background: isOn 
          ? (isDark ? `linear-gradient(180deg, #1C1C1E 0%, ${alpha(COLOR, 0.2)} 100%)` : `linear-gradient(180deg, #FFFFFF 0%, ${alpha(COLOR, 0.05)} 100%)`)
          : (isDark ? '#1C1C1E' : '#FFFFFF'),
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        boxShadow: isOn && !isDark ? `0 8px 24px ${alpha(COLOR, 0.15)}` : (isDark ? 'none' : '0 8px 24px rgba(0,0,0,0.04)')
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
        <Box sx={{ 
          width: 36, height: 36, borderRadius: '10px',
          background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}`
        }}>
          <HighlightIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          LIGHTS
        </Typography>
      </Stack>

      <Box>
        <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
          {t('dashboard.mode')}
        </Typography>
        <Typography variant="h5" fontWeight={800} sx={{ color: isOn ? COLOR : (isDark ? '#FFF' : '#1C1C1E') }}>
          <LoadingValue loading={loading} value={statusLabel} />
        </Typography>
        <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 0.5, fontWeight: 500 }} noWrap>
          <LoadingValue loading={loading} value={checkedText} />
        </Typography>
      </Box>
    </Paper>
  );
};

export default MobileNightReflector;
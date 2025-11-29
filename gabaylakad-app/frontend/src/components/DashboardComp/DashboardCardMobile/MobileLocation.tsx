import React from 'react';
import { Paper, Stack, Typography, Box, alpha, useTheme } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import LoadingValue from '../../utils/LoadingValue';
import { useLanguage } from '../../../context/LanguageContext';

const MobileLocation: React.FC<{ locationLabel?: string | null; lastSeen?: string | null; loading?: boolean }> = ({ locationLabel, lastSeen, loading = false }) => {
     const { t } = useLanguage();
     const street = locationLabel && locationLabel.trim() ? locationLabel : '';
     const place = lastSeen && lastSeen.trim() ? lastSeen : '';
     const theme = useTheme();
     const isDark = theme.palette.mode === 'dark';
     
     const COLOR = '#007AFF'; // System Blue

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
          <LocationOnIcon sx={{ color: 'white', fontSize: 20 }} />
        </Box>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
          LOCATION
        </Typography>
      </Stack>

      <Box>
        <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} display="block" mb={0.5} sx={{ textTransform: 'uppercase' }}>
          {t('dashboard.currentlyAt')}
        </Typography>
        <Typography variant="h6" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', lineHeight: 1.2 }}>
          <LoadingValue loading={loading} value={street} />
        </Typography>
        <Typography variant="body2" sx={{ color: isDark ? '#AEAEB2' : '#8E8E93', mt: 0.5, fontWeight: 500 }} noWrap>
          <LoadingValue loading={loading} value={place} />
        </Typography>
      </Box>
    </Paper>
  );
};

export default MobileLocation;
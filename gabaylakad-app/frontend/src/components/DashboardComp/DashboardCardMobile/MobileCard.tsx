import React from 'react';
import { Paper, Stack, Typography, Box, useTheme } from '@mui/material';

interface Field {
  label: string;
  value: React.ReactNode;
}

interface MobileCardProps {
  title: string;
  icon?: React.ReactNode;
  fields: Field[];
}

const MobileCard: React.FC<MobileCardProps> = ({ title, icon, fields }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  return (
    <Paper 
      elevation={0}
      sx={{ 
        p: 2.5, 
        borderRadius: '24px', 
        height: '100%', 
        display: 'flex', 
        flexDirection: 'column',
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        boxShadow: isDark ? 'none' : '0 8px 24px rgba(0,0,0,0.04)'
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
        <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1, textTransform: 'uppercase' }}>
          {title}
        </Typography>
        {icon && <Box sx={{ color: isDark ? '#AEAEB2' : '#8E8E93' }}>{icon}</Box>}
      </Stack>
      
      <Stack spacing={2} sx={{ flexGrow: 1, justifyContent: 'flex-end' }}>
        {fields.map((f, i) => (
          <Stack key={i} spacing={0}>
            <Typography variant="caption" sx={{ color: isDark ? '#8E8E93' : 'text.secondary', fontSize: '0.7rem' }}>
              {f.label}
            </Typography>
            <Typography variant={i === 0 ? "h6" : "body1"} fontWeight={i === 0 ? 700 : 500} sx={{ color: isDark ? '#FFF' : '#1C1C1E' }} noWrap>
              {f.value}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Paper>
  );
};

export default MobileCard;
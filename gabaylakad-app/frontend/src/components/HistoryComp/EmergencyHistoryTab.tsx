import React from 'react';
import { Paper, Typography, Box, useTheme, Stack, keyframes } from '@mui/material';
import { NotificationsActive as NotificationsActiveIcon } from '@mui/icons-material';
import WarningAmberRoundedIcon from '@mui/icons-material/WarningAmberRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorOutlineRoundedIcon from '@mui/icons-material/ErrorOutlineRounded';

const fadeInUp = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const scrollbarStyles = { scrollbarWidth: 'thin', scrollbarColor: 'rgba(0,0,0,0.3) transparent', '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { background: 'transparent' }, '&::-webkit-scrollbar-thumb': { background: 'rgba(0,0,0,0.3)', borderRadius: '4px', '&:hover': { background: 'rgba(0,0,0,0.5)' } } };
const scrollbarStylesDark = { scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.3) transparent', '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { background: 'transparent' }, '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.3)', borderRadius: '4px', '&:hover': { background: 'rgba(255,255,255,0.5)' } } };

type EmergencyHistoryTabProps = { data: any[]; loading: boolean; error: string | null; };

const StatusBadge = ({ status, isDark }: { status: string; isDark: boolean }) => {
  let color = '#8E8E93'; let bg = isDark ? '#2C2C2E' : '#F2F2F7'; let icon = <WarningAmberRoundedIcon sx={{ fontSize: 14 }} />;
  const s = status.toLowerCase();
  if (s === 'resolved') { color = '#34C759'; bg = 'rgba(52, 199, 89, 0.15)'; icon = <CheckCircleRoundedIcon sx={{ fontSize: 14 }} />; }
  else if (s === 'active') { color = '#FF3B30'; bg = 'rgba(255, 59, 48, 0.15)'; icon = <ErrorOutlineRoundedIcon sx={{ fontSize: 14 }} />; }
  else if (s === 'pending') { color = '#FF9500'; bg = 'rgba(255, 149, 0, 0.15)'; }
  return ( <Box sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, px: 1, py: 0.5, borderRadius: '20px', bgcolor: bg, color: color, fontWeight: 600, fontSize: '0.75rem' }}>{icon}{status}</Box> );
};

const EmergencyHistoryTab: React.FC<EmergencyHistoryTabProps> = ({ data, loading, error }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // Format timestamp to HH:MM
  const formatTimeOnly = (timestamp: string): string => {
    try {
      const date = new Date(timestamp);
      const hours = String(date.getHours()).padStart(2, '0');
      const mins = String(date.getMinutes()).padStart(2, '0');
      return `${hours}:${mins}`;
    } catch {
      return timestamp;
    }
  };

  return (
    <Paper
      elevation={0}
      sx={{
        p: 0,
        borderRadius: '16px',
        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
        boxShadow: isDark ? 'none' : '0 2px 8px rgba(0,0,0,0.04)',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        height: '100%'
      }}
    >
      <Box sx={{ p: 3, pb: 3, borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
        <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#FF3B30' }}><NotificationsActiveIcon sx={{ color: 'white', fontSize: 24 }} /></Box>
        <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.15rem', letterSpacing: '-0.5px', color: isDark ? '#FFF' : '#1C1C1E' }}>Emergency History</Typography>
      </Box>
      <Stack spacing={1.5} sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', p: 0, minHeight: 0, ...(isDark ? scrollbarStylesDark : scrollbarStyles) }}>
        {loading ? (
           [1,2,3,4].map(i => <Box key={i} sx={{ height: 60, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', borderRadius: '16px', mx: 3, my: 1 }} />)
        ) : data.length === 0 ? (
           <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Typography color="text.secondary">No emergencies recorded.</Typography></Box>
        ) : (
           data.map((row, index) => (
             <Box key={row.id} sx={{ animation: `${fadeInUp} 0.3s ease-out`, animationDelay: `${index * 0.05}s`, animationFillMode: 'both', p: 2, mx: 3, borderRadius: '16px', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)', bgcolor: isDark ? '#2C2C2E' : '#FAFAFA', display: 'flex', justifyContent: 'space-between', alignItems: 'center', '&:hover': { bgcolor: isDark ? '#3A3A3C' : '#F2F2F7' }, transition: 'background-color 0.2s' }}>
               <Box>
                 <Typography variant="body1" fontWeight={600} color={isDark ? '#FFF' : "#1C1C1E"}>{row.type}</Typography>
                 <Typography variant="caption" color="#8E8E93" sx={{ display: 'block', mt: 0.5 }}>{row.triggeredBy} • {formatTimeOnly(row.timestamp)}</Typography>
               </Box>
               <StatusBadge status={row.status} isDark={isDark} />
             </Box>
           ))
        )}
      </Stack>
    </Paper>
  );
};
export default EmergencyHistoryTab;
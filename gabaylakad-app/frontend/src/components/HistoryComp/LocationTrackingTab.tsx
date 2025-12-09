import React from 'react';
import { Paper, Typography, Box, Stack, useTheme, Chip, keyframes } from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import NavigationIcon from '@mui/icons-material/Navigation';

const fadeInLeft = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const scrollbarStyles = { scrollbarWidth: 'thin', scrollbarColor: 'rgba(0,0,0,0.3) transparent', '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { background: 'transparent' }, '&::-webkit-scrollbar-thumb': { background: 'rgba(0,0,0,0.3)', borderRadius: '4px', '&:hover': { background: 'rgba(0,0,0,0.5)' } } };
const scrollbarStylesDark = { scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.3) transparent', '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { background: 'transparent' }, '&::-webkit-scrollbar-thumb': { background: 'rgba(255,255,255,0.3)', borderRadius: '4px', '&:hover': { background: 'rgba(255,255,255,0.5)' } } };

type LocationTrackingTabProps = { data: any[]; loading: boolean; error: string | null; };

const LocationTrackingTab: React.FC<LocationTrackingTabProps> = ({ data, loading, error }) => {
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
       <Box sx={{ p: 3, pb: 3, borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
         <Stack direction="row" spacing={1.5} alignItems="center">
            <Box sx={{ p: 1, borderRadius: '8px', bgcolor: isDark ? 'rgba(0,122,255,0.2)' : 'rgba(0,122,255,0.1)' }}><LocationOnIcon sx={{ color: '#007AFF', fontSize: 24 }} /></Box>
            <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.15rem', letterSpacing: '-0.5px', color: isDark ? '#FFF' : '#1C1C1E' }}>Location History</Typography>
         </Stack>
       </Box>
       <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', p: 0, minHeight: 0, ...(isDark ? scrollbarStylesDark : scrollbarStyles) }}>
        {loading ? (
           <Stack p={3} spacing={3}>{[1,2,3].map(i => <Box key={i} sx={{ height: 40, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', borderRadius: 2 }} />)}</Stack>
        ) : data.length === 0 ? (
            <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Typography color="text.secondary">No locations recorded.</Typography></Box>
        ) : (
          <Stack>
            {data.map((row, index) => (
              <Box key={row.id} sx={{ animation: `${fadeInLeft} 0.3s ease-out`, animationDelay: `${index * 0.05}s`, animationFillMode: 'both', p: 2, pl: 3, display: 'flex', gap: 2, position: 'relative', '&:after': { content: '""', position: 'absolute', bottom: 0, left: 60, right: 0, height: '1px', bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(60,60,67,0.1)', display: index === data.length - 1 ? 'none' : 'block' } }}>
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 45, pt: 0.5 }}>
                   <Typography variant="caption" fontWeight={600} color={isDark ? '#FFF' : "#000"}>{formatTimeOnly(row.timestamp)}</Typography>
                   {index !== data.length - 1 && <Box sx={{ width: 2, flex: 1, bgcolor: isDark ? 'rgba(255,255,255,0.2)' : '#E5E5EA', mt: 1, borderRadius: 1 }} />}
                </Box>
                <Box sx={{ flex: 1, pb: 2 }}>
                  <Typography variant="body2" fontWeight={700} color={isDark ? '#FFF' : "#1C1C1E"}>{row.place || row.street}</Typography>
                  <Typography variant="body2" color={isDark ? 'rgba(255,255,255,0.6)' : "#3C3C4399"} sx={{ mt: 0.5 }}>{row.street}, {row.barangay}</Typography>
                  <Chip icon={<NavigationIcon sx={{ fontSize: '12px !important', transform: 'rotate(45deg)' }} />} label="Visited" size="small" sx={{ mt: 1, height: 20, fontSize: '0.65rem', bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', color: '#8E8E93' }} />
                </Box>
              </Box>
            ))}
          </Stack>
        )}
       </Box>
    </Paper>
  );
};
export default LocationTrackingTab;
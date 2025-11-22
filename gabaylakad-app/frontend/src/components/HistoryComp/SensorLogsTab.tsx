import React from 'react';
import { Box, Typography, Paper, Stack, useTheme, useMediaQuery, Avatar, keyframes } from '@mui/material';
import SettingsInputComponentIcon from '@mui/icons-material/SettingsInputComponent';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import PhonelinkRingIcon from '@mui/icons-material/PhonelinkRing';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import DnsIcon from '@mui/icons-material/Dns';

const fadeInUp = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const scrollbarStyles = {
  scrollbarWidth: 'thin',
  scrollbarColor: 'rgba(0,0,0,0.3) transparent',
  '&::-webkit-scrollbar': {
    width: '8px',
  },
  '&::-webkit-scrollbar-track': {
    background: 'transparent',
  },
  '&::-webkit-scrollbar-thumb': {
    background: 'rgba(0,0,0,0.3)',
    borderRadius: '4px',
    '&:hover': {
      background: 'rgba(0,0,0,0.5)',
    },
  },
};

const scrollbarStylesDark = {
  scrollbarWidth: 'thin',
  scrollbarColor: 'rgba(255,255,255,0.3) transparent',
  '&::-webkit-scrollbar': {
    width: '8px',
  },
  '&::-webkit-scrollbar-track': {
    background: 'transparent',
  },
  '&::-webkit-scrollbar-thumb': {
    background: 'rgba(255,255,255,0.3)',
    borderRadius: '4px',
    '&:hover': {
      background: 'rgba(255,255,255,0.5)',
    },
  },
};

// --- TYPES ---
type SensorEvent = {
  id: string;
  eventType: string;
  details: string;
  timestamp: string;
};

type SensorLogsTabProps = {
  data: SensorEvent[];
  loading: boolean;
  error: string | null;
};

// --- HELPER: iOS Icon Styles ---
const getEventStyle = (eventType: string) => {
  switch (eventType.toLowerCase()) {
    case 'obstacle':
      return { icon: SettingsInputComponentIcon, bg: '#FF9500' }; // System Orange
    case 'button_press':
      return { icon: TouchAppIcon, bg: '#007AFF' }; // System Blue
    case 'vibration':
      return { icon: PhonelinkRingIcon, bg: '#FF3B30' }; // System Red
    case 'gsm_status':
      return { icon: SignalCellularAltIcon, bg: '#34C759' }; // System Green
    default:
      return { icon: HelpOutlineIcon, bg: '#8E8E93' }; // System Gray
  }
};

const SensorLogsTab: React.FC<SensorLogsTabProps> = ({ data, loading, error }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDark = theme.palette.mode === 'dark';

  return (
    <Paper
      elevation={0}
      sx={{
        p: 0,
        borderRadius: '20px',
        backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
        boxShadow: isDark ? 'none' : '0 4px 20px rgba(0,0,0,0.05)',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
        overflow: 'hidden',
        height: { xs: '400px', sm: '450px', md: '520px' },
        minHeight: { xs: '400px', sm: '450px', md: '520px' },
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Header - Always Visible */}
      <Box sx={{ p: 3, pb: 2, borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: 1.5, flexShrink: 0 }}>
        <Box sx={{ p: 0.8, borderRadius: '8px', bgcolor: isDark ? 'rgba(0,122,255,0.2)' : 'rgba(0,122,255,0.1)' }}>
          <DnsIcon sx={{ color: '#007AFF', fontSize: 20 }} />
        </Box>
        <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.1rem', letterSpacing: '-0.5px', color: isDark ? '#FFF' : '#1C1C1E' }}>
          Sensor History
        </Typography>
      </Box>

      {/* Scrollable Content Area */}
      <Box sx={{ flex: 1, overflowY: 'auto', overflowX: 'hidden', px: 0, minHeight: 0, py: 0, ...(isDark ? scrollbarStylesDark : scrollbarStyles) }}>
        {error ? (
          <Box p={3}><Typography color="error" align="center">{error}</Typography></Box>
        ) : loading ? (
          <Stack spacing={0} p={0}>
            {Array.from({ length: 8 }).map((_, i) => (
              <Box key={i} sx={{ p: 2, borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #f0f0f0', display: 'flex', gap: 2 }}>
                 <Box sx={{ width: 40, height: 40, borderRadius: '10px', bgcolor: isDark ? '#2C2C2E' : '#f2f2f7' }} />
                 <Box flex={1} display="flex" flexDirection="column" gap={1}>
                    <Box sx={{ width: '40%', height: 14, bgcolor: isDark ? '#2C2C2E' : '#f2f2f7', borderRadius: 1 }} />
                    <Box sx={{ width: '70%', height: 12, bgcolor: isDark ? '#2C2C2E' : '#f2f2f7', borderRadius: 1 }} />
                 </Box>
              </Box>
            ))}
          </Stack>
        ) : data.length === 0 ? (
          <Box p={4} textAlign="center"><Typography color="text.secondary">No logs available</Typography></Box>
        ) : (
          <Stack>
            {data.map((row, index) => {
              const { icon: Icon, bg } = getEventStyle(row.eventType);
              return (
                <Box
                  key={row.id}
                  sx={{
                    animation: `${fadeInUp} 0.3s ease-out`,
                    animationDelay: `${index * 0.05}s`,
                    animationFillMode: 'both',
                    display: 'flex',
                    alignItems: 'center',
                    p: 2,
                    pl: 3,
                    cursor: 'default',
                    '&:not(:last-child)': {
                      borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(60, 60, 67, 0.08)', // iOS Separator color
                    },
                    '&:hover': { bgcolor: isDark ? '#2C2C2E' : '#F2F2F7' },
                    transition: 'background-color 0.2s'
                  }}
                >
                  {/* Icon Squircle */}
                  <Box
                    sx={{
                      minWidth: 36,
                      height: 36,
                      borderRadius: '10px',
                      bgcolor: bg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      mr: 2,
                      boxShadow: '0 2px 8px rgba(0,0,0,0.1)'
                    }}
                  >
                    <Icon sx={{ color: '#fff', fontSize: 20 }} />
                  </Box>

                  {/* Content */}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="baseline">
                      <Typography variant="body2" fontWeight={600} color={isDark ? '#FFF' : '#000'}>
                        {row.eventType}
                      </Typography>
                      <Typography variant="caption" color="#8E8E93" fontWeight={500}>
                        {row.timestamp}
                      </Typography>
                    </Box>
                    <Typography variant="body2" color={isDark ? 'rgba(255,255,255,0.6)' : '#3C3C4399'} noWrap sx={{ fontSize: '0.85rem', mt: 0.5 }}>
                      {row.details}
                    </Typography>
                  </Box>
                </Box>
              );
            })}
          </Stack>
        )}
      </Box>
    </Paper>
  );
};

export default SensorLogsTab;
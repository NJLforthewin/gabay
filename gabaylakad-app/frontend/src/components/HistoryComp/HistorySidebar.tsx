import React from "react";
import { 
  Paper, Typography, Divider, Stack, Select, MenuItem, 
  Box, Skeleton, Alert, alpha, useTheme, useMediaQuery 
} from "@mui/material";
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled';
import TimelineIcon from '@mui/icons-material/Timeline';
import PlaceIcon from '@mui/icons-material/Place';
import StraightenIcon from '@mui/icons-material/Straighten';
import TuneIcon from '@mui/icons-material/Tune';
import { HistoryStatsResponse } from "../../utils/historyStatsFormatters";

type HistorySidebarProps = {
  summary: HistoryStatsResponse | null;
  loading: boolean;
  error: string;
};

// iOS Color Palette
const IOS_BLUE = '#007AFF';
const IOS_BG = '#F2F2F7';

const HistorySidebar: React.FC<HistorySidebarProps> = ({
  summary, loading, error,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDark = theme.palette.mode === 'dark';

  // Custom widget row for desktop
  const SummaryRow = ({ icon, label, value, color }: any) => (
    <Stack direction="row" alignItems="center" spacing={2} sx={{ py: 1.5 }}>
      <Box 
        sx={{ 
          width: 50, height: 26, 
          borderRadius: '10px', 
          background: `linear-gradient(135deg, ${color} 0%, ${alpha(color, 0.6)} 100%)`,
          color: 'white',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          boxShadow: `0 4px 10px ${alpha(color, 0.3)}`
        }}
      >
        {icon}
      </Box>
      <Box sx={{ flex: 1 }}>
        <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5}>
          {label}
        </Typography>
        <Typography variant="body1" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'}>
          {value || '-'}
        </Typography>
      </Box>
    </Stack>
  );

  // Custom widget card for mobile
  const SummaryCard = ({ icon, label, value, color }: any) => (
    <Paper
      sx={{
        p: 2,
        borderRadius: '16px',
        background: isDark ? '#1C1C1E' : '#FFFFFF',
        boxShadow: isDark ? 'none' : '0 4px 12px rgba(0,0,0,0.05)',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        textAlign: 'center',
      }}
    >
      <Box
        sx={{
          width: 40,
          height: 40,
          borderRadius: '10px',
          background: `linear-gradient(135deg, ${color} 0%, ${alpha(color, 0.6)} 100%)`,
          color: 'white',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto',
          mb: 1,
          boxShadow: `0 4px 10px ${alpha(color, 0.3)}`
        }}
      >
        {icon}
      </Box>
      <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ fontSize: '0.7rem' }}>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ mt: 0.5 }}>
        {value || '-'}
      </Typography>
    </Paper>
  );

  return (
    <Stack spacing={1.5} sx={{ height: { xs: '400px', sm: '450px', md: '560px' }, minHeight: { xs: '400px', sm: '450px', md: '560px' }, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
      
      {/* 1. Summary Widget Header - Always Visible, NO ANIMATION to prevent jumping */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          borderRadius: '24px', 
          background: isDark ? '#1C1C1E' : '#FFFFFF',
          boxShadow: isDark ? 'none' : '0 8px 24px rgba(0,0,0,0.06)',
          border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none',
          flexShrink: 0,
          minWidth: 0,
          display: isMobile ? 'none' : 'block'
        }}
      >
        <Typography variant="h6" fontWeight={800} sx={{ mb: 2, letterSpacing: '-0.02em', flexShrink: 0, color: isDark ? '#FFF' : '#1C1C1E' }}>
          Overview
        </Typography>
        
        {/* Content Area - Only values load, labels stay visible */}
        {error ? (
          <Alert severity="error" sx={{ borderRadius: '12px' }}>{error}</Alert>
        ) : (
          <Stack spacing={0} divider={<Divider sx={{ my: 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.04)' }} />}>
            {/* Row 1: Peak Time - Label always visible, fixed height prevents jumping */}
            <Stack direction="row" alignItems="center" spacing={2} sx={{ py: 1.5, minHeight: 26 }}>
              <Box sx={{ width: 50, height: 26, borderRadius: '10px', background: 'linear-gradient(135deg, #FF9500 0%, rgba(255,149,0,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(255,149,0,0.3)', flexShrink: 0 }}>
                <AccessTimeFilledIcon fontSize="small" />
              </Box>
              <Box sx={{ flex: 1, minHeight: 44 }}>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ lineHeight: 1.2 }}>
                  Peak Time
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 20, mt: 0.5, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7' }} /> : <Typography variant="body1" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ lineHeight: 1.2 }}>{summary?.peakActivityTime?.label || '-'}</Typography>}
              </Box>
            </Stack>
            {/* Row 2: Distance - Label always visible, fixed height prevents jumping */}
            <Stack direction="row" alignItems="center" spacing={2} sx={{ py: 1.5, minHeight: 26 }}>
              <Box sx={{ width: 50, height: 26, borderRadius: '10px', background: 'linear-gradient(135deg, #34C759 0%, rgba(52,199,89,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(52,199,89,0.3)', flexShrink: 0 }}>
                <StraightenIcon fontSize="small" />
              </Box>
              <Box sx={{ flex: 1, minHeight: 44 }}>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ lineHeight: 1.2 }}>
                  Distance
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 20, mt: 0.5, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7' }} /> : <Typography variant="body1" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ lineHeight: 1.2 }}>{summary?.avgDailyDistance?.totalDistance ? `${summary.avgDailyDistance.totalDistance} km` : '-'}</Typography>}
              </Box>
            </Stack>
            {/* Row 3: Top Spot - Label always visible, fixed height prevents jumping */}
            <Stack direction="row" alignItems="center" spacing={2} sx={{ py: 1.5, minHeight: 26 }}>
              <Box sx={{ width: 50, height: 26, borderRadius: '10px', background: 'linear-gradient(135deg, #007AFF 0%, rgba(0,122,255,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(0,122,255,0.3)', flexShrink: 0 }}>
                <PlaceIcon fontSize="small" />
              </Box>
              <Box sx={{ flex: 1, minHeight: 44 }}>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ lineHeight: 1.2 }}>
                  Top Spot
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 20, mt: 0.5, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7' }} /> : <Typography variant="body1" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ lineHeight: 1.2 }}>{summary?.mostFrequentLocation?.name || '-'}</Typography>}
              </Box>
            </Stack>
            {/* Row 4: Uptime - Label always visible, fixed height prevents jumping */}
            <Stack direction="row" alignItems="center" spacing={2} sx={{ py: 1.5, minHeight: 26 }}>
              <Box sx={{ width: 50, height: 26, borderRadius: '10px', background: 'linear-gradient(135deg, #AF52DE 0%, rgba(175,82,222,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: '0 4px 10px rgba(175,82,222,0.3)', flexShrink: 0 }}>
                <TimelineIcon fontSize="small" />
              </Box>
              <Box sx={{ flex: 1, minHeight: 44 }}>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ lineHeight: 1.2 }}>
                  Uptime
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 20, mt: 0.5, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7' }} /> : <Typography variant="body1" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ lineHeight: 1.2 }}>{summary?.deviceUptime?.display || '-'}</Typography>}
              </Box>
            </Stack>
          </Stack>
        )}
      </Paper>

      {/* Mobile Card Layout */}
      {isMobile && (
        <Stack spacing={1.5} sx={{ width: '100%' }}>
          {error ? (
            <Alert severity="error" sx={{ borderRadius: '12px' }}>{error}</Alert>
          ) : (
            <>
              {/* Mobile Card 1: Peak Time - Label always visible */}
              <Paper sx={{ p: 2, borderRadius: '16px', background: isDark ? '#1C1C1E' : '#FFFFFF', boxShadow: isDark ? 'none' : '0 4px 12px rgba(0,0,0,0.05)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)', textAlign: 'center' }}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #FF9500 0%, rgba(255,149,0,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', mb: 1, boxShadow: '0 4px 10px rgba(255,149,0,0.3)' }}>
                  <AccessTimeFilledIcon fontSize="small" />
                </Box>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ fontSize: '0.7rem' }}>
                  Peak Time
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 18, mt: 1, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', mx: 'auto' }} /> : <Typography variant="body2" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ mt: 0.5 }}>{summary?.peakActivityTime?.label || '-'}</Typography>}
              </Paper>
              {/* Mobile Card 2: Distance - Label always visible */}
              <Paper sx={{ p: 2, borderRadius: '16px', background: isDark ? '#1C1C1E' : '#FFFFFF', boxShadow: isDark ? 'none' : '0 4px 12px rgba(0,0,0,0.05)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)', textAlign: 'center' }}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #34C759 0%, rgba(52,199,89,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', mb: 1, boxShadow: '0 4px 10px rgba(52,199,89,0.3)' }}>
                  <StraightenIcon fontSize="small" />
                </Box>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ fontSize: '0.7rem' }}>
                  Distance
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 18, mt: 1, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', mx: 'auto' }} /> : <Typography variant="body2" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ mt: 0.5 }}>{summary?.avgDailyDistance?.totalDistance ? `${summary.avgDailyDistance.totalDistance} km` : '-'}</Typography>}
              </Paper>
              {/* Mobile Card 3: Top Spot - Label always visible */}
              <Paper sx={{ p: 2, borderRadius: '16px', background: isDark ? '#1C1C1E' : '#FFFFFF', boxShadow: isDark ? 'none' : '0 4px 12px rgba(0,0,0,0.05)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)', textAlign: 'center' }}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #007AFF 0%, rgba(0,122,255,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', mb: 1, boxShadow: '0 4px 10px rgba(0,122,255,0.3)' }}>
                  <PlaceIcon fontSize="small" />
                </Box>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ fontSize: '0.7rem' }}>
                  Top Spot
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 18, mt: 1, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', mx: 'auto' }} /> : <Typography variant="body2" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ mt: 0.5 }}>{summary?.mostFrequentLocation?.name || '-'}</Typography>}
              </Paper>
              {/* Mobile Card 4: Uptime - Label always visible */}
              <Paper sx={{ p: 2, borderRadius: '16px', background: isDark ? '#1C1C1E' : '#FFFFFF', boxShadow: isDark ? 'none' : '0 4px 12px rgba(0,0,0,0.05)', border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)', textAlign: 'center' }}>
                <Box sx={{ width: 40, height: 40, borderRadius: '10px', background: 'linear-gradient(135deg, #AF52DE 0%, rgba(175,82,222,0.6) 100%)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto', mb: 1, boxShadow: '0 4px 10px rgba(175,82,222,0.3)' }}>
                  <TimelineIcon fontSize="small" />
                </Box>
                <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ fontSize: '0.7rem' }}>
                  Uptime
                </Typography>
                {loading ? <Box sx={{ width: '60%', height: 18, mt: 1, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', mx: 'auto' }} /> : <Typography variant="body2" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ mt: 0.5 }}>{summary?.deviceUptime?.display || '-'}</Typography>}
              </Paper>
            </>
          )}
        </Stack>
      )}
    </Stack>
  );
};

export default HistorySidebar;
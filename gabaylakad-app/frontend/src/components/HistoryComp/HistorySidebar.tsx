import React from "react";
import { 
  Paper, Typography, Divider, Stack, Select, MenuItem, 
  Box, Skeleton, Alert, alpha, FormControl, InputLabel, SelectChangeEvent, keyframes, useTheme, useMediaQuery 
} from "@mui/material";
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled';
import TimelineIcon from '@mui/icons-material/Timeline';
import PlaceIcon from '@mui/icons-material/Place';
import StraightenIcon from '@mui/icons-material/Straighten';
import TuneIcon from '@mui/icons-material/Tune';
import { HistoryStatsResponse } from "../../utils/historyStatsFormatters";

const fadeIn = keyframes`
  from { opacity: 0; transform: scale(0.95); }
  to { opacity: 1; transform: scale(1); }
`;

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
      
      {/* 1. Summary Widget */}
      <Paper 
        elevation={0} 
        sx={{ 
          p: 3, 
          borderRadius: '24px', 
          background: isDark ? '#1C1C1E' : '#FFFFFF',
          boxShadow: isDark ? 'none' : '0 8px 24px rgba(0,0,0,0.06)',
          border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none',
          animation: `${fadeIn} 0.4s ease-out`,
          flexShrink: 0,
          minWidth: 0,
          display: isMobile ? 'none' : 'block'
        }}
      >
        <Typography variant="h6" fontWeight={800} sx={{ mb: 2, letterSpacing: '-0.02em', flexShrink: 0, color: isDark ? '#FFF' : '#1C1C1E' }}>
          Overview
        </Typography>
        
        {loading ? (
          <Stack spacing={2}>{[1,2,3,4].map(i => <Skeleton key={i} variant="rounded" height={40} sx={{ bgcolor: isDark ? '#2C2C2E' : 'inherit' }} />)}</Stack>
        ) : error ? (
          <Alert severity="error" sx={{ borderRadius: '12px' }}>{error}</Alert>
        ) : summary ? (
          <Stack spacing={0} divider={<Divider sx={{ my: 1, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.04)' }} />}>
            <SummaryRow icon={<AccessTimeFilledIcon fontSize="small" />} label="Peak Time" value={summary.peakActivityTime.label} color="#FF9500" />
            <SummaryRow icon={<StraightenIcon fontSize="small" />} label="Distance" value={`${summary.avgDailyDistance.totalDistance} km`} color="#34C759" />
            <SummaryRow icon={<PlaceIcon fontSize="small" />} label="Top Spot" value={summary.mostFrequentLocation.name} color="#007AFF" />
            <SummaryRow icon={<TimelineIcon fontSize="small" />} label="Uptime" value={summary.deviceUptime.display} color="#AF52DE" />
          </Stack>
        ) : (
          <Typography color="text.secondary">No Data</Typography>
        )}
      </Paper>

      {/* Mobile Card Layout */}
      {isMobile && (
        <Stack spacing={1.5} sx={{ width: '100%' }}>
          {loading ? (
            <>
              {[1,2,3,4].map(i => <Skeleton key={i} variant="rounded" height={80} />)}
            </>
          ) : error ? (
            <Alert severity="error" sx={{ borderRadius: '12px' }}>{error}</Alert>
          ) : summary ? (
            <>
              <SummaryCard icon={<AccessTimeFilledIcon fontSize="small" />} label="Peak Time" value={summary.peakActivityTime.label} color="#FF9500" />
              <SummaryCard icon={<StraightenIcon fontSize="small" />} label="Distance" value={`${summary.avgDailyDistance.totalDistance} km`} color="#34C759" />
              <SummaryCard icon={<PlaceIcon fontSize="small" />} label="Top Spot" value={summary.mostFrequentLocation.name} color="#007AFF" />
              <SummaryCard icon={<TimelineIcon fontSize="small" />} label="Uptime" value={summary.deviceUptime.display} color="#AF52DE" />
            </>
          ) : (
            <Typography color="text.secondary">No Data</Typography>
          )}
        </Stack>
      )}
    </Stack>
  );
};

export default HistorySidebar;
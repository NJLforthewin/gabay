import React from "react";
import { 
  Paper, 
  Typography, 
  Divider, 
  Stack, 
  Select, 
  MenuItem, 
  Button, 
  Box, 
  Skeleton, 
  Alert,
  alpha,
  FormControl,
  InputLabel,
  SelectChangeEvent
} from "@mui/material";

import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled';
import TimelineIcon from '@mui/icons-material/Timeline';
import PlaceIcon from '@mui/icons-material/Place';
import StraightenIcon from '@mui/icons-material/Straighten';
import FilterListIcon from '@mui/icons-material/FilterList';

import { HistoryStatsResponse } from "../../utils/historyStatsFormatters";

type HistorySidebarProps = {
  summary: HistoryStatsResponse | null;
  loading: boolean;
  error: string;
  selectedEventType: string;
  setSelectedEventType: (v: string) => void;
  selectedDevice: string;
  setSelectedDevice: (v: string) => void;
};

const HistorySidebar: React.FC<HistorySidebarProps> = ({
  summary,
  loading,
  error,
  selectedEventType,
  setSelectedEventType,
  selectedDevice,
  setSelectedDevice,
}) => {
  const IOS_BLUE = '#007AFF';

  const SummaryRow = ({ icon, label, value }: { icon: React.ReactNode, label: string, value: string | number | undefined }) => (
    <Stack direction="row" alignItems="center" spacing={2} sx={{ py: 1 }}>
      <Box sx={{ minWidth: 32, height: 32, borderRadius: '8px', bgcolor: alpha(IOS_BLUE, 0.08), color: IOS_BLUE, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {icon}
      </Box>
      <Box sx={{ flex: 1, overflow: 'hidden' }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600} textTransform="uppercase" letterSpacing={0.5}>{label}</Typography>
        <Typography variant="body2" fontWeight={600} color="text.primary" noWrap title={String(value)}>{value || '-'}</Typography>
      </Box>
    </Stack>
  );

  return (
    <Stack spacing={3} sx={{ height: '100%' }}>
      <Paper elevation={0} sx={{ p: 3, borderRadius: '16px', border: '1px solid rgba(0,0,0,0.04)', boxShadow: 'none' }}>
        <Typography variant="h6" fontWeight={700} gutterBottom>Quick Summary</Typography>
        <Divider sx={{ mb: 2 }} />
        {loading ? (
          <Stack spacing={2}>
            {[1, 2, 3, 4].map((i) => (
              <Stack key={i} direction="row" spacing={2} alignItems="center">
                <Skeleton variant="rounded" width={32} height={32} />
                <Box flex={1}><Skeleton variant="text" width="40%" height={15} /><Skeleton variant="text" width="70%" height={20} /></Box>
              </Stack>
            ))}
          </Stack>
        ) : error ? (
          <Alert severity="error">{error}</Alert>
        ) : summary ? (
          <Stack spacing={0.5} divider={<Divider flexItem sx={{ borderStyle: 'dashed' }} />}>
            <SummaryRow icon={<AccessTimeFilledIcon fontSize="small" />} label="Peak Activity" value={summary.peakActivityTime.label} />
            <SummaryRow icon={<StraightenIcon fontSize="small" />} label="Total Distance" value={`${summary.avgDailyDistance.totalDistance} km`} />
            <SummaryRow icon={<PlaceIcon fontSize="small" />} label="Top Location" value={summary.mostFrequentLocation.name} />
            <SummaryRow icon={<TimelineIcon fontSize="small" />} label="Device Uptime" value={summary.deviceUptime.display} />
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary" align="center" py={2}>No summary data available.</Typography>
        )}
      </Paper>

      <Paper elevation={0} sx={{ p: 3, borderRadius: '16px', border: '1px solid rgba(0,0,0,0.04)', bgcolor: '#FAFAFA' }}>
        <Stack direction="row" alignItems="center" spacing={1} mb={2}>
          <FilterListIcon color="action" />
          <Typography variant="h6" fontWeight={700}>Filters</Typography>
        </Stack>
        <Stack spacing={2}>
          <FormControl size="small" fullWidth>
            <InputLabel>Event Type</InputLabel>
            <Select value={selectedEventType} label="Event Type" onChange={(e: SelectChangeEvent) => setSelectedEventType(e.target.value)} sx={{ borderRadius: 2, bgcolor: 'white' }}>
              <MenuItem value="All events">All Events</MenuItem>
              <MenuItem value="Vibration">Vibration / Fall</MenuItem>
              <MenuItem value="Obstacle">Obstacle</MenuItem>
              <MenuItem value="Button">Button Press</MenuItem>
            </Select>
          </FormControl>
          <FormControl size="small" fullWidth>
            <InputLabel>Device</InputLabel>
            <Select value={selectedDevice} label="Device" onChange={(e: SelectChangeEvent) => setSelectedDevice(e.target.value)} sx={{ borderRadius: 2, bgcolor: 'white' }}>
              <MenuItem value="All devices">All Devices</MenuItem>
              <MenuItem value="Cane A">Cane A</MenuItem>
              <MenuItem value="Cane B">Cane B</MenuItem>
            </Select>
          </FormControl>
          <Button variant="contained" fullWidth sx={{ borderRadius: '10px', mt: 1, textTransform: 'none', fontWeight: 600, bgcolor: IOS_BLUE, boxShadow: '0 4px 12px rgba(0, 122, 255, 0.2)', '&:hover': { bgcolor: '#005BBF' } }}>Apply Filters</Button>
        </Stack>
      </Paper>
    </Stack>
  );
};

export default HistorySidebar;
import React from "react";
import { Paper, Typography, Divider, Stack, Select, MenuItem, Button, useTheme, useMediaQuery } from "@mui/material";
import { CircularProgress, Alert } from "@mui/material";

type HistorySidebarProps = {
  summary: {
    distance: string;
    emergencies: number;
    obstacles: number;
    batteryDrain: string;
    lastSeen: string;
    battery: string;
    lastEmergency: string;
    recentEmergencies: Array<string>;
  };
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
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));

  return (
    <Stack 
      spacing={{ xs: 1.5, sm: 2 }} 
      width={{ xs: "100%", md: 300 }}
      sx={{ 
        display: 'grid',
        gridTemplateColumns: isMobile ? 'repeat(auto-fit, minmax(150px, 1fr))' : '1fr',
        gap: isMobile ? { xs: 1.5, sm: 2 } : 2
      }}
    >
      <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Typography variant="h6" sx={{ fontSize: { xs: '0.95rem', sm: '1.1rem' } }}>Quick Summary</Typography>
        <Divider sx={{ my: 1 }} />
        {loading ? (
          <CircularProgress size={20} />
        ) : error ? (
          <Alert severity="error" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{error}</Alert>
        ) : (
          <Stack spacing={0.5}>
            <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
              Last seen: {summary.lastSeen || '-'}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
              Battery: {summary.battery || '-'}
            </Typography>
            <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
              Last emergency: {summary.lastEmergency || '-'}
            </Typography>
          </Stack>
        )}
      </Paper>

      <Paper sx={{ p: { xs: 1.5, sm: 2 } }}>
        <Typography variant="h6" sx={{ fontSize: { xs: '0.95rem', sm: '1.1rem' } }}>Recent Emergencies</Typography>
        <Divider sx={{ my: 1 }} />
        {loading ? (
          <CircularProgress size={20} />
        ) : error ? (
          <Alert severity="error" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>{error}</Alert>
        ) : (
          Array.isArray(summary.recentEmergencies) && summary.recentEmergencies.length === 0 ? (
            <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
              No recent emergencies.
            </Typography>
          ) : (
            <Stack spacing={0.5}>
              {(Array.isArray(summary.recentEmergencies) ? summary.recentEmergencies : []).map((e, i) => (
                <Typography key={i} variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                  • {e}
                </Typography>
              ))}
            </Stack>
          )
        )}
      </Paper>

      <Paper sx={{ p: { xs: 1.5, sm: 2 }, gridColumn: isMobile ? 'span 1' : 'auto' }}>
        <Typography variant="h6" sx={{ fontSize: { xs: '0.95rem', sm: '1.1rem' } }}>Filters</Typography>
        <Stack spacing={{ xs: 0.75, sm: 1 }} mt={1}>
          <Select 
            value={selectedEventType} 
            size="small" 
            onChange={e => setSelectedEventType(e.target.value)}
            sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
          >
            <MenuItem value="All events">All events</MenuItem>
            <MenuItem value="Vibration">Vibration</MenuItem>
            <MenuItem value="Obstacle">Obstacle</MenuItem>
            <MenuItem value="Button">Button</MenuItem>
          </Select>
          <Select 
            value={selectedDevice} 
            size="small" 
            onChange={e => setSelectedDevice(e.target.value)}
            sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
          >
            <MenuItem value="All devices">All devices</MenuItem>
            <MenuItem value="Cane A">Cane A</MenuItem>
            <MenuItem value="Cane B">Cane B</MenuItem>
          </Select>
          <Button variant="contained" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Apply</Button>
        </Stack>
      </Paper>
    </Stack>
  );
};

export default HistorySidebar;

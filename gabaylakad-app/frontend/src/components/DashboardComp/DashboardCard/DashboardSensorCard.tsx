import React, { useState, useEffect } from 'react';
import { Scrollbar } from 'react-scrollbars-custom';
import {
  Paper,
  Stack,
  Typography,
  List,
  ListItem,
  ListItemText,
  CircularProgress,
  Box,
  ListItemIcon,
} from '@mui/material';
import SensorsIcon from '@mui/icons-material/Sensors';
import { useTheme } from '@mui/material/styles';
import SettingsInputComponentIcon from '@mui/icons-material/SettingsInputComponent';
import PhonelinkRingIcon from '@mui/icons-material/PhonelinkRing';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchSensorData = async () => {
  const res = await fetchWithAuth('/api/dashboard/sensor');
  return await res.json();
};

const DashboardSensorCard: React.FC = () => {
  const theme = useTheme();
  const [logs, setLogs] = useState<any[] | null>(null);

  useEffect(() => {
    let mounted = true;
    let lastData: any[] = [];
    const fetchAndUpdate = () => {
      fetchSensorData().then(res => {
        if (mounted) {
          const newLogs = Array.isArray(res?.data) ? res.data : (Array.isArray(res) ? res : []);
          if (newLogs.length > 0) {
            lastData = newLogs;
            setLogs(newLogs);
          } else if (lastData.length > 0) {
            setLogs(lastData);
          }
        }
      }).catch(() => {
        if (mounted && lastData.length > 0) {
          setLogs(lastData);
        }
      });
    };
    fetchAndUpdate();
    const interval = setInterval(fetchAndUpdate, 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  // Render log item for new smart cane sensor events
  const renderLogItem = (log: any, idx: number) => {
    const timestamp = log.timestamp ?? '';
    let primary = '';
    let secondary = '';
    let icon = null;
  let borderColor: string = theme.palette.info.main; // Default info color
    switch (log.event_type) {
      case 'obstacle':
        primary = `Obstacle detected (${log.direction ?? '?'})`;
        secondary = `Distance: ${log.distance ?? '?'} cm`;
        icon = <SettingsInputComponentIcon sx={{ color: theme.palette.warning.main }} />;
        borderColor = theme.palette.warning.main;
        break;
      case 'button_press':
        primary = `Button Pressed: ${log.button ?? '?'}`;
        icon = <TouchAppIcon sx={{ color: theme.palette.secondary.main }} />;
        borderColor = theme.palette.secondary.main;
        break;
      case 'vibration':
        primary = `Vibration`;
        secondary = `Pattern: ${log.pattern ?? '?'} | Duration: ${log.duration_ms ?? '?'} ms`;
        icon = <PhonelinkRingIcon sx={{ color: theme.palette.text.secondary }} />;
        borderColor = theme.palette.text.secondary;
        break;
      case 'gsm_status':
        primary = `GSM Status`;
        secondary = `Signal: ${log.signal_strength ?? '?'} | Connected: ${log.connected ? 'Yes' : 'No'}`;
        icon = <SignalCellularAltIcon sx={{ color: theme.palette.info.main }} />;
        borderColor = theme.palette.info.main;
        break;
      default:
        // Optionally skip unknown events
        return null;
    }
    return (
      <ListItem
        key={idx}
        sx={{
          bgcolor: 'background.default',
          borderRadius: 2,
          mb: 1.5,
          boxShadow: 1,
          borderLeft: `4px solid ${borderColor}`,
        }}
      >
        <ListItemIcon sx={{ minWidth: 40 }}>{icon}</ListItemIcon>
        <ListItemText
          primary={<Typography variant="body1" fontWeight="600">{primary}</Typography>}
          secondary={secondary}
        />
        <Typography variant="caption" color="text.secondary" sx={{ ml: 2 }}>
          {timestamp}
        </Typography>
      </ListItem>
    );
  };

  // Only show relevant smart cane sensor events
  const relevantEvents = ['obstacle', 'button_press', 'vibration', 'gsm_status'];
  const filteredLogs = Array.isArray(logs)
    ? logs.filter(log => relevantEvents.includes(log.event_type))
    : [];

  // Detect mobile
  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 600;

  // Mobile: maxHeight + overflowY
  if (isMobile) {
    const enableScroll = filteredLogs && filteredLogs.length > 5;
    const logCardHeight = 72;
    const maxHeight = enableScroll ? `${logCardHeight * 5 + 10}px` : 'none';
    return (
      <Paper elevation={2} sx={{ p: 2, borderRadius: 3, width: '100%', mt: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 2 }}>
          <SensorsIcon color="secondary" sx={{ fontSize: '1.7rem' }} />
          <Typography variant="h6" fontWeight="600" color="text.secondary">
            Sensor Log
          </Typography>
        </Stack>
        <Box
          sx={{
            width: '100%',
            minHeight: 90,
            maxHeight: maxHeight,
            overflowY: enableScroll ? 'auto' : 'visible',
            position: 'relative',
            transition: 'max-height 0.2s',
          }}
        >
          {logs === null ? (
            <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 90 }}>
              <CircularProgress />
            </Stack>
          ) : filteredLogs.length > 0 ? (
            <List sx={{ p: 0 }}>
              {filteredLogs.map(renderLogItem)}
            </List>
          ) : (
            <Typography variant="body2" color="text.secondary" fontStyle="italic" textAlign="center" sx={{ p: 2 }}>
              No sensor data available
            </Typography>
          )}
        </Box>
      </Paper>
    );
  }

  // Desktop: Scrollbar effect
  return (
    <Paper
      elevation={2}
      sx={{
        p: 2,
        borderRadius: 3,
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: 2 }}>
        <Stack direction="row" spacing={1.5} alignItems="center">
          <SensorsIcon color="secondary" sx={{ fontSize: '1.7rem' }} />
          <Typography variant="h6" fontWeight="600" color="text.secondary">
            Sensor Log
          </Typography>
        </Stack>
      </Stack>
      <Scrollbar style={{ width: '100%', flex: 1, minHeight: 90, position: 'relative' }}>
        {logs === null ? (
          <Stack alignItems="center" justifyContent="center" sx={{ minHeight: 90 }}>
            <CircularProgress />
          </Stack>
        ) : filteredLogs.length > 0 ? (
          <List sx={{ p: 0 }}>
            {filteredLogs.map(renderLogItem)}
          </List>
        ) : (
          <Typography variant="body2" color="text.secondary" fontStyle="italic" textAlign="center" sx={{ p: 2 }}>
            No sensor data available
          </Typography>
        )}
      </Scrollbar>
    </Paper>
  );
};

export default DashboardSensorCard;
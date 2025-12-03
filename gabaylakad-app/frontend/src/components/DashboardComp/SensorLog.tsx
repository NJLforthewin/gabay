import React from 'react';
import {
  Paper,
  Typography,
  List,
  ListItem,
  ListItemText,
  Box,
  ListItemIcon,
  Skeleton,
  useTheme,
  alpha,
} from '@mui/material';
import { useLanguage } from '../../context/LanguageContext';
import FavoriteIcon from '@mui/icons-material/Favorite';
import { Scrollbar } from 'react-scrollbars-custom';

interface SensorLogProps {
  logs: any[];
  loading: boolean;
}

const SensorLog: React.FC<SensorLogProps> = ({ logs, loading }) => {
  const { t } = useLanguage();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  // Skeleton List (matching Recent Activity shimmer)
  const LogSkeleton = () => (
    <List>
      {[1, 2, 3, 4, 5].map((i) => (
        <ListItem key={i} sx={{ mb: 1.5, p: 0 }}>
           <Skeleton variant="circular" width={40} height={40} sx={{ mr: 2 }} />
           <Box flex={1}>
             <Skeleton variant="text" width="50%" height={24} />
             <Skeleton variant="text" width="50%" height={20} />
           </Box>
        </ListItem>
      ))}
    </List>
  );
  
  // Render log item for new smart cane sensor events
  const renderLogItem = (log: any, idx: number) => {
    const timestamp = log.timestamp ?? '';
    let primary = '';
    let secondary = '';
    let icon = null;
    switch (log.event_type) {
      case 'obstacle':
        primary = `Obstacle detected (${log.direction ?? '?'})`;
        secondary = `Distance: ${log.distance ?? '?'} cm`;
        icon = <FavoriteIcon color="primary" />;
        break;
      case 'button_press':
        primary = `Button Pressed: ${log.button ?? '?'}`;
        icon = <FavoriteIcon color="primary" />;
        break;
      case 'vibration':
        primary = `Vibration`;
        secondary = `Pattern: ${log.pattern ?? '?'} | Duration: ${log.duration_ms ?? '?'} ms`;
        icon = <FavoriteIcon color="primary" />;
        break;
      case 'gsm_status':
        primary = `GSM Status`;
        secondary = `Signal: ${log.signal_strength ?? '?'} | Connected: ${log.connected ? 'Yes' : 'No'}`;
        icon = <FavoriteIcon color="primary" />;
        break;
      default:
        primary = log.event_type || 'Unknown Event';
        icon = <FavoriteIcon color="primary" />;
    }
    return (
      <ListItem
        key={idx}
        sx={{
          bgcolor: 'background.default',
          borderRadius: 2,
          mb: 1.5,
          boxShadow: 1,
          borderLeft: '4px solid',
          borderColor: 'primary.main',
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

  return (
    <Paper elevation={3} sx={{ p: 3, borderRadius: 3, width: '100%', mt: 2, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Typography variant="h6" component="h2" sx={{ mb: 2, fontWeight: 'bold' }}>
        {t('common.sensorLog')}
      </Typography>
      <Scrollbar style={{ width: '100%', flex: 1, height: '100%', position: 'relative' }}>
        {loading ? (
          <LogSkeleton />
        ) : filteredLogs.length > 0 ? (
          <List sx={{ p: 0 }}>
            {filteredLogs.map(renderLogItem)}
          </List>
        ) : (
          <Typography variant="body2" color="text.secondary" fontStyle="italic" textAlign="center" sx={{ p: 2 }}>
            {t('common.noSensorDataAvailable')}
          </Typography>
        )}
      </Scrollbar>
    </Paper>
  );
};

export default SensorLog;

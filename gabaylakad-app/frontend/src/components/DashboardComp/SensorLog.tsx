import React from 'react';
import {
  Paper,
  Typography,
  Box,
  Skeleton,
  useTheme,
  alpha,
  Chip,
  Card,
  CardContent,
} from '@mui/material';
import { useLanguage } from '../../context/LanguageContext';
import { Scrollbar } from 'react-scrollbars-custom';
import {
  Warning as ObstacleIcon,
  PhoneInTalk as SignalIcon,
  Vibration as VibrationIcon,
  TouchApp as ButtonIcon,
} from '@mui/icons-material';

interface SensorLogProps {
  logs: any[];
  loading: boolean;
}

const SensorLog: React.FC<SensorLogProps> = ({ logs, loading }) => {
  const { t } = useLanguage();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  // Render log item for new smart cane sensor events
  const renderLogItem = (log: any, idx: number) => {
    const timestamp = log.timestamp ?? '';
    const formattedTime = timestamp ? new Date(timestamp).toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit', 
      second: '2-digit',
      hour12: true 
    }) : 'N/A';
    const formattedDate = timestamp ? new Date(timestamp).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric'
    }) : 'N/A';

    let eventConfig: any = {
      icon: null,
      iconBg: '#E3F2FD',
      iconColor: '#1976D2',
      title: '',
      details: [],
      chipColor: 'info',
      severity: 'normal',
    };

    switch (log.event_type) {
      case 'obstacle': {
        const distance = log.distance ?? 0;
        const severity = log.severity || 'normal';
        const direction = log.direction || '?';
        
        let severityColor = '#4CAF50'; // normal - green
        let chipColor = 'success';
        if (severity === 'high' || severity === 'critical') {
          severityColor = '#F44336'; // red
          chipColor = 'error';
        } else if (severity === 'medium') {
          severityColor = '#FF9800'; // orange
          chipColor = 'warning';
        }

        eventConfig = {
          icon: ObstacleIcon,
          iconBg: alpha(severityColor, 0.1),
          iconColor: severityColor,
          title: `🚧 Obstacle Detected`,
          details: [
            { label: 'Distance', value: `${distance} cm`, icon: '📏' },
            { label: 'Direction', value: direction.toUpperCase(), icon: '🧭' },
            { label: 'Severity', value: severity.toUpperCase(), icon: '⚠️' },
          ],
          chipColor: chipColor,
          severity: severity,
        };
        break;
      }
      case 'button_press': {
        const button = log.button ?? 'Unknown';
        eventConfig = {
          icon: ButtonIcon,
          iconBg: '#F3E5F5',
          iconColor: '#9C27B0',
          title: `📱 Button Pressed`,
          details: [
            { label: 'Button', value: button.toUpperCase(), icon: '🔘' },
          ],
          chipColor: 'secondary',
        };
        break;
      }
      case 'vibration': {
        const pattern = log.pattern ?? '?';
        const duration = log.duration_ms ?? '?';
        eventConfig = {
          icon: VibrationIcon,
          iconBg: '#FCE4EC',
          iconColor: '#E91E63',
          title: `📳 Vibration Alert`,
          details: [
            { label: 'Pattern', value: `${pattern}`, icon: '〰️' },
            { label: 'Duration', value: `${duration} ms`, icon: '⏱️' },
          ],
          chipColor: 'secondary',
        };
        break;
      }
      case 'gsm_status': {
        const signal = log.signal_strength ?? 0;
        const connected = log.connected ?? false;
        const signalColor = signal > 20 ? '#4CAF50' : signal > 10 ? '#FF9800' : '#F44336';
        eventConfig = {
          icon: SignalIcon,
          iconBg: alpha(signalColor, 0.1),
          iconColor: signalColor,
          title: `📡 ${connected ? 'GSM Connected' : 'GSM Disconnected'}`,
          details: [
            { label: 'Signal', value: `${signal}/31`, icon: '📶' },
            { label: 'Status', value: connected ? 'CONNECTED' : 'DISCONNECTED', icon: connected ? '✅' : '❌' },
          ],
          chipColor: connected ? 'success' : 'error',
        };
        break;
      }
      default:
        eventConfig = {
          icon: null,
          iconBg: '#EEEEEE',
          iconColor: '#666666',
          title: log.event_type || 'Unknown Event',
          details: [],
          chipColor: 'default',
        };
    }

    const IconComponent = eventConfig.icon;

    return (
      <Card
        key={idx}
        sx={{
          mb: 1.5,
          background: `linear-gradient(135deg, ${isDark ? alpha('#ffffff', 0.05) : alpha('#ffffff', 0.8)} 0%, ${isDark ? 'transparent' : alpha('#f5f5f5', 0.5)} 100%)`,
          border: `1px solid ${isDark ? alpha('#ffffff', 0.1) : alpha('#000000', 0.08)}`,
          borderRadius: 2,
          transition: 'all 0.3s ease',
          '&:hover': {
            boxShadow: theme.shadows[4],
            transform: 'translateY(-2px)',
          },
          overflow: 'hidden',
        }}
      >
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          {/* Header with Icon, Title, and Time */}
          <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', mb: 1.5 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', flex: 1, gap: 1.5 }}>
              {/* Icon Circle */}
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: '50%',
                  bgcolor: eventConfig.iconBg,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }}
              >
                {IconComponent && (
                  <IconComponent sx={{ color: eventConfig.iconColor, fontSize: 24 }} />
                )}
              </Box>

              {/* Title and Status */}
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Typography
                  variant="subtitle2"
                  sx={{
                    fontWeight: 700,
                    fontSize: '0.95rem',
                    color: isDark ? '#fff' : '#333',
                    mb: 0.5,
                  }}
                >
                  {eventConfig.title}
                </Typography>
                <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
                  <Chip
                    label={eventConfig.severity || 'Event'}
                    size="small"
                    color={eventConfig.chipColor as any}
                    variant="filled"
                    sx={{ height: 20, fontSize: '0.7rem', fontWeight: 600 }}
                  />
                </Box>
              </Box>
            </Box>

            {/* Time Badge */}
            <Box
              sx={{
                textAlign: 'right',
                ml: 1,
                flexShrink: 0,
              }}
            >
              <Typography variant="caption" sx={{ fontWeight: 600, display: 'block', color: isDark ? '#aaa' : '#666' }}>
                {formattedTime}
              </Typography>
              <Typography variant="caption" sx={{ color: isDark ? '#999' : '#999', fontSize: '0.7rem' }}>
                {formattedDate}
              </Typography>
            </Box>
          </Box>

          {/* Details Grid */}
          {eventConfig.details.length > 0 && (
            <Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 1, mt: 1 }}>
              {eventConfig.details.map((detail: any, i: number) => (
                <Box
                  key={i}
                  sx={{
                    p: 1,
                    borderRadius: 1.5,
                    bgcolor: isDark ? alpha('#ffffff', 0.05) : alpha('#000000', 0.02),
                    border: `1px solid ${isDark ? alpha('#ffffff', 0.08) : alpha('#000000', 0.05)}`,
                  }}
                >
                  <Typography variant="caption" sx={{ color: isDark ? '#aaa' : '#666', fontSize: '0.75rem', display: 'block', mb: 0.25 }}>
                    {detail.label}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      fontWeight: 600,
                      color: isDark ? '#fff' : '#333',
                      fontSize: '0.9rem',
                    }}
                  >
                    {detail.icon} {detail.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          )}
        </CardContent>
      </Card>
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
          <Box sx={{ p: 1 }}>
            {[1, 2, 3, 4, 5].map((i) => (
              <Skeleton key={i} variant="rounded" height={120} sx={{ mb: 1.5 }} />
            ))}
          </Box>
        ) : filteredLogs.length > 0 ? (
          <Box sx={{ p: 0 }}>
            {filteredLogs.map(renderLogItem)}
          </Box>
        ) : (
          <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', p: 4, minHeight: 200 }}>
            <Typography variant="body2" color="text.secondary" fontStyle="italic" textAlign="center">
              {t('common.noSensorDataAvailable')}
            </Typography>
          </Box>
        )}
      </Scrollbar>
    </Paper>
  );
};

export default SensorLog;

import React from 'react';
import { IconButton, Menu, Box, Typography, Badge, Divider, Button, useTheme, useMediaQuery } from '@mui/material';
import NotificationsIcon from '@mui/icons-material/Notifications';
import { useNavigate } from 'react-router-dom';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';

export interface EmergencyAlert {
  alert_id?: number;
  alert_type?: string;
  status?: string;
  trigger_type?: string;
  timestamp?: string;
  is_resolved?: boolean | number;
}

interface NotificationBellProps {
  alerts: EmergencyAlert[];
  loading: boolean;
  onBellClick: (event: React.MouseEvent<HTMLElement>) => void;
  anchorEl: null | HTMLElement;
  open: boolean;
  onMenuClose: () => void;
  unreadCount?: number;
  onMarkAsRead?: (alertId?: number) => void;
  iconColor?: string;
}

const NotificationBell: React.FC<NotificationBellProps> = ({
  alerts,
  loading,
  onBellClick,
  anchorEl,
  open,
  onMenuClose,
  unreadCount = 0,
  onMarkAsRead,
  iconColor,
}) => {
  const navigate = useNavigate();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

  const handleViewAll = () => {
    onMenuClose();
    navigate('/history', { state: { tab: 1 } });
  };

  const handleMarkAsRead = (alertId?: number) => {
    if (onMarkAsRead) {
      onMarkAsRead(alertId);
    }
  };

  return (
    <>
      <Badge badgeContent={unreadCount} color="error" overlap="circular">
        <IconButton 
          color="inherit" 
          onClick={onBellClick} 
          sx={{ position: 'relative', ...(iconColor && { color: iconColor }) }}
          aria-label="notifications"
        >
          <NotificationsIcon />
        </IconButton>
      </Badge>
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={onMenuClose}
        PaperProps={{
          sx: {
            mt: 1.5,
            width: { xs: 'calc(100vw - 32px)', sm: 350, md: 380 },
            maxWidth: 380,
            borderRadius: 2,
            bgcolor: 'background.paper',
            boxShadow: 3,
            p: 0,
          },
        }}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
        transformOrigin={{ vertical: 'top', horizontal: 'right' }}
      >
        <Box sx={{ maxHeight: 600, display: 'flex', flexDirection: 'column' }}>
          {/* Header */}
          <Box sx={{ px: 2, py: 1.5 }}>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1 }}>
              <Typography variant="h6" fontWeight={600} color="error.main">
                Emergency Alerts
              </Typography>
              {unreadCount > 0 && (
                <Badge badgeContent={unreadCount} color="error" />
              )}
            </Box>
          </Box>

          <Divider sx={{ m: 0 }} />

          {/* Content */}
          <Box sx={{ overflowY: 'auto', flex: 1, px: 2, py: 1.5 }}>
            {loading ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                Loading alerts...
              </Typography>
            ) : alerts.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center', py: 3 }}>
                No emergency alerts
              </Typography>
            ) : (
              <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                {alerts.slice(0, 10).map((alert, idx) => (
                  <Box
                    key={alert.alert_id ?? idx}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      bgcolor: alert.is_resolved ? 'success.light' : 'error.light',
                      border: `1px solid ${alert.is_resolved ? theme.palette.success.main : theme.palette.error.main}`,
                      transition: 'all 0.3s ease',
                      '&:hover': {
                        boxShadow: 2,
                        transform: 'translateY(-2px)',
                      },
                    }}
                  >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 1 }}>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography 
                          variant="body2" 
                          fontWeight={600} 
                          color={alert.is_resolved ? 'success.main' : 'error.main'}
                          sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                        >
                          {alert.alert_type ?? alert.status ?? 'Emergency'}
                        </Typography>
                        {alert.trigger_type && (
                          <Typography 
                            variant="caption" 
                            color="text.secondary"
                            sx={{ display: 'block', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
                          >
                            Trigger: {alert.trigger_type}
                          </Typography>
                        )}
                        <Typography 
                          variant="caption" 
                          color="text.secondary" 
                          sx={{ display: 'block', fontSize: { xs: '0.65rem', sm: '0.75rem' } }}
                        >
                          {alert.timestamp ? new Date(alert.timestamp).toLocaleString() : ''}
                        </Typography>
                      </Box>
                      {alert.is_resolved && (
                        <CheckCircleIcon sx={{ color: 'success.main', fontSize: '1.2rem', mt: 0.5, flexShrink: 0 }} />
                      )}
                    </Box>
                  </Box>
                ))}
              </Box>
            )}
          </Box>

          <Divider sx={{ m: 0 }} />

          {/* Footer */}
          <Box sx={{ px: 2, py: 1.5, display: 'flex', gap: 1 }}>
            <Button
              size="small"
              fullWidth
              variant="outlined"
              onClick={handleViewAll}
              endIcon={<ArrowForwardIcon sx={{ fontSize: '1rem' }} />}
              sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
            >
              View All
            </Button>
            {unreadCount > 0 && (
              <Button
                size="small"
                fullWidth
                variant="contained"
                onClick={() => handleMarkAsRead()}
                sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}
              >
                Mark Read
              </Button>
            )}
          </Box>
        </Box>
      </Menu>
    </>
  );
};

export default NotificationBell;

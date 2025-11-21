import React from 'react';
import { 
  IconButton, Menu, Box, Typography, Badge, Button, 
  useTheme, useMediaQuery, Avatar, Stack, alpha 
} from '@mui/material';
import { useNavigate } from 'react-router-dom';

// Icons
import NotificationsNoneRoundedIcon from '@mui/icons-material/NotificationsNoneRounded';
import NotificationsActiveRoundedIcon from '@mui/icons-material/NotificationsActiveRounded';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ArrowForwardRoundedIcon from '@mui/icons-material/ArrowForwardRounded';
import DoneAllRoundedIcon from '@mui/icons-material/DoneAllRounded';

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
  const isDark = theme.palette.mode === 'dark';

  // iOS Colors
  const IOS_RED = '#FF3B30';
  const IOS_GREEN = '#34C759';
  const IOS_BLUE = '#007AFF';

  const handleViewAll = () => {
    onMenuClose();
    navigate('/history', { state: { tab: 1 } });
  };

  const handleMarkAsRead = () => {
    if (onMarkAsRead) {
      onMarkAsRead(); // Mark all
    }
  };

  // Format time to look like iOS (e.g., "10:42 AM" or "Yesterday")
  const formatTime = (timestamp?: string) => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  return (
    <>
      {/* Bell Icon */}
      <IconButton 
        onClick={onBellClick} 
        sx={{ 
          width: 40, height: 40,
          color: iconColor || (isDark ? '#FFF' : '#000'),
          transition: 'transform 0.2s',
          '&:active': { transform: 'scale(0.92)' }
        }}
      >
        <Badge 
          badgeContent={unreadCount} 
          sx={{ 
            '& .MuiBadge-badge': { 
              bgcolor: IOS_RED, 
              color: 'white', 
              fontWeight: 700,
              boxShadow: `0 0 0 2px ${isDark ? '#000' : '#FFF'}`
            } 
          }}
        >
          {unreadCount > 0 ? <NotificationsActiveRoundedIcon /> : <NotificationsNoneRoundedIcon />}
        </Badge>
      </IconButton>

      {/* Dropdown Menu */}
      <Menu
        anchorEl={anchorEl}
        open={open}
        onClose={onMenuClose}
        disableScrollLock
        PaperProps={{
          elevation: 0,
          sx: {
            mt: 1.5,
            width: { xs: 'calc(100vw - 24px)', sm: 360 },
            maxWidth: 360,
            borderRadius: '24px',
            bgcolor: isDark ? '#1C1C1E' : '#FFFFFF', // iOS Card Background
            boxShadow: '0 12px 40px rgba(0,0,0,0.15)',
            border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
            overflow: 'hidden'
          },
        }}
        transformOrigin={{ horizontal: 'right', vertical: 'top' }}
        anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
      >
        {/* Header */}
        <Box sx={{ 
          px: 2.5, py: 2, 
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)'}`,
          bgcolor: isDark ? alpha('#000', 0.2) : alpha('#F2F2F7', 0.5),
          backdropFilter: 'blur(10px)'
        }}>
          <Typography variant="h6" fontWeight={800} sx={{ letterSpacing: '-0.5px' }}>
            Notifications
          </Typography>
          {unreadCount > 0 && (
            <Button 
              size="small" 
              onClick={() => handleMarkAsRead()}
              startIcon={<DoneAllRoundedIcon sx={{ fontSize: 16 }} />}
              sx={{ 
                textTransform: 'none', 
                color: IOS_BLUE, 
                fontSize: '0.85rem', 
                fontWeight: 600,
                bgcolor: alpha(IOS_BLUE, 0.1),
                borderRadius: '12px',
                px: 1.5,
                '&:hover': { bgcolor: alpha(IOS_BLUE, 0.2) }
              }}
            >
              Mark read
            </Button>
          )}
        </Box>

        {/* Content List */}
        <Box sx={{ maxHeight: 400, overflowY: 'auto' }}>
          {loading ? (
            <Box py={4} textAlign="center">
              <Typography variant="body2" color="text.secondary">Updating...</Typography>
            </Box>
          ) : alerts.length === 0 ? (
            <Box py={6} textAlign="center" px={3}>
              <Box sx={{ 
                width: 48, height: 48, borderRadius: '50%', mx: 'auto', mb: 1.5,
                bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <NotificationsNoneRoundedIcon sx={{ color: 'text.disabled' }} />
              </Box>
              <Typography variant="body2" color="text.secondary">No new notifications</Typography>
            </Box>
          ) : (
            alerts.slice(0, 8).map((alert, idx) => {
              const isResolved = alert.is_resolved;
              const color = isResolved ? IOS_GREEN : IOS_RED;
              const Icon = isResolved ? CheckCircleRoundedIcon : WarningRoundedIcon;

              return (
                <Box
                  key={alert.alert_id ?? idx}
                  onClick={handleViewAll}
                  sx={{
                    display: 'flex',
                    p: 2,
                    cursor: 'pointer',
                    borderBottom: `1px solid ${isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)'}`,
                    transition: 'background-color 0.2s',
                    '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.05)' : '#F9F9F9' }
                  }}
                >
                  {/* Icon Squircle */}
                  <Avatar
                    variant="rounded"
                    sx={{
                      width: 42, height: 42,
                      borderRadius: '12px',
                      bgcolor: alpha(color, 0.15),
                      color: color,
                      mr: 2
                    }}
                  >
                    <Icon fontSize="small" />
                  </Avatar>

                  {/* Text Content */}
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Box display="flex" justifyContent="space-between" alignItems="baseline" mb={0.5}>
                      <Typography variant="body2" fontWeight={700} sx={{ color: isDark ? '#FFF' : '#1C1C1E' }}>
                        {alert.alert_type ?? 'System Alert'}
                      </Typography>
                      <Typography variant="caption" sx={{ color: '#8E8E93', fontSize: '0.75rem' }}>
                        {formatTime(alert.timestamp)}
                      </Typography>
                    </Box>
                    
                    <Typography variant="caption" sx={{ color: isDark ? '#AEAEB2' : '#3C3C43', display: 'block', lineHeight: 1.3 }}>
                      {alert.trigger_type 
                        ? `Triggered by ${alert.trigger_type}` 
                        : isResolved ? 'Issue has been resolved.' : 'Attention required.'
                      }
                    </Typography>
                  </Box>
                </Box>
              );
            })
          )}
        </Box>

        {/* Footer */}
        <Box sx={{ p: 2, pt: 1.5, bgcolor: isDark ? '#1C1C1E' : '#FFFFFF' }}>
          <Button
            fullWidth
            variant="contained"
            onClick={handleViewAll}
            endIcon={<ArrowForwardRoundedIcon sx={{ fontSize: 16 }} />}
            sx={{
              borderRadius: '14px',
              textTransform: 'none',
              fontWeight: 700,
              fontSize: '0.95rem',
              bgcolor: isDark ? '#3A3A3C' : '#F2F2F7',
              color: isDark ? '#FFF' : '#1C1C1E',
              boxShadow: 'none',
              py: 1.2,
              '&:hover': {
                bgcolor: isDark ? '#48484A' : '#E5E5EA',
                boxShadow: 'none'
              }
            }}
          >
            View History
          </Button>
        </Box>
      </Menu>
    </>
  );
};

export default NotificationBell;
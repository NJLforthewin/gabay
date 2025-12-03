import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  AppBar, Toolbar, Box, Typography, IconButton, Avatar, Menu, MenuItem, 
  Divider, ListItemIcon, ListItemText, alpha, useTheme, Button
} from '@mui/material';
import useScrollTrigger from '@mui/material/useScrollTrigger';
import HomeIcon from '@mui/icons-material/Home';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import HistoryIcon from '@mui/icons-material/History';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import LogoutIcon from '@mui/icons-material/Logout';
import LogoTitle from '../utils/LogoTitle';
import { UserContext } from '../../pages/Profile'; 
import { fetchWithAuth } from '../../utils/fetchWithAuth';
import { useLanguage } from '../../context/LanguageContext';
import ProfileDialog from '../ProfileDialog/ProfileDialog';
import NotificationBell, { EmergencyAlert } from '../DashboardComp/NotificationBell';
import { clearCachedAuth } from '../../utils/cacheLoginHelper';

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 600 : false);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 600);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}

const Header: React.FC<any> = ({ sx, onStartTour, ...otherProps }) => {
  const { t } = useLanguage();

  const NAV_TABS = [
    { key: 'dashboard', label: t('header.dashboard'), icon: <HomeIcon fontSize="small" /> },
    { key: 'history', label: t('header.history'), icon: <HistoryIcon fontSize="small" /> },
    { key: 'location', label: t('header.location'), icon: <LocationOnIcon fontSize="small" /> },
    { key: 'profile', label: t('header.profile'), icon: <AccountCircleIcon fontSize="small" /> },
  ];
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(UserContext);
  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 0,
  });
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [alertAnchorEl, setAlertAnchorEl] = useState<null | HTMLElement>(null);
  const userMenuOpen = Boolean(anchorEl);
  const alertMenuOpen = Boolean(alertAnchorEl);
  useEffect(() => {
    if (location.state?.openProfileDialog) {
      setProfileDialogOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location]);
  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);
  const handleNavigate = (path: string) => {
    handleMenuClose();
    if (path === '/profile') setProfileDialogOpen(true);
    else navigate(path);
  };
  const handleLogout = () => {
    handleMenuClose();
    console.log('[Header] Logging out user and clearing cache...');
    
    // Clear cached auth data using the helper
    clearCachedAuth();
    
    // Notify backend about logout (optional, fire and forget)
    try {
      const token = localStorage.getItem('accessToken') || sessionStorage.getItem('accessToken');
      const refreshToken = localStorage.getItem('refreshToken') || sessionStorage.getItem('refreshToken');
      if (token && refreshToken) {
        fetch(`${process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000'}/api/auth/logout`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        }).catch(() => {}); // Ignore errors
      }
    } catch (err) {
      // Ignore
    }
    
    console.log('[Header] ✓ Cache cleared - redirecting to login');
    navigate('/login');
  };
  const fetchAlerts = async () => {
    setLoadingAlerts(true);
    try {
      const res = await fetchWithAuth('/api/dashboard/emergency');
      if (!res.ok) {
        if (res.status === 404) {
          setAlerts([]); // No device - no alerts
          return;
        }
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();
      let arr = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : (data ? [data] : []);
      setAlerts(arr.slice(0, 5));
    } catch (err) {
      setAlerts([]); // On error, show no alerts
    }
    setLoadingAlerts(false);
  };

  const handleAlertBellClick = (event: React.MouseEvent<HTMLElement>) => {
    setAlertAnchorEl(event.currentTarget);
    fetchAlerts();
  };

  const getAvatarSrc = () => {
    if (user?.avatar) return user.avatar;
    const name = encodeURIComponent((user?.first_name || '') + ' ' + (user?.last_name || 'User'));
    return `${process.env.REACT_APP_AVATAR_API_URL || 'https://ui-avatars.com/api'}?name=${name}&background=007AFF&color=fff`; 
  };
  const isLocationPage = location.pathname === '/location';
  const glassStyle = {
    backgroundColor: isLocationPage ? 'transparent' : (isDark ? alpha('#1C1C1E', 0.8) : alpha('#FFFFFF', 0.8)),
    backdropFilter: isLocationPage ? 'none' : 'blur(20px)',
    borderBottom: isLocationPage ? 'none' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)'),
    boxShadow: isLocationPage ? 'none' : (trigger ? (isDark ? 'none' : '0 4px 20px rgba(0,0,0,0.03)') : 'none'),
    transition: 'all 0.3s ease',
  };

  return (
    <>
      <AppBar
        position="sticky"
        color="transparent"
        elevation={0}
        sx={{ ...glassStyle, top: 0, ...sx }}
        {...otherProps}
      >
        <Toolbar sx={{ minHeight: { xs: 56, sm: 64 }, px: { xs: 2, md: 4 } }}>
          
          <Box 
            onClick={() => navigate('/dashboard')} 
            sx={{ 
              cursor: 'pointer', 
              display: 'flex', 
              alignItems: 'center',
              transition: 'opacity 0.2s',
              '&:hover': { opacity: 0.8 }
            }}
          >
            <LogoTitle />
          </Box>

          <Box sx={{ flexGrow: 1 }} />

          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 2 } }}>
            
            {!isMobile && onStartTour && (
              <Button 
                variant="text" 
                size="small" 
                onClick={onStartTour}
                sx={{ 
                  color: isDark ? '#0A84FF' : '#007AFF', 
                  fontWeight: 600,
                  textTransform: 'none'
                }}
              >
                Start Tour
              </Button>
            )}

            <NotificationBell
              alerts={alerts}
              loading={loadingAlerts}
              onBellClick={handleAlertBellClick}
              anchorEl={alertAnchorEl}
              open={alertMenuOpen}
              onMenuClose={() => setAlertAnchorEl(null)}
              iconColor={isDark ? '#0A84FF' : '#007AFF'}
            />

            <IconButton 
              onClick={handleMenuClick} 
              size="small"
              sx={{ 
                p: 0.5,
                border: `2px solid ${isDark ? '#333' : '#F2F2F7'}`,
                transition: 'transform 0.2s',
                '&:active': { transform: 'scale(0.95)' }
              }}
            >
              <Avatar
                src={getAvatarSrc()}
                alt="User"
                sx={{ width: 32, height: 32 }}
              />
            </IconButton>
          </Box>

          <Menu
            anchorEl={anchorEl}
            open={userMenuOpen}
            onClose={handleMenuClose}
            disableScrollLock
            PaperProps={{
              elevation: 0,
              sx: {
                mt: 1.5,
                width: 260,
                borderRadius: '16px',
                bgcolor: isDark ? '#2C2C2E' : '#FFFFFF',
                boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
                overflow: 'hidden',
                '& .MuiMenuItem-root': {
                  fontSize: '0.9rem',
                  fontWeight: 500,
                  py: 1.5,
                  mx: 1,
                  borderRadius: '8px',
                  mb: 0.5,
                  '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#F2F2F7' }
                }
              }
            }}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <Box sx={{ px: 2.5, py: 2, pb: 1.5 }}>
              <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ color: isDark ? '#FFF' : '#000' }}>
                {(user?.first_name || 'User') + ' ' + (user?.last_name || '')}
              </Typography>
              <Typography variant="caption" sx={{ color: '#8E8E93' }} noWrap>
                {user?.email || 'user@email.com'}
              </Typography>
            </Box>
            
            <Divider sx={{ my: 0.5, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }} />

            {NAV_TABS.map(tab => (
              <MenuItem key={tab.key} onClick={() => handleNavigate(`/${tab.key}`)}>
                <ListItemIcon sx={{ minWidth: 36, color: isDark ? '#0A84FF' : '#007AFF' }}>
                  {tab.icon}
                </ListItemIcon>
                <ListItemText primary={tab.label} />
              </MenuItem>
            ))}

            <Divider sx={{ my: 0.5, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }} />

            <MenuItem onClick={handleLogout} sx={{ color: '#FF3B30' }}>
              <ListItemIcon sx={{ minWidth: 36, color: '#FF3B30' }}>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Log Out" />
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      <ProfileDialog 
        open={profileDialogOpen} 
        onClose={() => setProfileDialogOpen(false)} 
      />
    </>
  );
};

export default Header;
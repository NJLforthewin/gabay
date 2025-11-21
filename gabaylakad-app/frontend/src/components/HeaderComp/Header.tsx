import React, { useState, useEffect, useContext } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  AppBar, Toolbar, Box, Typography, IconButton, Avatar, Menu, MenuItem, 
  Divider, ListItemIcon, ListItemText, alpha, useTheme, Button
} from '@mui/material';
import useScrollTrigger from '@mui/material/useScrollTrigger';

// Icons
import HomeIcon from '@mui/icons-material/Home';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import HistoryIcon from '@mui/icons-material/History';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import LogoutIcon from '@mui/icons-material/Logout';
import MenuIcon from '@mui/icons-material/Menu'; // For mobile if needed

// Utils & Contexts
import LogoTitle from '../utils/LogoTitle';
import { UserContext } from '../../pages/Profile'; 
import { fetchWithAuth } from '../../utils/fetchWithAuth';
import ProfileDialog from '../ProfileDialog/ProfileDialog';
import NotificationBell, { EmergencyAlert } from '../DashboardComp/NotificationBell';

// --- CONSTANTS ---
const NAV_TABS = [
  { key: 'dashboard', label: 'Dashboard', icon: <HomeIcon fontSize="small" /> },
  { key: 'history', label: 'History', icon: <HistoryIcon fontSize="small" /> },
  { key: 'location', label: 'Location', icon: <LocationOnIcon fontSize="small" /> },
  { key: 'profile', label: 'Account', icon: <AccountCircleIcon fontSize="small" /> },
];

// --- HOOKS ---
function useIsMobile() {
  const [isMobile, setIsMobile] = useState(typeof window !== 'undefined' ? window.innerWidth <= 600 : false);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 600);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}

// --- COMPONENT ---
const Header: React.FC<any> = ({ sx, onStartTour, ...otherProps }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const isMobile = useIsMobile();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useContext(UserContext);
  
  // Scroll Trigger for Glassmorphism effect
  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 0,
  });

  // State
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const [alertAnchorEl, setAlertAnchorEl] = useState<null | HTMLElement>(null);

  const userMenuOpen = Boolean(anchorEl);
  const alertMenuOpen = Boolean(alertAnchorEl);

  // Effects
  useEffect(() => {
    if (location.state?.openProfileDialog) {
      setProfileDialogOpen(true);
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  // Handlers
  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleNavigate = (path: string) => {
    handleMenuClose();
    if (path === '/profile') setProfileDialogOpen(true);
    else navigate(path);
  };

  const handleLogout = () => {
    handleMenuClose();
    sessionStorage.clear();
    localStorage.clear();
    navigate('/login');
  };

  const fetchAlerts = async () => {
    setLoadingAlerts(true);
    try {
      const res = await fetchWithAuth('/api/dashboard/emergency');
      const data = await res.json();
      let arr = Array.isArray(data?.data) ? data.data : Array.isArray(data) ? data : (data ? [data] : []);
      setAlerts(arr.slice(0, 5));
    } catch {
      setAlerts([]);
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
    return `https://ui-avatars.com/api/?name=${name}&background=007AFF&color=fff`; 
  };

  // Check if on location page
  const isLocationPage = location.pathname === '/location';

  // --- STYLES ---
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
          
          {/* 1. LOGO */}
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

          {/* 2. ACTIONS AREA */}
          <Box sx={{ display: 'flex', alignItems: 'center', gap: { xs: 1, md: 2 } }}>
            
            {/* Desktop: Start Tour Button (Optional) */}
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

            {/* Notification Bell */}
            <NotificationBell
              alerts={alerts}
              loading={loadingAlerts}
              onBellClick={handleAlertBellClick}
              anchorEl={alertAnchorEl}
              open={alertMenuOpen}
              onMenuClose={() => setAlertAnchorEl(null)}
              iconColor={isDark ? '#0A84FF' : '#007AFF'}
            />

            {/* Profile Avatar Trigger */}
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

          {/* 3. USER MENU (iOS Context Menu Style) */}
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
                bgcolor: isDark ? '#2C2C2E' : '#FFFFFF', // iOS Menu Bg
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
            {/* User Header inside Menu */}
            <Box sx={{ px: 2.5, py: 2, pb: 1.5 }}>
              <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ color: isDark ? '#FFF' : '#000' }}>
                {(user?.first_name || 'User') + ' ' + (user?.last_name || '')}
              </Typography>
              <Typography variant="caption" sx={{ color: '#8E8E93' }} noWrap>
                {user?.email || 'user@email.com'}
              </Typography>
            </Box>
            
            <Divider sx={{ my: 0.5, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }} />

            {/* Navigation Links */}
            {NAV_TABS.map(tab => (
              <MenuItem key={tab.key} onClick={() => handleNavigate(`/${tab.key}`)}>
                <ListItemIcon sx={{ minWidth: 36, color: isDark ? '#0A84FF' : '#007AFF' }}>
                  {tab.icon}
                </ListItemIcon>
                <ListItemText primary={tab.label} />
              </MenuItem>
            ))}

            <Divider sx={{ my: 0.5, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)' }} />

            {/* Logout */}
            <MenuItem onClick={handleLogout} sx={{ color: '#FF3B30' }}>
              <ListItemIcon sx={{ minWidth: 36, color: '#FF3B30' }}>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary="Log Out" />
            </MenuItem>
          </Menu>
        </Toolbar>
      </AppBar>

      {/* Profile Dialog Component */}
      <ProfileDialog 
        open={profileDialogOpen} 
        onClose={() => setProfileDialogOpen(false)} 
      />
    </>
  );
};

export default Header;
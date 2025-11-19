import React, { useState, useEffect, useContext } from 'react';
import LogoTitle from '../utils/LogoTitle';
import { useNavigate, useLocation } from 'react-router-dom';
import { UserContext } from '../../pages/Profile'; 
import ProfileDialog from '../ProfileDialog/ProfileDialog';
import {
  AppBar,
  Toolbar,
  Box,
  Typography,
  IconButton,
  Avatar,
  Menu,
  MenuItem,
  Divider,
  ListItemIcon,
  ListItemText,
  AppBarProps,
} from '@mui/material';
import { fetchWithAuth } from '../../utils/fetchWithAuth';

import HomeIcon from '@mui/icons-material/Home';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import HistoryIcon from '@mui/icons-material/History';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import NotificationBell, { EmergencyAlert } from '../DashboardComp/NotificationBell';
import LogoutIcon from '@mui/icons-material/Logout';
import useScrollTrigger from '@mui/material/useScrollTrigger';
const navTabs = [
  { key: 'dashboard', label: 'Dashboard', icon: <HomeIcon /> },
  { key: 'profile', label: 'Account', icon: <AccountCircleIcon /> },
  { key: 'history', label: 'History', icon: <HistoryIcon /> },
  { key: 'location', label: 'Location Tracking', icon: <LocationOnIcon /> },
];

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 430);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 430);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}

const Header: React.FC<AppBarProps> = ({ sx, ...otherProps }) => {
  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const getAvatarSrc = () => {
    if (user && user.avatar) return user.avatar;
    return '/default-avatar.svg';
  };

  const handleNavigate = (path: string) => {
    handleMenuClose();
    if (path === '/profile') {
      setProfileDialogOpen(true);
    } else {
      navigate(path);
    }
  };

  const handleLogout = () => {
    handleMenuClose();
    navigate('/login');
  };

  const { user } = useContext(UserContext);
  const isMobile = useIsMobile();
  const trigger = useScrollTrigger({
    disableHysteresis: true,
    threshold: 0,
  });
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const userMenuOpen = Boolean(anchorEl);
  const navigate = useNavigate();
  const location = useLocation();
  const [profileDialogOpen, setProfileDialogOpen] = useState(false);

  // Check if we should open ProfileDialog from location state
  useEffect(() => {
    if (location.state?.openProfileDialog) {
      setProfileDialogOpen(true);
      // Clear the state so it doesn't trigger again
      window.history.replaceState({}, document.title);
    }
  }, [location]);

  const [alertAnchorEl, setAlertAnchorEl] = useState<null | HTMLElement>(null);
  const [alerts, setAlerts] = useState<EmergencyAlert[]>([]);
  const [loadingAlerts, setLoadingAlerts] = useState(false);
  const alertMenuOpen = Boolean(alertAnchorEl);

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
  const handleAlertMenuClose = () => {
    setAlertAnchorEl(null);
  };
  // Import useTheme
  const theme = (typeof window !== 'undefined') ? require('@mui/material/styles').useTheme() : undefined;
  return (
    <AppBar
      position="sticky"
      color="default"
      elevation={isMobile ? (trigger ? 4 : 1) : 1}
      sx={{
        // Responsive background for dark mode
        backgroundColor: isMobile
          ? (trigger
              ? theme?.palette.background.paper
              : theme?.palette.background.default)
          : theme?.palette.background.paper,
        top: 0,
        ...sx
      }}
      {...otherProps}
    >
      <Toolbar>
        {isMobile ? (
          // Mobile Header
          <>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Box
                component="button"
                onClick={() => navigate('/dashboard')}
                sx={{
                  p: 0,
                  m: 0,
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <LogoTitle />
              </Box>
            </Box>
            <Box sx={{ flexGrow: 1 }} />
            <NotificationBell
              alerts={alerts}
              loading={loadingAlerts}
              onBellClick={handleAlertBellClick}
              anchorEl={alertAnchorEl}
              open={alertMenuOpen}
              onMenuClose={handleAlertMenuClose}
            />
            <IconButton onClick={handleMenuClick} size="small" sx={{ ml: 1 }}>
              <Avatar
                src={getAvatarSrc()}
                alt="Avatar"
                sx={{ width: 36, height: 36 }}
              />
            </IconButton>
          </>
        ) : (
          // Desktop Header
          <>
            <Box sx={{ display: 'flex', alignItems: 'center' }}>
              <Box
                component="button"
                onClick={() => navigate('/dashboard')}
                sx={{
                  p: 0,
                  m: 0,
                  border: 'none',
                  background: 'none',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                }}
              >
                <LogoTitle />
              </Box>
            </Box>

            <Box sx={{ flexGrow: 1 }} /> {/* Spacer */}

              {/* Start Dashboard Tour Button and actions */}
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                {/*
                <Button
                  variant="contained"
                  color="primary"
                  size="small"
                  sx={{ mr: 1 }}
                  onClick={handleStartTour}
                  id="dashboard-tour-btn"
                >
                  Start Dashboard Tour
                </Button>
                */}
                <NotificationBell
                  alerts={alerts}
                  loading={loadingAlerts}
                  onBellClick={handleAlertBellClick}
                  anchorEl={alertAnchorEl}
                  open={alertMenuOpen}
                  onMenuClose={handleAlertMenuClose}
                />
                <IconButton onClick={handleMenuClick} size="small" sx={{ ml: 2 }}>
                  <Avatar
                    src={getAvatarSrc()}
                    alt="Avatar"
                    sx={{ width: 36, height: 36 }}
                  />
                </IconButton>
              </Box>
          </>
        )}

        {/* User Menu (shared by mobile and desktop) */}
        <Menu
          anchorEl={anchorEl}
          open={userMenuOpen}
          onClose={handleMenuClose}
          disableScrollLock={true}
          MenuListProps={{
            'aria-labelledby': 'user-menu-button',
          }}
          // --- Refined Positioning ---
          anchorOrigin={{
            vertical: 'bottom',
            horizontal: 'right', // Anchor point on the button
          }}
          transformOrigin={{
            vertical: 'top',
            horizontal: 'right', // Point on the menu to align with anchorOrigin
          }}
          // --- End Refined Positioning ---
          PaperProps={{
            elevation: 3,
            sx: (theme) => ({
              overflow: 'visible',
              mt: 1.5,
              width: 260,
              borderRadius: 2,
              boxShadow: 'none',
              border: 'none',
              backgroundColor: theme.palette.background.paper,
              borderColor: theme.palette.divider,
              '& .MuiAvatar-root': {
                width: 36,
                height: 36,
                ml: -0.5,
                mr: 1.5,
              },
              '&::before': {
                content: '""',
                display: 'block',
                position: 'absolute',
                top: 0,
                right: '18px',
                width: 10,
                height: 10,
                backgroundColor: theme.palette.background.paper,
                borderLeft: '1px solid',
                borderTop: '1px solid',
                borderColor: theme.palette.divider,
                transform: 'translateY(-50%) rotate(45deg)',
                zIndex: 0,
              },
            }),
          }}
        >
          {/* User Info Header */}
          <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center' }}>
            <Avatar src={getAvatarSrc()} alt="Avatar" />
            <Box sx={{ overflow: 'hidden' }}> {/* Prevent long names/emails overflowing */}
              <Typography variant="body1" fontWeight="600" noWrap>
                {(user?.first_name || '') + ' ' + (user?.last_name || '')}
              </Typography>
              <Typography variant="body2" color="text.secondary" noWrap>
                {user?.email || 'user@email.com'}
              </Typography>
            </Box>
          </Box>
          <Divider sx={{ mb: 1 }} />

           {/* Render all nav links in the menu for BOTH mobile and desktop */}
           {navTabs.map(tab => (
             <MenuItem key={tab.key} onClick={() => handleNavigate(`/${tab.key}`)}>
               <ListItemIcon>{tab.icon}</ListItemIcon>
               <ListItemText>{tab.label}</ListItemText>
             </MenuItem>
           ))}

          <Divider sx={{ my: 1 }} />

          {/* Logout Button */}
          <MenuItem onClick={handleLogout} sx={{ color: 'error.main' }}>
            <ListItemIcon>
              <LogoutIcon color="error" />
            </ListItemIcon>
            <ListItemText>Logout</ListItemText>
          </MenuItem>
        </Menu>

        {/* Profile Dialog */}
        <ProfileDialog 
          open={profileDialogOpen} 
          onClose={() => setProfileDialogOpen(false)} 
        />
      </Toolbar>
    </AppBar>
  );
};

export default Header;


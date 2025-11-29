import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useLanguage } from '../../context/LanguageContext';
import { 
  AppBar, Toolbar, Box, Typography, IconButton, Avatar, Menu, MenuItem, 
  Divider, ListItemIcon, ListItemText, Button, useTheme, alpha 
} from '@mui/material';

// Icons
import HomeIcon from '@mui/icons-material/Home';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import HistoryIcon from '@mui/icons-material/History';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import NotificationsIcon from '@mui/icons-material/Notifications';
import LogoutIcon from '@mui/icons-material/Logout';

import LogoTitle from '../utils/LogoTitle';
import { UserType } from '../../pages/Profile'; 

const NAV_TABS = [
  { key: 'dashboard', label: 'Dashboard', icon: <HomeIcon fontSize="small" /> },
  { key: 'profile', label: 'Account', icon: <AccountCircleIcon fontSize="small" /> },
  { key: 'history', label: 'History', icon: <HistoryIcon fontSize="small" /> },
  { key: 'location', label: 'Location', icon: <LocationOnIcon fontSize="small" /> },
];

interface HeaderDesktopProps {
  user: UserType | null; 
  onNavigate?: (path: string) => void;
  sx?: object;
  onStartTour?: () => void;
}

const HeaderDesktop: React.FC<HeaderDesktopProps> = ({ user, onNavigate, sx, onStartTour }) => {
  const { t } = useLanguage();
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const navigate = useNavigate();
  const location = useLocation();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const userMenuOpen = Boolean(anchorEl);

  // Check if on location page
  const isLocationPage = location.pathname === '/location';

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => setAnchorEl(event.currentTarget);
  const handleMenuClose = () => setAnchorEl(null);

  const handleNavigationClick = (key: string) => {
    const path = key === 'profile' ? '/profile' : `/${key}`;
    handleMenuClose();
    if (onNavigate) onNavigate(path);
    else navigate(path); 
  };

  const handleLogout = () => {
    handleMenuClose();
    sessionStorage.clear();
    if (onNavigate) onNavigate('/login');
    else navigate('/login'); 
  };

  const getAvatarSrc = () => {
    if (user?.avatar) return user.avatar;
    const name = encodeURIComponent((user?.first_name || '') + ' ' + (user?.last_name || 'User'));
    return `${process.env.REACT_APP_AVATAR_API_URL || 'https://ui-avatars.com/api'}?name=${name}&background=007AFF&color=fff`; 
  };

  return (
    <AppBar 
      position="fixed" 
      color="default" 
      elevation={0}
      sx={{ 
        bgcolor: isLocationPage ? 'transparent' : (isDark ? alpha('#1C1C1E', 0.8) : alpha('#FFFFFF', 0.8)),
        backdropFilter: isLocationPage ? 'none' : 'blur(20px)',
        borderBottom: isLocationPage ? 'none' : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)'),
        ...sx 
      }}
    >
      <Toolbar sx={{ minHeight: 64, px: { md: 5 } }}> 
        
        <Box sx={{ mr: 2, cursor: 'pointer' }} onClick={() => handleNavigationClick('dashboard')}>
          <LogoTitle />
        </Box>

        <Box sx={{ flexGrow: 1 }} /> 

        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          
          {onStartTour && (
            <Button
              variant="text"
              size="small"
              onClick={onStartTour}
              sx={{ color: isDark ? '#0A84FF' : '#007AFF', fontWeight: 600, textTransform: 'none' }}
            >
              {t('common.startTour')}
            </Button>
          )}

          <IconButton>
            <NotificationsIcon sx={{ color: isDark ? '#0A84FF' : '#007AFF' }} />
          </IconButton>

          <IconButton onClick={handleMenuClick} size="small">
            <Avatar
              src={getAvatarSrc()}
              alt="Avatar"
              sx={{ 
                width: 36, height: 36,
                border: `2px solid ${isDark ? '#333' : '#F2F2F7'}` 
              }} 
            />
          </IconButton>

          <Menu
            anchorEl={anchorEl}
            open={userMenuOpen}
            onClose={handleMenuClose}
            disableScrollLock
            PaperProps={{
              elevation: 0,
              sx: {
                mt: 1.5,
                width: 280,
                borderRadius: '16px',
                bgcolor: isDark ? '#2C2C2E' : '#FFFFFF',
                boxShadow: '0 10px 40px rgba(0,0,0,0.15)',
                border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
                '& .MuiMenuItem-root': {
                    fontSize: '0.9rem', fontWeight: 500, py: 1.5, mx: 1, borderRadius: '8px', mb: 0.5,
                    '&:hover': { bgcolor: isDark ? 'rgba(255,255,255,0.1)' : '#F2F2F7' }
                }
              }
            }}
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <Box sx={{ px: 2.5, py: 2 }}>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
                 <Avatar src={getAvatarSrc()} sx={{ width: 44, height: 44 }} />
                 <Box sx={{ overflow: 'hidden' }}> 
                    <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ color: isDark ? '#FFF' : '#000' }}>
                       {(user?.first_name || '') + ' ' + (user?.last_name || '')}
                    </Typography>
                    <Typography variant="caption" sx={{ color: '#8E8E93' }} noWrap>
                       {user?.email}
                    </Typography>
                 </Box>
              </Box>
            </Box>
            
            <Divider sx={{ my: 0.5 }} />
            
            {NAV_TABS.map(tab => (
              <MenuItem key={tab.key} onClick={() => handleNavigationClick(tab.key)}>
                <ListItemIcon sx={{ minWidth: 36, color: '#007AFF' }}>{tab.icon}</ListItemIcon>
                <ListItemText primary={tab.label} />
              </MenuItem>
            ))}
            
            <Divider sx={{ my: 0.5 }} />
            
            <MenuItem onClick={handleLogout} sx={{ color: '#FF3B30' }}>
              <ListItemIcon sx={{ minWidth: 36, color: '#FF3B30' }}>
                <LogoutIcon fontSize="small" />
              </ListItemIcon>
              <ListItemText primary={t('common.logOut')} />
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default HeaderDesktop;
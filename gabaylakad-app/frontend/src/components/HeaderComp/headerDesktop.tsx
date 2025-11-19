import React, { useState} from 'react';
import LogoTitle from '../utils/LogoTitle';
import { useNavigate } from 'react-router-dom';
import { UserType } from '../../pages/Profile'; 
  import { AppBar, Toolbar, Box, Typography, IconButton, Avatar, Menu, MenuItem, Divider, ListItemIcon, ListItemText, Button } from '@mui/material';
  import { useTheme } from '@mui/material/styles';
import HomeIcon from '@mui/icons-material/Home';
import AccountCircleIcon from '@mui/icons-material/AccountCircle';
import HistoryIcon from '@mui/icons-material/History';
import LocationOnIcon from '@mui/icons-material/LocationOn';
import NotificationsIcon from '@mui/icons-material/Notifications';
import LogoutIcon from '@mui/icons-material/Logout';
const navTabs = [
  { key: 'dashboard', label: 'Dashboard', icon: <HomeIcon /> },
  { key: 'profile', label: 'Account', icon: <AccountCircleIcon /> },
  { key: 'history', label: 'History', icon: <HistoryIcon /> },
  { key: 'location', label: 'Location Tracking', icon: <LocationOnIcon /> },
];

interface HeaderDesktopProps {
  user: UserType | null; 
  onNavigate?: (path: string) => void;
  sx?: object;
  onStartTour?: () => void;
}

const HeaderDesktop: React.FC<HeaderDesktopProps> = ({ user, onNavigate, sx, onStartTour }) => {
  const theme = useTheme();
  const [anchorEl, setAnchorEl] = useState<null | HTMLElement>(null);
  const userMenuOpen = Boolean(anchorEl);
  const navigate = useNavigate(); 

  const handleMenuClick = (event: React.MouseEvent<HTMLElement>) => {
    setAnchorEl(event.currentTarget);
  };

  const handleMenuClose = () => {
    setAnchorEl(null);
  };

  const handleNavigationClick = (key: string) => {
    const path = key === 'profile' ? '/profile' : `/${key}`;
    handleMenuClose();
    if (onNavigate) {
      onNavigate(path);
    } else {
      navigate(path); 
    }
  };

  const handleLogout = () => {
    handleMenuClose();
    sessionStorage.clear();
    if (onNavigate) {
      onNavigate('/login');
    } else {
      navigate('/login'); 
    }
  };

  const getAvatarSrc = () => {
    if (user?.avatar) return user.avatar;
    const name = encodeURIComponent((user?.first_name || '') + ' ' + (user?.last_name || 'User'));
    return `https://ui-avatars.com/api/?name=${name}&background=8e44ad&color=fff`; 
  };

  return (
    <AppBar 
      position="fixed" 
      color="default" 
      elevation={0}
      sx={{ 
        bgcolor: 'background.paper', 
        boxShadow: 1,
        ...sx 
      }}
    >
      <Toolbar sx={{ minHeight: { xs: 56, sm: 64 }, px: { xs: 2, sm: 3, md: 5 } }}> 
        <Box sx={{ mr: 2 }}>
          <LogoTitle />
        </Box>
        <Box sx={{ flexGrow: 1 }} /> 
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          {onStartTour && (
            <Button
              variant="contained"
              color="primary"
              size="small"
              sx={{ mr: 1 }}
              onClick={onStartTour}
            >
              Start Dashboard Tour
            </Button>
          )}
          <IconButton color="inherit">
            <NotificationsIcon />
          </IconButton>
          <IconButton onClick={handleMenuClick} size="small">
            <Avatar
              src={getAvatarSrc()}
              alt="Avatar"
              sx={{ width: 36, height: 36 }} 
            />
          </IconButton>
          <Menu
            anchorEl={anchorEl}
            open={userMenuOpen}
            onClose={handleMenuClose}
            MenuListProps={{
              'aria-labelledby': 'user-menu-button',
            }}
            PaperProps={{
              elevation: 3,
              className: 'header-dropdown-paper',
              sx: {
                overflow: 'visible',
                mt: 1.5,
                width: 280,
                borderRadius: 2,
                bgcolor: theme.palette.background.paper,
                color: theme.palette.text.primary,
                boxShadow: theme.shadows[3],
                '& .MuiAvatar-root': {
                  width: 36,
                  height: 36,
                  mr: 1.5,
                },
                '&:before': {
                  content: '""',
                  display: 'block',
                  position: 'absolute',
                  top: 0,
                  right: 14,
                  width: 10,
                  height: 10,
                  bgcolor: theme.palette.background.paper,
                  transform: 'translateY(-50%) rotate(45deg)',
                  zIndex: 0,
                },
                '& .MuiMenuItem-root': {
                  borderRadius: 2,
                  '&.Mui-selected': {
                    backgroundColor: theme.palette.action.selected,
                    color: theme.palette.text.primary,
                  },
                  '&:hover': {
                    backgroundColor: theme.palette.action.hover,
                    color: theme.palette.text.primary,
                  },
                },
              },
            }}
            disablePortal
            transformOrigin={{ horizontal: 'right', vertical: 'top' }}
            anchorOrigin={{ horizontal: 'right', vertical: 'bottom' }}
          >
            <Box sx={{ px: 2, py: 1.5, display: 'flex', alignItems: 'center' }}>
              <Avatar src={getAvatarSrc()} alt="Avatar" />
              <Box sx={{ overflow: 'hidden' }}> 
                <Typography variant="body1" fontWeight="600" noWrap>
                  {(user?.first_name || '') + ' ' + (user?.last_name || '')}
                </Typography>
                <Typography variant="body2" color="text.secondary" noWrap>
                  {user?.email || 'user@email.com'}
                </Typography>
              </Box>
            </Box>
            <Divider sx={{ mb: 1 }} />
            {navTabs.map(tab => (
              <MenuItem key={tab.key} onClick={() => handleNavigationClick(tab.key)}>
                <ListItemIcon>{tab.icon}</ListItemIcon>
                <ListItemText>{tab.label}</ListItemText>
              </MenuItem>
            ))}
            <Divider sx={{ my: 1 }} />
            <MenuItem onClick={handleLogout} sx={{ color: theme.palette.error.main }}>
              <ListItemIcon>
                <LogoutIcon color="error" />
              </ListItemIcon>
              <ListItemText>Logout</ListItemText>
            </MenuItem>
          </Menu>
        </Box>
      </Toolbar>
    </AppBar>
  );
};

export default HeaderDesktop;

import React from 'react';
import { 
    List, 
    ListItemButton, 
    ListItemIcon, 
    ListItemText, 
    Paper 
} from '@mui/material';

// Icons
import SecurityIcon from '@mui/icons-material/Security';
import NotificationsIcon from '@mui/icons-material/Notifications';
import DevicesIcon from '@mui/icons-material/Devices';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

const navItems = [
  { icon: <SecurityIcon />, label: 'Security', key: 'security' },
  { icon: <NotificationsIcon />, label: 'Notifications', key: 'notifications' },
  { icon: <DevicesIcon />, label: 'Device Management', key: 'deviceManagement' },
];

const SettingsNavigation: React.FC<{ onSelect: (key: string) => void }> = ({ onSelect }) => {
  return (
    <Paper elevation={0} sx={{ borderRadius: 0 }}>
      <List disablePadding>
        {navItems.map((item, index) => (
          <ListItemButton
            key={item.key}
            onClick={() => onSelect(item.key)}
            divider={index !== navItems.length - 1}
            sx={{ py: 1.5, px: 2 }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: 'primary.main' }}>
                {item.icon}
            </ListItemIcon>
            <ListItemText 
                primary={item.label} 
                primaryTypographyProps={{ fontWeight: 600, fontSize: '0.95rem' }}
            />
            <ChevronRightIcon color="disabled" fontSize="small" />
          </ListItemButton>
        ))}
      </List>
    </Paper>
  );
};

export default SettingsNavigation;
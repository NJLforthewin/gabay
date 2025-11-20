import React from 'react';
import { 
    List, 
    ListItemButton, 
    ListItemIcon, 
    ListItemText, 
    Paper 
} from '@mui/material';

// Icons
import KeyIcon from '@mui/icons-material/Key';
import SecurityIcon from '@mui/icons-material/Security';
import HistoryIcon from '@mui/icons-material/History';
import WarningIcon from '@mui/icons-material/Warning';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

const securityOptions = [
  { icon: <KeyIcon />, label: 'Change Password', action: 'changePassword' },
  { icon: <SecurityIcon />, label: 'Two-Factor Authentication (2FA)', action: 'setup2FA' },
  { icon: <HistoryIcon />, label: 'Login Activity', action: 'loginActivity' },
  { icon: <WarningIcon />, label: 'Security Alerts', action: 'securityAlerts' },
];

const SecuritySection: React.FC<{ onChangePassword?: () => void }> = ({ onChangePassword }) => {
  return (
    <Paper variant="outlined" sx={{ borderRadius: 2, overflow: 'hidden' }}>
      <List disablePadding>
        {securityOptions.map((option, index) => (
          <ListItemButton
            key={option.action}
            onClick={option.action === 'changePassword' && onChangePassword ? onChangePassword : undefined}
            divider={index !== securityOptions.length - 1}
            sx={{ py: 2 }}
          >
            <ListItemIcon sx={{ minWidth: 40, color: 'action.active' }}>
                {option.icon}
            </ListItemIcon>
            <ListItemText 
                primary={option.label} 
                primaryTypographyProps={{ fontWeight: 600, fontSize: '0.95rem' }}
            />
            <ChevronRightIcon color="action" fontSize="small" />
          </ListItemButton>
        ))}
      </List>
    </Paper>
  );
};

export default SecuritySection;
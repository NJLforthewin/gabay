import React, { useState, useEffect } from 'react';
import { 
  Button, 
  Typography, 
  Box, 
  Paper, // Import Paper for visual grouping
  Stack,   // Import Stack for easier spacing
  Chip,    // Import Chip for clear status
  Alert,   // Import Alert for a more prominent status
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
} from '@mui/material';

import LockResetIcon from '@mui/icons-material/LockReset';
import SecurityIcon from '@mui/icons-material/Security';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import WarningIcon from '@mui/icons-material/Warning';
import ErrorIcon from '@mui/icons-material/Error';
import { fetchWithAuth } from '../../utils/fetchWithAuth';


const SecuritySettingsPanel: React.FC = () => {
  // State for change password dialog
  const [changePwOpen, setChangePwOpen] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwError, setPwError] = useState('');
  const [pwSuccess, setPwSuccess] = useState('');
  const [pwLoading, setPwLoading] = useState(false);
  const [passwordChangedAt, setPasswordChangedAt] = useState<string | null>(null);
  const [passwordLastChangedLabel, setPasswordLastChangedLabel] = useState<string>('');
  const is2FAEnabled = false;

  // Fetch password_changed_at on mount
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
        const res = await fetchWithAuth(`${backendUrl}/api/profile`);
        if (res.ok) {
          const data = await res.json();
          setPasswordChangedAt(data.password_changed_at);
        }
      } catch (err) {
        // ignore
      }
    };
    fetchProfile();
  }, []);

  // Calculate label for password last changed
  useEffect(() => {
    if (!passwordChangedAt) {
      setPasswordLastChangedLabel('Password Last Changed: Unknown');
      return;
    }
    const changedDate = new Date(passwordChangedAt);
    const now = new Date();
    const diffMs = now.getTime() - changedDate.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);
    let label = 'Password Last Changed: ';
    if (diffDays > 0) {
      label += `${diffDays} day${diffDays > 1 ? 's' : ''} ago.`;
    } else if (diffHours > 0) {
      label += `${diffHours} hour${diffHours > 1 ? 's' : ''} ago.`;
    } else if (diffMins > 0) {
      label += `${diffMins} minute${diffMins > 1 ? 's' : ''} ago.`;
    } else {
      label += 'just now.';
    }
    setPasswordLastChangedLabel(label);
  }, [passwordChangedAt]);

  return (
    <Box sx={{ 
      width: '100%', 
      maxWidth: 800, // Constrain width for better readability on large screens
      mx: 'auto',     // Center the container
      p: { xs: 2, md: 3 } 
    }}>
      
      {/* MAIN HEADING */}
      <Stack spacing={1} sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" fontWeight="600">
          Security Settings
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your account's security controls to keep your data safe.
        </Typography>
      </Stack>
      
      {/* Use a Stack to manage the spacing between setting cards */}
      <Stack spacing={4}>

        {/* SECTION: Change Password */}
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={2}>
            {/* Section Header */}
            <Stack direction="row" spacing={1.5} alignItems="center">
              <LockResetIcon color="action" />
              <Typography variant="h6" component="h2" fontWeight="600">
                Password
              </Typography>
            </Stack>
            
            <Typography variant="body2" color="text.secondary" id="password-desc">
              Update your password regularly to protect your account. Your new password must be at least 8 characters long.
            </Typography>

            <Button 
              variant="contained" 
              color="primary" 
              sx={{ alignSelf: 'flex-start' }}
              aria-describedby="password-desc"
              onClick={() => { 
                setChangePwOpen(true); 
                setPwError(''); 
                setPwSuccess(''); 
                setCurrentPassword('');
                setNewPassword(''); 
                setConfirmPassword(''); 
              }}
            >
              Change Password
            </Button>
        {/* Change Password Dialog */}
        <Dialog open={changePwOpen} onClose={() => setChangePwOpen(false)} maxWidth="sm" fullWidth>
          <DialogTitle>Change Password</DialogTitle>
          <DialogContent sx={{ minWidth: 400 }}>
            <Stack spacing={2} sx={{ mt: 1 }}>
              <TextField
                label="Current Password"
                type="password"
                value={currentPassword}
                onChange={e => setCurrentPassword(e.target.value)}
                fullWidth
                required
              />
              <TextField
                label="New Password"
                type="password"
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                fullWidth
                required
                inputProps={{ minLength: 8 }}
              />
              <TextField
                label="Confirm Password"
                type="password"
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                fullWidth
                required
              />
              {pwError && <Alert severity="error">{pwError}</Alert>}
              {pwSuccess && <Alert severity="success">{pwSuccess}</Alert>}
            </Stack>
          </DialogContent>
          <DialogActions>
            <Button onClick={() => setChangePwOpen(false)} disabled={pwLoading}>Cancel</Button>
            <Button
              variant="contained"
              color="primary"
              disabled={pwLoading}
              onClick={async () => {
                setPwError('');
                setPwSuccess('');
                if (!currentPassword || !newPassword || !confirmPassword) {
                  setPwError('Please fill in all fields.');
                  return;
                }
                if (newPassword.length < 8) {
                  setPwError('Password must be at least 8 characters long.');
                  return;
                }
                if (newPassword !== confirmPassword) {
                  setPwError('Passwords do not match.');
                  return;
                }
                setPwLoading(true);
                try {
                  const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
                  const res = await fetchWithAuth(`${backendUrl}/api/auth/change-password`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ currentPassword, newPassword }),
                  });
                  const data = await res.json();
                  if (res.ok) {
                    setPwSuccess('Password changed successfully.');
                    setCurrentPassword('');
                    setNewPassword('');
                    setConfirmPassword('');
                    setTimeout(() => setChangePwOpen(false), 1500);
                  } else {
                    if (res.status === 401 && data.message === 'Current password is incorrect') {
                      setPwError('Current password is incorrect.');
                    } else {
                      setPwError(data.message || 'Failed to change password.');
                    }
                  }
                } catch (err) {
                  setPwError('Failed to change password.');
                }
                setPwLoading(false);
              }}
            >
              Save
            </Button>
          </DialogActions>
        </Dialog>
            
            {/* User-friendly status chip */}
            <Chip 
              icon={<CheckCircleIcon fontSize="small" />}
              label={passwordLastChangedLabel}
              color="success"
              variant="outlined"
              sx={{ alignSelf: 'flex-start', p: 1, height: 'auto', '& .MuiChip-label': { whiteSpace: 'normal' } }}
            />
          </Stack>
        </Paper>

        {/* SECTION: Two-Factor Authentication (2FA) */}
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={2}>
            {/* Section Header with Status Chip */}
            <Stack 
              direction={{ xs: 'column', sm: 'row' }} 
              spacing={{ xs: 1, sm: 2 }} 
              alignItems={{ sm: 'center' }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <SecurityIcon color="action" />
                <Typography variant="h6" component="h2" fontWeight="600">
                  Two-Factor Authentication
                </Typography>
              </Stack>
              
              {/* This chip is a much clearer status indicator */}
              <Chip
                icon={is2FAEnabled ? <CheckCircleIcon /> : <WarningIcon />}
                label={is2FAEnabled ? 'Enabled' : 'Disabled'}
                color={is2FAEnabled ? 'success' : 'warning'}
                sx={{ alignSelf: 'flex-start' }}
              />
            </Stack>

            <Typography variant="body2" color="text.secondary" id="2fa-desc">
              Adds an extra layer of protection. You'll be required to enter a unique code from your mobile device each time you log in.
            </Typography>

            <Button 
              variant="contained" 
              color={is2FAEnabled ? 'error' : 'primary'} // Use 'error' for a destructive action like 'Disable'
              sx={{ alignSelf: 'flex-start' }}
              aria-describedby="2fa-desc" // Accessibility improvement
            >
              {is2FAEnabled ? 'Disable 2FA' : 'Enable 2FA'}
            </Button>

            {/* This Alert is more prominent than the caption text */}
            {!is2FAEnabled && (
              <Alert severity="warning" variant="outlined" icon={<WarningIcon fontSize="inherit" />}>
                We strongly recommend enabling 2FA to protect your account from unauthorized access.
              </Alert>
            )}
          </Stack>
        </Paper>
        
      </Stack>
    </Box>
  );
};

export default SecuritySettingsPanel;
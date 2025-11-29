import React, { useState } from 'react';
import { 
    Paper, 
    Typography, 
    List, 
    ListItemButton, 
    ListItemIcon, 
    ListItemText, 
    Divider,
    Switch,
    Box,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    TextField,
    Button,
    Alert,
    CircularProgress,
    IconButton,
    Stack
} from '@mui/material';

// --- Icons ---
import EditIcon from '@mui/icons-material/Edit';
import DarkModeIcon from '@mui/icons-material/DarkMode';
import CloseIcon from '@mui/icons-material/Close';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import SaveIcon from '@mui/icons-material/Save';

// --- External Components ---
import LanguageSelector from './LanguageSelector'; 
import SecuritySection from './SecuritySection';
import SettingsNavigation from './SettingsNavigation';
import { fetchWithAuth } from '../../utils/fetchWithAuth';

// ==========================================
// 1. Change Password Form (Exported)
// ==========================================
export const ChangePasswordForm: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMessage(null);

    if (!currentPassword || !newPassword || !confirmPassword) {
      setMessage({ type: 'error', text: 'Please fill in all fields.' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setMessage({ type: 'error', text: 'New passwords do not match.' });
      return;
    }

    setLoading(true);
    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
      const res = await fetchWithAuth(`${backendUrl}/api/auth/change-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      
      const data = await res.json();
      
      if (res.ok) {
        setMessage({ type: 'success', text: 'Password changed successfully!' });
        setTimeout(() => {
          onClose();
        }, 1500);
      } else {
        if (res.status === 401 && data.message === 'Current password is incorrect') {
          setMessage({ type: 'error', text: 'Current password is incorrect.' });
        } else {
          setMessage({ type: 'error', text: data.message || 'Failed to change password.' });
        }
      }
    } catch (err) {
      setMessage({ type: 'error', text: 'Network error. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box component="form" onSubmit={handleSubmit} sx={{ mt: 1 }}>
      <Stack spacing={2.5}>
        {message && (
          <Alert severity={message.type} sx={{ borderRadius: 2 }}>
            {message.text}
          </Alert>
        )}
        
        <TextField
          label="Current Password"
          type="password"
          fullWidth
          value={currentPassword}
          onChange={(e) => setCurrentPassword(e.target.value)}
          disabled={loading}
          error={message?.text.includes('Current password')}
        />
        
        <TextField
          label="New Password"
          type="password"
          fullWidth
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          disabled={loading}
        />
        
        <TextField
          label="Confirm New Password"
          type="password"
          fullWidth
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          disabled={loading}
        />

        <Stack direction="row" spacing={2} justifyContent="flex-end" sx={{ mt: 2 }}>
          <Button onClick={onClose} color="inherit" disabled={loading}>
            Cancel
          </Button>
          <Button 
            type="submit" 
            variant="contained" 
            disabled={loading}
            startIcon={loading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
          >
            {loading ? 'Saving...' : 'Save Password'}
          </Button>
        </Stack>
      </Stack>
    </Box>
  );
};

// ==========================================
// 2. Main Preferences Section Component
// ==========================================

interface PreferencesSectionProps {
  setEditMode: (edit: boolean) => void;
  setMobileForm: (form: any) => void;
  profile: any;
}

const PreferencesSection: React.FC<PreferencesSectionProps> = ({ setEditMode, setMobileForm, profile }) => {
  const [showSecurityPanel, setShowSecurityPanel] = useState(false);
  const [showChangePassword, setShowChangePassword] = useState(false);

  // Handlers
  const handleEditProfile = () => {
    setEditMode(true);
    setMobileForm({
      first_name: profile?.first_name || '',
      last_name: profile?.last_name || '',
      email: profile?.email || '',
      phone: profile?.phone_number || '',
    });
  };

  const handleChangePassword = () => {
    // Close security panel if open to switch to password modal
    setShowSecurityPanel(false); 
    setShowChangePassword(true);
  };

  // Common Header Style
  const SectionHeader = ({ label }: { label: string }) => (
    <Box sx={{ px: 2.5, py: 1.5, bgcolor: '#F9FAFB', borderBottom: 1, borderColor: 'divider' }}>
      <Typography variant="caption" fontWeight="700" color="text.secondary" letterSpacing={1}>
        {label}
      </Typography>
    </Box>
  );

  return (
    <>
      {/* --- Main Mobile Settings Card --- */}
      <Paper 
        elevation={3} 
        sx={{ 
          width: '100%', 
          maxWidth: 360, 
          borderRadius: 3, 
          overflow: 'hidden',
          border: '1px solid',
          borderColor: 'divider'
        }}
      >
        
        {/* ACCOUNT SECTION */}
        <SectionHeader label="ACCOUNT" />
        <List disablePadding>
          <ListItemButton onClick={handleEditProfile} sx={{ py: 1.5 }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              <EditIcon color="action" />
            </ListItemIcon>
            <ListItemText 
              primary="Edit Profile" 
              primaryTypographyProps={{ fontWeight: 600, fontSize: '0.95rem' }} 
            />
            <ChevronRightIcon color="disabled" fontSize="small" />
          </ListItemButton>
        </List>

        {/* PREFERENCES SECTION */}
        <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
            <SectionHeader label="PREFERENCES" />
        </Box>
        
        <List disablePadding>
          {/* Language Selector Wrapper */}
          <Box sx={{ px: 2.5, py: 1 }}>
             <LanguageSelector /> 
          </Box>
          
          <Divider variant="middle" />
          
          <ListItemButton sx={{ py: 1.5 }}>
            <ListItemIcon sx={{ minWidth: 40 }}>
              <DarkModeIcon color="action" />
            </ListItemIcon>
            <ListItemText 
              primary="Dark Mode" 
              primaryTypographyProps={{ fontWeight: 600, fontSize: '0.95rem' }} 
            />
            <Switch edge="end" size="small" />
          </ListItemButton>
        </List>

        {/* SETTINGS SECTION */}
        <Box sx={{ borderTop: 1, borderColor: 'divider' }}>
            <SectionHeader label="SETTINGS" />
        </Box>

        {/* Settings Navigation */}
        <SettingsNavigation 
          onSelect={(key) => { 
            if (key === 'security') setShowSecurityPanel(true); 
          }} 
        />
      </Paper>

      {/* --- MODALS --- */}

      {/* 1. Security Panel Modal */}
      <Dialog 
        open={showSecurityPanel} 
        onClose={() => setShowSecurityPanel(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" fontWeight="700">Security</Typography>
          <IconButton onClick={() => setShowSecurityPanel(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
            {/* Pass handle change pass to Security Section */}
            <SecuritySection onChangePassword={handleChangePassword} />
        </DialogContent>
        <DialogActions sx={{ p: 2 }}>
          <Button onClick={() => setShowSecurityPanel(false)} fullWidth variant="outlined">
            Close
          </Button>
        </DialogActions>
      </Dialog>

      {/* 2. Change Password Modal */}
      <Dialog 
        open={showChangePassword} 
        onClose={() => setShowChangePassword(false)}
        fullWidth
        maxWidth="xs"
        PaperProps={{ sx: { borderRadius: 3 } }}
      >
        <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Typography variant="h6" fontWeight="700">Change Password</Typography>
          <IconButton onClick={() => setShowChangePassword(false)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
            <ChangePasswordForm onClose={() => setShowChangePassword(false)} />
        </DialogContent>
      </Dialog>

    </>
  );
};

export default PreferencesSection;
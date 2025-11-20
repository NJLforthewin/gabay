import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Avatar,
  TextField,
  IconButton,
  Alert,
  CircularProgress,
  Box,
  Badge,
  Typography,
} from '@mui/material';

import EditIcon from '@mui/icons-material/Edit';
import SaveIcon from '@mui/icons-material/Save';
import CloseIcon from '@mui/icons-material/Close';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  profile: any;
  avatar: string;
  onAvatarClick: () => void;
  isEditing: boolean;
  onEditToggle: () => void;
  form: {
    first_name: string;
    last_name: string;
    email: string;
    phone: string;
  };
  setForm: (form: ProfileModalProps['form']) => void;
  loading: boolean;
  errorMsg: string;
  onUpdate: (e: React.FormEvent, closeModal?: () => void) => Promise<void>;
  zIndex?: number;
}

const ProfileModal: React.FC<ProfileModalProps> = ({
  open,
  onClose,
  profile,
  avatar,
  onAvatarClick,
  isEditing,
  onEditToggle,
  form,
  setForm,
  loading,
  errorMsg,
  onUpdate,
  zIndex,
}) => {
  const handleFormChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setForm({ ...form, [event.target.name]: event.target.value });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdate(e, onClose);
  };

  return (
    <Dialog 
      open={open} 
      onClose={onClose} 
      fullWidth 
      maxWidth="xs" 
      sx={{ zIndex: zIndex || 1300 }}
      PaperProps={{ sx: { borderRadius: 3 } }}
    >
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
        <Typography variant="h6" fontWeight="700">
            {isEditing ? 'Edit Profile' : 'Profile'}
        </Typography>
        <IconButton onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      
      <form onSubmit={handleSubmit}>
        <DialogContent sx={{ pt: 0 }}>
          <Stack spacing={3} alignItems="center" sx={{ mt: 2 }}>
            
            {/* Avatar Section */}
            <Badge
                overlap="circular"
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                badgeContent={
                  isEditing ? (
                    <Box sx={{ bgcolor: 'primary.main', color: 'white', borderRadius: '50%', p: 0.5, border: '2px solid white', cursor: 'pointer' }}>
                        <EditIcon sx={{ fontSize: 16 }} />
                    </Box>
                  ) : null
                }
                onClick={isEditing ? onAvatarClick : undefined}
              >
                <Avatar
                  src={avatar}
                  alt="Profile"
                  sx={{ width: 100, height: 100, border: '3px solid', borderColor: 'divider', cursor: isEditing ? 'pointer' : 'default' }}
                />
            </Badge>

            {errorMsg && <Alert severity="error" sx={{ width: '100%' }}>{errorMsg}</Alert>}

            <Stack spacing={2} width="100%">
                <Stack direction="row" spacing={2}>
                    <TextField
                        label="First Name"
                        name="first_name"
                        value={isEditing ? form.first_name : profile?.first_name || ''}
                        onChange={handleFormChange}
                        fullWidth
                        disabled={!isEditing || loading}
                        variant={isEditing ? "outlined" : "filled"}
                        InputProps={{ readOnly: !isEditing }}
                    />
                    <TextField
                        label="Last Name"
                        name="last_name"
                        value={isEditing ? form.last_name : profile?.last_name || ''}
                        onChange={handleFormChange}
                        fullWidth
                        disabled={!isEditing || loading}
                        variant={isEditing ? "outlined" : "filled"}
                        InputProps={{ readOnly: !isEditing }}
                    />
                </Stack>
                <TextField
                    label="Email"
                    name="email"
                    value={isEditing ? form.email : profile?.email || ''}
                    onChange={handleFormChange}
                    fullWidth
                    disabled={!isEditing || loading}
                    variant={isEditing ? "outlined" : "filled"}
                    InputProps={{ readOnly: !isEditing }}
                />
                <TextField
                    label="Phone"
                    name="phone"
                    value={isEditing ? form.phone : profile?.phone_number || ''}
                    onChange={handleFormChange}
                    fullWidth
                    disabled={!isEditing || loading}
                    variant={isEditing ? "outlined" : "filled"}
                    InputProps={{ readOnly: !isEditing }}
                />
            </Stack>
          </Stack>
        </DialogContent>

        <DialogActions sx={{ p: 2.5, pt: 0 }}>
          {isEditing ? (
            <>
              <Button onClick={onEditToggle} disabled={loading} sx={{ color: 'text.secondary' }}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="contained"
                disabled={loading}
                startIcon={loading ? <CircularProgress size={18} color="inherit" /> : <SaveIcon />}
              >
                Save Changes
              </Button>
            </>
          ) : (
            <Button onClick={onEditToggle} variant="outlined" startIcon={<EditIcon />} fullWidth>
              Manage profile
            </Button>
          )}
        </DialogActions>
      </form>
    </Dialog>
  );
};

export default ProfileModal;
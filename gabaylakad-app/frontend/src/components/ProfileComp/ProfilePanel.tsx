import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  TextField,
  Button,
  Avatar,
  Badge,
  IconButton,
  CircularProgress,
} from '@mui/material';

import EditIcon from '@mui/icons-material/Edit';
import PersonIcon from '@mui/icons-material/Person';
import SaveIcon from '@mui/icons-material/Save';
import CancelIcon from '@mui/icons-material/Cancel';

import AvatarPicker from './AvatarPicker';

interface ProfilePanelProps {
  editFields: {
    email?: string;
    first_name?: string;
    last_name?: string;
    phone?: string;
    avatar?: string;
    serial_number?: string;
  };
  editMode: boolean;
  avatarEditMode: boolean;
  avatarPreview: string | null;
  isDirty: boolean;
  isLoading?: boolean;
  setEditMode: (mode: boolean) => void;
  setAvatarEditMode: (mode: boolean) => void;
  setAvatarPreview: (url: string | null) => void;
  handleSave: () => void;
  setEditFields: (fields: ProfilePanelProps['editFields']) => void;
}

const ProfilePanel: React.FC<ProfilePanelProps> = ({
  editFields,
  editMode,
  avatarEditMode,
  avatarPreview,
  setEditMode,
  setAvatarEditMode,
  setAvatarPreview,
  handleSave,
  setEditFields,
  isDirty,
  isLoading,
}) => {

  const handleCancelEdit = () => {
    setEditMode(false);
    setAvatarEditMode(false);
    setAvatarPreview(null);
  };

  const currentAvatar = avatarPreview !== null ? avatarPreview : editFields.avatar || '';

  return (
    <>
      <Box sx={{
        width: '100%',
        maxWidth: 800,
        mx: 'auto',
        p: { xs: 2, md: 3 }
      }}>
        
        <Stack spacing={1} sx={{ mb: 4 }}>
          <Typography variant="h4" component="h1" fontWeight="700" sx={{ letterSpacing: '-0.5px' }}>
            Account Profile
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Manage your personal information and avatar.
          </Typography>
        </Stack>

        <Stack spacing={4}>
          <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
            <Stack spacing={3} alignItems="center">
              
              {/* Header */}
              <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: '100%' }}>
                <PersonIcon color="action" />
                <Typography variant="h6" component="h2" fontWeight="600">
                  Profile Details
                </Typography>
              </Stack>

              {/* Avatar with Edit Badge */}
              <Badge
                overlap="circular"
                anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
                badgeContent={
                  editMode ? (
                    <IconButton
                      size="small"
                      onClick={() => setAvatarEditMode(true)}
                      sx={{ 
                        bgcolor: 'primary.main', 
                        color: 'white', 
                        border: '2px solid white',
                        '&:hover': { bgcolor: 'primary.dark' }
                      }}
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                  ) : null
                }
              >
                <Avatar
                  src={currentAvatar}
                  alt="Avatar"
                  sx={{ 
                    width: 100, 
                    height: 100, 
                    fontSize: '3rem',
                    border: '3px solid',
                    borderColor: 'divider' 
                  }}
                >
                  {editFields.first_name ? editFields.first_name[0] : ''}
                </Avatar>
              </Badge>

              {/* Form / View Mode */}
              {editMode ? (
                <Stack spacing={3} sx={{ width: '100%', maxWidth: 600 }}>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      label="First Name"
                      value={editFields.first_name || ''}
                      onChange={e => setEditFields({ ...editFields, first_name: e.target.value })}
                      fullWidth
                    />
                    <TextField
                      label="Last Name"
                      value={editFields.last_name || ''}
                      onChange={e => setEditFields({ ...editFields, last_name: e.target.value })}
                      fullWidth
                    />
                  </Stack>
                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                    <TextField
                      label="Email"
                      type="email"
                      value={editFields.email || ''}
                      onChange={e => setEditFields({ ...editFields, email: e.target.value })}
                      fullWidth
                    />
                    <TextField
                      label="Phone Number"
                      value={editFields.phone || ''}
                      onChange={e => setEditFields({ ...editFields, phone: e.target.value })}
                      fullWidth
                    />
                  </Stack>

                  {/* Action Buttons */}
                  <Stack direction="row" spacing={2} justifyContent="flex-end">
                    <Button
                      variant="text"
                      color="inherit"
                      onClick={handleCancelEdit}
                      startIcon={<CancelIcon />}
                      disabled={isLoading}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant="contained"
                      onClick={handleSave}
                      disabled={!isDirty || isLoading}
                      startIcon={isLoading ? <CircularProgress size={20} color="inherit" /> : <SaveIcon />}
                    >
                      {isLoading ? 'Saving...' : 'Save Changes'}
                    </Button>
                  </Stack>
                </Stack>
              ) : (
                <Stack spacing={1} alignItems="center" sx={{ width: '100%' }}>
                  <Typography variant="h5" fontWeight="700">
                    {(editFields.first_name || 'User') + ' ' + (editFields.last_name || '')}
                  </Typography>
                  <Typography variant="body1" color="text.secondary">
                    {editFields.email || 'No email set'}
                  </Typography>
                  <Typography variant="body2" color="text.disabled">
                    {editFields.phone || 'No phone set'}
                  </Typography>
                  
                  <Button
                    variant="outlined"
                    onClick={() => setEditMode(true)}
                    startIcon={<EditIcon />}
                    sx={{ mt: 2 }}
                  >
                    Manage profile
                  </Button>
                </Stack>
              )}
            </Stack>
          </Paper>
        </Stack>
      </Box>

      {/* Keeping your existing AvatarPicker logic */}
      <AvatarPicker
        open={avatarEditMode}
        defaultAvatars={[
          '/avatars/avatar1.png', '/avatars/avatar2.png', '/avatars/avatar3.png',
          '/avatars/avatar4.png', '/avatars/avatar5.png', '/avatars/avatar6.png'
        ]}
        avatarPreview={avatarPreview ?? (editFields.avatar ?? null)}
        setAvatarPreview={url => setAvatarPreview(url)}
        setShowAvatarPicker={show => { if (!show) setAvatarEditMode(false); }}
        onConfirm={() => { setAvatarEditMode(false); }}
      />
    </>
  );
};

export default ProfilePanel;
import React, { useState, useEffect, useContext } from 'react';
import {
  Box,
  Paper,
  Stack,
  Avatar,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Switch,
  Typography,
  Divider,
  IconButton,
  useTheme
} from '@mui/material';

// Icons
import ManageAccountsIcon from '@mui/icons-material/ManageAccounts';
import PersonalInjuryIcon from '@mui/icons-material/PersonalInjury';
import PhonelinkIcon from '@mui/icons-material/Phonelink';
import LanguageIcon from '@mui/icons-material/Language';
import Brightness4Icon from '@mui/icons-material/Brightness4';
import LockIcon from '@mui/icons-material/Lock';
import NotificationsIcon from '@mui/icons-material/Notifications';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';
import CloseIcon from '@mui/icons-material/Close';

// Context & Modals
import { ThemeContext } from '../context/ThemeContext';
import SecurityModal from '../components/AuthComp/SecurityModal';
import ProfileModal from '../components/ProfileComp/ProfileModal';

// --- PROPS ---
interface ProfileMobileProps {
  profile: any;
  editMode: boolean;
  mobileForm: any;
  loading: boolean;
  errorMsg: string;
  avatarPreview: string | null;
  showAvatarPicker: boolean;
  defaultAvatars: string[];
  setEditMode: (edit: boolean) => void;
  setMobileForm: (form: any) => void;
  setAvatarPreview: (url: string | null) => void;
  setShowAvatarPicker: (show: boolean) => void;
  onUpdate: (e: React.FormEvent, closeModal?: () => void) => Promise<void>;
  originalAvatar: string | null;
  fetchProfile: () => Promise<void>;
}

// --- SUB-COMPONENTS ---

// 1. Icon Squircle
const IconSquircle = ({ color, children }: { color: string, children: React.ReactNode }) => {
  const childElement = children as React.ReactElement<any>;
  return (
    <Box
      sx={{
        width: 30,
        height: 30,
        borderRadius: '7px',
        backgroundColor: color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        color: 'white',
        flexShrink: 0,
        fontSize: 18,
      }}
    >
      {React.cloneElement(childElement, { 
        style: { fontSize: '18px', ...childElement.props?.style } 
      })}
    </Box>
  );
};

// 2. Settings Row
const SettingsRow = ({ 
  icon, 
  color, 
  label, 
  onClick, 
  isToggle, 
  checked, 
  isLast,
  isDark 
}: any) => {
  // iOS Colors for Dark/Light
  const rowBg = isDark ? '#1C1C1E' : '#FFFFFF';
  const hoverBg = isDark ? '#2C2C2E' : '#F2F2F7';
  const textColor = isDark ? '#FFFFFF' : '#000000';
  const dividerColor = isDark ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.08)';

  return (
    <Box
      component={isToggle ? 'div' : Button}
      onClick={!isToggle ? onClick : undefined}
      sx={{
        width: '100%',
        display: 'flex',
        alignItems: 'center',
        p: 0,
        textTransform: 'none',
        color: textColor,
        backgroundColor: rowBg,
        textAlign: 'left',
        transition: 'background-color 0.2s',
        '&:active': { backgroundColor: !isToggle ? hoverBg : rowBg },
        '&:hover': { backgroundColor: !isToggle ? hoverBg : rowBg },
      }}
    >
      {/* Left Icon */}
      <Box sx={{ pl: 2, pr: 2, py: 1.5 }}>
        <IconSquircle color={color}>{icon}</IconSquircle>
      </Box>

      {/* Content */}
      <Box sx={{ 
        flex: 1, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'space-between',
        borderBottom: isLast ? 'none' : `1px solid ${dividerColor}`,
        py: 1.5,
        pr: 2 
      }}>
        <Typography variant="body1" sx={{ fontSize: '1rem', fontWeight: 400, color: textColor }}>
          {label}
        </Typography>

        {isToggle ? (
          <Switch 
            checked={checked} 
            onChange={onClick} 
          />
        ) : (
          <ArrowForwardIosIcon sx={{ fontSize: 14, color: isDark ? '#636366' : '#C7C7CC' }} />
        )}
      </Box>
    </Box>
  );
};

// 3. Settings Group Container
const SettingsGroup = ({ title, children, isDark }: { title?: string, children: React.ReactNode, isDark: boolean }) => (
  <Box sx={{ mb: 3 }}>
    {title && (
      <Typography 
        variant="caption" 
        sx={{ 
          pl: 2.5, 
          mb: 1, 
          display: 'block', 
          textTransform: 'uppercase', 
          color: '#8E8E93', 
          fontSize: '0.8rem',
          fontWeight: 500
        }}
      >
        {title}
      </Typography>
    )}
    <Paper 
      elevation={0}
      sx={{ 
        borderRadius: '12px', 
        overflow: 'hidden', 
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
        mx: 2,
        backgroundColor: 'transparent' // Let rows handle bg
      }}
    >
      {children}
    </Paper>
  </Box>
);

// --- MAIN COMPONENT ---

const ProfileMobile: React.FC<ProfileMobileProps> = ({
  profile,
  mobileForm,
  loading,
  errorMsg,
  avatarPreview,
  showAvatarPicker,
  defaultAvatars,
  setMobileForm,
  setAvatarPreview,
  setShowAvatarPicker,
  onUpdate,
  originalAvatar,
}) => {
  const { toggleTheme } = useContext(ThemeContext);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // Modals State
  const [showPatientModal, setShowPatientModal] = useState(false);
  const [showDeviceModal, setShowDeviceModal] = useState(false);
  const [showSecurityModal, setShowSecurityModal] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [profileEditMode, setProfileEditMode] = useState(false);

  // Avatar
  const [profileModalAvatar, setProfileModalAvatar] = useState<string | null>(null);
  useEffect(() => {
    setProfileModalAvatar(avatarPreview || profile?.avatar || defaultAvatars[0]);
  }, [avatarPreview, profile, defaultAvatars]);

  const currentAvatar = avatarPreview || profile?.avatar || defaultAvatars[0];
  const fullName = profile ? `${profile.first_name} ${profile.last_name}` : 'User';

  const handleCancelAvatar = () => {
    setShowAvatarPicker(false);
    setAvatarPreview(originalAvatar || profile?.avatar || null);
    setProfileModalAvatar(originalAvatar || profile?.avatar || null);
  };

  // --- RENDER ---

  return (
    <Box 
      sx={{ 
        height: '100vh',        // Lock height to viewport
        width: '100%',          // Lock width
        overflow: 'hidden',     // Prevent double scrolling
        bgcolor: isDark ? '#000000' : '#F2F2F7', // iOS Dark/Light Backgrounds
        display: 'flex',
        flexDirection: 'column'
      }}
    >
      {/* Scrollable Content Area */}
      <Box 
        sx={{ 
          flex: 1, 
          overflowY: 'auto',    // Internal scroll only
          overflowX: 'hidden',
          pb: 4,
          // Hide Scrollbar (Chrome/Safari/Edge)
          '&::-webkit-scrollbar': { display: 'none' },
          // Hide Scrollbar (Firefox)
          scrollbarWidth: 'none'
        }}
      >
        {/* 1. Profile Header */}
        <Stack alignItems="center" sx={{ pt: 6, pb: 4 }}>
          <Avatar
            src={currentAvatar}
            alt="Profile"
            sx={{
              width: 110,
              height: 110,
              mb: 2,
              border: isDark ? '2px solid #333' : '1px solid rgba(0,0,0,0.1)',
              boxShadow: '0 10px 30px rgba(0,0,0,0.1)'
            }}
          />
          <Typography variant="h5" fontWeight={700} sx={{ color: isDark ? '#FFF' : '#000' }}>
            {fullName}
          </Typography>
          <Typography variant="body2" sx={{ color: '#8E8E93' }}>
            {profile?.email || 'user@example.com'}
          </Typography>
        </Stack>

        {/* 2. Navigation Groups */}
        <Stack spacing={0}>
          
          {/* Group: Account */}
          <SettingsGroup title="Account" isDark={isDark}>
            <SettingsRow 
              isDark={isDark}
              label="Personal Information" 
              icon={<ManageAccountsIcon />} 
              color="#007AFF" 
              onClick={() => {
                setProfileModalAvatar(avatarPreview || profile?.avatar || defaultAvatars[0]);
                setShowProfileModal(true);
              }}
            />
            <SettingsRow 
              isDark={isDark}
              label="Patient Details" 
              icon={<PersonalInjuryIcon />} 
              color="#FF3B30" 
              onClick={() => setShowPatientModal(true)} 
            />
            <SettingsRow 
              isDark={isDark}
              label="Device Information" 
              icon={<PhonelinkIcon />} 
              color="#34C759" 
              onClick={() => setShowDeviceModal(true)} 
              isLast 
            />
          </SettingsGroup>

          {/* Group: Preferences */}
          <SettingsGroup title="Preferences" isDark={isDark}>
            <SettingsRow 
              isDark={isDark}
              label="Language" 
              icon={<LanguageIcon />} 
              color="#5856D6" 
              onClick={() => {}} 
            />
            <SettingsRow 
              isDark={isDark}
              label="Dark Mode" 
              icon={<Brightness4Icon />} 
              color={isDark ? '#FFF' : '#1C1C1E'} // Icon bg follows theme
              isToggle
              onClick={toggleTheme}
              checked={isDark}
              isLast
            />
          </SettingsGroup>

          {/* Group: System */}
          <SettingsGroup title="System" isDark={isDark}>
            <SettingsRow 
              isDark={isDark}
              label="Security & Password" 
              icon={<LockIcon />} 
              color="#8E8E93" 
              onClick={() => setShowSecurityModal(true)} 
            />
            <SettingsRow 
              isDark={isDark}
              label="Notifications" 
              icon={<NotificationsIcon />} 
              color="#FF9500" 
              onClick={() => {}} 
              isLast
            />
          </SettingsGroup>

        </Stack>
      </Box>

      {/* --- MODALS (Styled for Dark Mode) --- */}

      {/* Avatar Picker */}
      <Dialog 
        open={showAvatarPicker} 
        onClose={() => setShowAvatarPicker(false)} 
        fullWidth 
        maxWidth="xs"
        sx={{ zIndex: 10000 }}
        PaperProps={{
          sx: { 
            borderRadius: '20px', 
            m: 2,
            bgcolor: isDark ? '#1C1C1E' : '#FFF',
            color: isDark ? '#FFF' : '#000'
          }
        }}
      >
        <DialogTitle sx={{ textAlign: 'center', fontWeight: 700 }}>Choose Avatar</DialogTitle>
        <DialogContent>
          <Stack alignItems="center" spacing={3} pt={1}>
             <Avatar src={profileModalAvatar || defaultAvatars[0]} sx={{ width: 80, height: 80 }} />
             <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
               {defaultAvatars.map((url, i) => (
                 <Avatar
                   key={i}
                   src={url}
                   onClick={() => { setAvatarPreview(url); setProfileModalAvatar(url); }}
                   sx={{ 
                     width: 56, height: 56, cursor: 'pointer',
                     border: (profileModalAvatar || avatarPreview) === url ? '3px solid #007AFF' : `2px solid ${isDark ? '#333' : '#ddd'}`,
                     transition: 'all 0.2s'
                   }}
                 />
               ))}
             </Box>
          </Stack>
        </DialogContent>
        <DialogActions sx={{ p: 2, justifyContent: 'center', gap: 1 }}>
           <Button onClick={handleCancelAvatar} sx={{ color: '#FF3B30', fontWeight: 600 }}>Cancel</Button>
           <Button variant="contained" onClick={() => setShowAvatarPicker(false)} sx={{ borderRadius: '20px', bgcolor: '#007AFF' }}>Done</Button>
        </DialogActions>
      </Dialog>

      {/* Patient Info Modal */}
      <Dialog 
        open={showPatientModal} 
        onClose={() => setShowPatientModal(false)} 
        fullWidth 
        maxWidth="xs" 
        PaperProps={{ 
          sx: { 
            borderRadius: '20px', 
            bgcolor: isDark ? '#1C1C1E' : '#FFF',
            color: isDark ? '#FFF' : '#000'
          } 
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" p={2} pb={1}>
           <Typography variant="h6" fontWeight={700}>Patient Info</Typography>
           <IconButton onClick={() => setShowPatientModal(false)} size="small" sx={{ bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', color: isDark ? '#FFF' : 'inherit' }}>
             <CloseIcon fontSize="small" />
           </IconButton>
        </Stack>
        <Divider sx={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)' }} />
        <DialogContent>
          <Stack spacing={2.5}>
            {['Full Name', 'Age', 'Relationship', 'Phone Number', 'Impairment Level'].map((label, i) => {
              const keys = ['blind_full_name', 'blind_age', 'relationship', 'blind_phone_number', 'impairment_level'];
              const val = profile?.[keys[i]];
              return (
                <Box key={i}>
                  <Typography variant="caption" sx={{ color: isDark ? '#8E8E93' : 'text.secondary', fontWeight: 600, textTransform: 'uppercase' }}>{label}</Typography>
                  {label === 'Impairment Level' ? (
                    <Box sx={{ mt: 0.5, display: 'inline-block', px: 1.5, py: 0.5, bgcolor: '#FF9500', color: 'white', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 600 }}>
                      {val || 'Unknown'}
                    </Box>
                  ) : (
                    <Typography variant="body1" color={label === 'Phone Number' ? '#007AFF' : 'inherit'}>{val || '-'}</Typography>
                  )}
                </Box>
              );
            })}
          </Stack>
        </DialogContent>
      </Dialog>

      {/* Device Info Modal */}
      <Dialog 
        open={showDeviceModal} 
        onClose={() => setShowDeviceModal(false)} 
        fullWidth 
        maxWidth="xs" 
        PaperProps={{ 
          sx: { 
            borderRadius: '20px',
            bgcolor: isDark ? '#1C1C1E' : '#FFF',
            color: isDark ? '#FFF' : '#000'
          } 
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" p={2} pb={1}>
           <Typography variant="h6" fontWeight={700}>Device Info</Typography>
           <IconButton onClick={() => setShowDeviceModal(false)} size="small" sx={{ bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', color: isDark ? '#FFF' : 'inherit' }}>
             <CloseIcon fontSize="small" />
           </IconButton>
        </Stack>
        <Divider sx={{ borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.12)' }} />
        <DialogContent>
          <Stack spacing={2} alignItems="center" py={4}>
             <PhonelinkIcon sx={{ fontSize: 60, color: '#34C759', mb: 2 }} />
             <Typography variant="h5" fontWeight={700}>Smart Cane</Typography>
             <Typography variant="body2" color="text.secondary">Connected</Typography>
             <Box sx={{ mt: 3, p: 2, bgcolor: isDark ? '#000' : '#F2F2F7', borderRadius: '12px', width: '100%', textAlign: 'center', border: isDark ? '1px solid #333' : 'none' }}>
                <Typography variant="caption" display="block" color="#8E8E93" fontWeight={600}>SERIAL NUMBER</Typography>
                <Typography variant="h6" sx={{ fontFamily: 'monospace', letterSpacing: 1 }}>
                  {(() => {
                    const serial = profile?.deviceSerial 
                      ?? profile?.serial_number 
                      ?? sessionStorage.getItem('deviceSerial')
                      ?? localStorage.getItem('deviceSerial')
                      ?? '-';
                    return serial && serial !== '-' ? `GL${serial}` : serial;
                  })()}
                </Typography>
             </Box>
          </Stack>
        </DialogContent>
      </Dialog>

      {/* External Profile Edit Modal */}
      <ProfileModal
        open={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          setProfileEditMode(false);
          setProfileModalAvatar(null);
        }}
        profile={profile}
        avatar={profileModalAvatar || avatarPreview || profile?.avatar || defaultAvatars[0]}
        onAvatarClick={() => setShowAvatarPicker(true)}
        isEditing={profileEditMode}
        onEditToggle={() => {
          if (profileEditMode) {
            setMobileForm({
              first_name: profile?.first_name || '',
              last_name: profile?.last_name || '',
              email: profile?.email || '',
              phone: profile?.phone_number || '',
            });
          }
          setProfileEditMode((v) => !v);
        }}
        form={mobileForm}
        setForm={setMobileForm}
        loading={loading}
        errorMsg={errorMsg}
        onUpdate={async (e, closeModal) => {
          await onUpdate(e, closeModal);
          setProfileEditMode(false);
          setProfileModalAvatar(null);
        }}
        zIndex={9999}
      />

      {/* External Security Modal */}
      <SecurityModal open={showSecurityModal} onClose={() => setShowSecurityModal(false)} />

    </Box>
  );
};

export default ProfileMobile;
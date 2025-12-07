import React, { useState, useEffect } from 'react';
import { fetchWithAuth } from '../../utils/fetchWithAuth';
import {
  Box,
  Paper,
  Typography,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Skeleton,
  IconButton,
  useTheme,
  alpha,
  Fade,
  Divider,
} from '@mui/material';

// Icons
import AccountCircleOutlinedIcon from '@mui/icons-material/AccountCircleOutlined';
import SettingsOutlinedIcon from '@mui/icons-material/SettingsOutlined';
import TuneOutlinedIcon from '@mui/icons-material/TuneOutlined';
import CloseIcon from '@mui/icons-material/Close';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';

// Panels
import SecuritySettingsPanel from '../AuthComp/SecuritySettingsPanel';
import NotificationSettingsPanel from './NotificationSettingsPanel';
import LanguagePreferencePanel from './LanguagePreferencePanel';
import DarkModePanel from './DarkModePanel';
import ProfilePanel from './ProfilePanel';
import PatientInformationPanel from './PatientInformationPanel';
import DeviceInformationPanel from '../LocationComp/DeviceInformationPanel';

// --- Loader Component ---
function ContentLoader() {
  return (
    <Box sx={{ p: 4, height: '100%', display: 'flex', flexDirection: 'column' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, mb: 4 }}>
        <Skeleton variant="circular" width={64} height={64} />
        <Box sx={{ width: '50%' }}>
          <Skeleton variant="text" width="60%" height={32} />
          <Skeleton variant="text" width="40%" />
        </Box>
      </Box>
      <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 2, mb: 2 }} />
      <Skeleton variant="rectangular" height={100} sx={{ borderRadius: 2 }} />
    </Box>
  );
}

// --- Helpers ---
const getMenuIcon = (label: string) => {
  switch(label) {
    case 'Account': return <AccountCircleOutlinedIcon />;
    case 'Preferences': return <TuneOutlinedIcon />;
    case 'Settings': return <SettingsOutlinedIcon />;
    default: return <SettingsOutlinedIcon />;
  }
};

export default function AccountThreePanelLayout({ user, setUser, onClose }: { user: any, setUser: (u: any) => void, onClose?: () => void }) {
  const theme = useTheme();
  
  // Dynamic Colors based on Mode
  const isDark = theme.palette.mode === 'dark';
  
  // Colors logic:
  // Panel 1: Darkest (Light Mode: Grey 100 | Dark Mode: Background Default)
  const PANEL_1_BG = isDark ? theme.palette.background.default : theme.palette.grey[100];
  
  // Panel 2: Medium (Light Mode: Grey 50 | Dark Mode: Paper + elevation overlay simulation)
  const PANEL_2_BG = isDark ? alpha(theme.palette.background.paper, 0.6) : theme.palette.grey[50];
  
  // Panel 3: Lightest/Focus (Light Mode: White | Dark Mode: Paper)
  const PANEL_3_BG = theme.palette.background.paper;

  const ACCENT_COLOR = theme.palette.primary.main;

  // --- Config ---
  const panel1Options = ['Account', 'Preferences', 'Settings'];
  const panel2Map: Record<string, string[]> = {
    Account: ['Profile', 'Patient Information', 'Device information'],
    Preferences: ['Dark mode', 'Language'],
    Settings: ['Security', 'Notifications'],
  };

  // --- State ---
  const [selectedPanel1, setSelectedPanel1] = useState('Account');
  const [selectedPanel2, setSelectedPanel2] = useState(panel2Map['Account'][0]);
  const [profile, setProfile] = useState<any>(user || null);
  const [loading, setLoading] = useState(true);
  
  // Edit Mode States
  const [editMode, setEditMode] = useState(false);
  const [editFields, setEditFields] = useState<any>({});
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [isDirty, setIsDirty] = useState(false);
  const [avatarEditMode, setAvatarEditMode] = useState(false);

  // --- Effects ---
  useEffect(() => {
    if (user) setProfile(user);
  }, [user]);

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const res = await fetchWithAuth('/api/profile');
        if (res.ok) {
          const data = await res.json();
          setProfile(data);
          setEditFields({
            avatar: data.avatar || '',
            first_name: data.first_name || '',
            last_name: data.last_name || '',
            email: data.email || '',
            phone: data.phone_number || '',
            serial_number: data.serial_number || '',
          });
        } else {
          console.error('[AccountThreePanelLayout] Failed to load profile. Status:', res.status);
        }
      } catch (error) {
        console.error("Failed to load profile", error);
      } finally {
        setLoading(false);
      }
    };
    loadProfile();
  }, []);

  useEffect(() => {
    if (!profile) return;
    const changed =
      (avatarPreview !== null && avatarPreview !== (profile.avatar || '')) ||
      editFields.avatar !== (profile.avatar || '') ||
      editFields.first_name !== (profile.first_name || '') ||
      editFields.last_name !== (profile.last_name || '') ||
      editFields.email !== (profile.email || '') ||
      editFields.phone !== (profile.phone || '');
    setIsDirty(changed);
  }, [editFields, avatarPreview, profile]);

  // --- Handlers ---
  const handleSave = async () => {
    setLoading(true);
    const payload = {
      ...profile,
      ...editFields,
      avatar: avatarPreview !== null ? avatarPreview : editFields.avatar || profile.avatar || '',
    };

    try {
      await fetchWithAuth('/api/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      setEditMode(false);
      setAvatarEditMode(false);
      setAvatarPreview(null);
      setIsDirty(false);

      const res = await fetchWithAuth('/api/profile');
      if (res.ok) {
        const data = await res.json();
        setProfile(data);
        setUser(data);
        setEditFields({
          avatar: data.avatar || '',
          first_name: data.first_name || '',
          last_name: data.last_name || '',
          email: data.email || '',
          phone: data.phone || '',
          serial_number: data.serial_number || '',
        });
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // --- Content Renderer ---
  const renderContent = () => {
    if (loading || !profile) return <ContentLoader />;

    switch (`${selectedPanel1}-${selectedPanel2}`) {
      case 'Account-Profile':
        return (
          <ProfilePanel
            editFields={editFields}
            editMode={editMode}
            avatarEditMode={avatarEditMode}
            avatarPreview={avatarPreview}
            setEditMode={setEditMode}
            setAvatarEditMode={setAvatarEditMode}
            setAvatarPreview={setAvatarPreview}
            handleSave={handleSave}
            setEditFields={setEditFields}
            isDirty={isDirty}
            isLoading={loading}
          />
        );
      case 'Account-Patient Information':
        return <PatientInformationPanel profile={profile} />;
      case 'Account-Device information':
        return <DeviceInformationPanel profile={profile} />;
      case 'Preferences-Language':
        return <LanguagePreferencePanel />;
      case 'Preferences-Dark mode':
        return <DarkModePanel />;
      case 'Settings-Security':
        return <SecuritySettingsPanel />;
      case 'Settings-Notifications':
        return <NotificationSettingsPanel />;
      default:
        return null;
    }
  };

  return (
    <Paper
      elevation={24}
      sx={{
        display: 'flex',
        flexDirection: 'column',
        // Dimensions
        width: { xs: '100vw', sm: '100vw', md: 1000 },
        height: { xs: '100vh', sm: '100vh', md: 700 },
        maxWidth: '95vw',
        maxHeight: '90vh',
        // Styling
        m: '0 auto',
        borderRadius: { xs: 0, md: 4 },
        overflow: 'hidden',
        position: 'relative',
        bgcolor: PANEL_3_BG, // Use Theme Color
        color: 'text.primary', // Ensure text follows theme
      }}
    >
      {/* Close Button */}
      {onClose && (
        <IconButton
          onClick={onClose}
          sx={{
            position: 'absolute',
            top: 16,
            right: 16,
            zIndex: 20,
            color: 'text.secondary',
            // Glass effect that works in both modes
            bgcolor: isDark ? 'rgba(0,0,0,0.3)' : 'rgba(255,255,255,0.5)',
            backdropFilter: 'blur(8px)',
            '&:hover': { 
                bgcolor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)', 
                color: 'text.primary' 
            },
          }}
          size="small"
        >
          <CloseIcon fontSize="small" />
        </IconButton>
      )}

      {/* MAIN LAYOUT CONTAINER */}
      <Box sx={{ display: 'flex', flex: 1, height: '100%', overflow: 'hidden' }}>
        
        {/* PANEL 1: CATEGORIES */}
        <Box
          sx={{
            width: { xs: 100, md: 240 },
            minWidth: { xs: 100, md: 240 },
            bgcolor: PANEL_1_BG, 
            borderRight: 1,
            borderColor: 'divider',
            display: 'flex',
            flexDirection: 'column',
            py: 3,
          }}
        >
          <Typography variant="h6" fontWeight={700} sx={{ px: 3, mb: 2, color: 'text.primary', letterSpacing: '-0.5px', fontSize: { xs: '0.75rem', md: '1rem' } }}>
            System Settings
          </Typography>
          
          <List sx={{ px: 1.5 }}>
            {panel1Options.map((opt) => {
              const isSelected = selectedPanel1 === opt;
              return (
                <ListItemButton
                  key={opt}
                  selected={isSelected}
                  onClick={() => {
                    setSelectedPanel1(opt);
                    setSelectedPanel2(panel2Map[opt][0]);
                    setEditMode(false);
                    setAvatarEditMode(false);
                    setAvatarPreview(null);
                  }}
                  sx={{
                    borderRadius: 2,
                    mb: 0.5,
                    py: 1.25,
                    color: isSelected ? 'primary.main' : 'text.secondary',
                    bgcolor: isSelected ? alpha(ACCENT_COLOR, 0.1) : 'transparent',
                    '&:hover': { 
                        bgcolor: isSelected ? alpha(ACCENT_COLOR, 0.15) : 'action.hover',
                        color: 'text.primary'
                    },
                    '&.Mui-selected': { bgcolor: alpha(ACCENT_COLOR, 0.1) },
                  }}
                >
                  <ListItemIcon sx={{ minWidth: 36, color: 'inherit' }}>
                    {getMenuIcon(opt)}
                  </ListItemIcon>
                  <ListItemText 
                    primary={opt} 
                    primaryTypographyProps={{ fontWeight: isSelected ? 600 : 500, fontSize: '0.9rem' }} 
                  />
                </ListItemButton>
              );
            })}
          </List>
        </Box>

        {/* PANEL 2: SUB-NAVIGATION */}
        <Box
          sx={{
            width: { xs: 0, md: 260 },
            minWidth: { xs: 0, md: 260 },
            bgcolor: PANEL_2_BG,
            borderRight: 1,
            borderColor: 'divider',
            display: { xs: 'none', md: 'flex' },
            flexDirection: 'column',
            py: 3,
          }}
        >
          <Typography variant="subtitle1" fontWeight={700} sx={{ px: 3, mb: 2, color: 'text.primary' }}>
            {selectedPanel1}
          </Typography>
          
          <List sx={{ px: 1.5 }}>
            {panel2Map[selectedPanel1].map((opt) => {
              const isSelected = selectedPanel2 === opt;
              return (
                <ListItemButton
                  key={opt}
                  selected={isSelected}
                  onClick={() => {
                    setSelectedPanel2(opt);
                    setEditMode(false);
                    setAvatarEditMode(false);
                    setAvatarPreview(null);
                  }}
                  sx={{
                    borderRadius: 2,
                    mb: 0.5,
                    py: 1,
                    pl: 2,
                    color: isSelected ? 'text.primary' : 'text.secondary',
                    // Dark mode compatible active state
                    bgcolor: isSelected ? (isDark ? alpha(theme.palette.action.selected, 0.2) : 'background.paper') : 'transparent',
                    boxShadow: isSelected && !isDark ? '0 2px 6px rgba(0,0,0,0.04)' : 'none', 
                    '&:hover': { 
                        bgcolor: isSelected ? (isDark ? alpha(theme.palette.action.selected, 0.3) : 'background.paper') : 'action.hover',
                        color: 'text.primary'
                    },
                    '&.Mui-selected': { 
                        bgcolor: isDark ? alpha(theme.palette.action.selected, 0.2) : 'background.paper',
                        color: 'text.primary' 
                    },
                  }}
                >
                  <ListItemText 
                    primary={opt} 
                    primaryTypographyProps={{ fontWeight: isSelected ? 600 : 400, fontSize: '0.9rem' }} 
                  />
                  {isSelected && <ChevronRightIcon fontSize="small" sx={{ color: 'text.disabled', opacity: 0.7 }} />}
                </ListItemButton>
              );
            })}
          </List>
        </Box>

        {/* PANEL 3: CONTENT */}
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            bgcolor: PANEL_3_BG,
            display: 'flex',
            flexDirection: 'column',
            position: 'relative',
          }}
        >
          {/* Content Header Area */}
          <Box sx={{ 
            px: 4, pt: 4, pb: 1, 
            display: 'flex', 
            alignItems: 'center', 
            justifyContent: 'space-between' 
          }}>
            <Typography variant="h5" fontWeight={700} sx={{ letterSpacing: '-0.5px', color: 'text.primary' }}>
              {selectedPanel2}
            </Typography>
          </Box>
          
          <Divider sx={{ mx: 4, mb: 0, opacity: 0.5 }} />

          {/* Scrollable Content */}
          <Box
            sx={{
              flex: 1,
              overflowY: 'auto',
              // Theme-aware Scrollbar
              '&::-webkit-scrollbar': { width: '6px' },
              '&::-webkit-scrollbar-track': { background: 'transparent' },
              '&::-webkit-scrollbar-thumb': { 
                background: isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.1)', 
                borderRadius: '10px' 
              },
              '&::-webkit-scrollbar-thumb:hover': { 
                background: isDark ? 'rgba(255,255,255,0.25)' : 'rgba(0,0,0,0.2)' 
              },
            }}
          >
            <Fade in={true} key={`${selectedPanel1}-${selectedPanel2}`} timeout={300}>
              <Box sx={{ height: '100%' }}>
                {renderContent()}
              </Box>
            </Fade>
          </Box>
        </Box>

      </Box>
    </Paper>
  );
}
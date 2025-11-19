import React, { useState, useEffect, useContext } from 'react';
import { useTheme, useMediaQuery, Box, Backdrop } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AccountThreePanelLayout from '../ProfileComp/AccountThreePanelLayout';
import { UserContext, UserType } from '../../pages/Profile';

interface ProfileDialogProps {
  open: boolean;
  onClose: () => void;
}

const ProfileDialog: React.FC<ProfileDialogProps> = ({ open, onClose }) => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const navigate = useNavigate();
  const { user, setUser } = useContext(UserContext);
  const [profile, setProfile] = useState<UserType | null>(user || null);

  // Update profile when user context changes
  useEffect(() => {
    if (user) {
      setProfile(user);
    }
  }, [user]);

  // Responsive behavior - switch between modal and page based on viewport
  useEffect(() => {
    if (!open) return;

    if (isMobile) {
      // Navigate to mobile page
      navigate('/profile-mobile');
      onClose();
    } else if (!isDesktop) {
      // Tablet or intermediate size - also use mobile page
      navigate('/profile-mobile');
      onClose();
    }
  }, [open, isMobile, isDesktop, navigate, onClose]);

  // Only show desktop modal
  if (!open || !isDesktop) return null;

  return (
    <Backdrop
      sx={{
        zIndex: (theme) => theme.zIndex.drawer + 1,
        backgroundColor: 'rgba(0, 0, 0, 0.5)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 2,
      }}
      open={open}
      onClick={onClose}
    >
      {/* Click on the component itself doesn't close the modal */}
      <Box onClick={(e) => e.stopPropagation()}>
        <AccountThreePanelLayout 
          user={profile} 
          setUser={(u) => {
            setProfile(u);
            setUser(u);
          }}
          onClose={onClose}
        />
      </Box>
    </Backdrop>
  );
};

export default ProfileDialog;




import React, { useState, useEffect, useContext } from 'react';
import { useTheme, useMediaQuery } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import AccountThreePanelLayout from '../components/ProfileComp/AccountThreePanelLayout';
import { UserContext, UserType } from './Profile';

const ProfileDesktop: React.FC = () => {
  const theme = useTheme();
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const navigate = useNavigate();
  const { user, setUser } = useContext(UserContext);
  const [profile, setProfile] = useState<UserType | null>(user || null);

  // Update profile when user context changes
  useEffect(() => {
    if (user) {
      setProfile(user);
    }
  }, [user]);

  // If on mobile, redirect to ProfileMobile
  useEffect(() => {
    if (!isDesktop) {
      navigate('/profile-mobile');
    }
  }, [isDesktop, navigate]);

  if (!isDesktop) return null;

  const handleClose = () => {
    navigate('/dashboard');
  };

  return (
    <AccountThreePanelLayout 
      user={profile} 
      setUser={(u) => {
        setProfile(u);
        setUser(u);
      }}
      onClose={handleClose}
    />
  );
};

export default ProfileDesktop;

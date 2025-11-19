import React, { useState, useEffect, useContext, useRef } from 'react';
import { useTheme, useMediaQuery } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import ProfileMobileComponent from './ProfileMobile';
import { fetchWithAuth } from '../utils/fetchWithAuth';
import { UserContext, UserType } from './Profile';

const defaultAvatars: string[] = [
  '/avatars/avatar1.png',
  '/avatars/avatar2.png',
  '/avatars/avatar3.png',
  '/avatars/avatar4.png',
  '/avatars/avatar5.png',
  '/avatars/avatar6.png',
];

const ProfileMobilePage: React.FC = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDesktop = useMediaQuery(theme.breakpoints.up('lg'));
  const navigate = useNavigate();
  const { user, setUser } = useContext(UserContext);

  // Mobile-specific state
  const [profile, setProfile] = useState<UserType | null>(user || null);
  const [editMode, setEditMode] = useState(false);
  const [mobileForm, setMobileForm] = useState<any>({});
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);
  const [originalAvatar, setOriginalAvatar] = useState<string | null>(null);
  const fadeRef = useRef<HTMLDivElement>(null);

  // Update profile when user context changes
  useEffect(() => {
    if (user) {
      setProfile(user);
      setMobileForm({
        first_name: user.first_name || '',
        last_name: user.last_name || '',
        email: user.email || '',
        phone: user.phone_number || '',
      });
    }
  }, [user]);

  // Fetch profile on mount
  useEffect(() => {
    fetchProfile();
  }, []);

  // If on desktop, redirect to dashboard with profile modal flag
  useEffect(() => {
    if (!isMobile && isDesktop === true) {
      navigate('/dashboard', { state: { openProfileDialog: true } });
    }
  }, [isMobile, isDesktop, navigate]);

  async function fetchProfile() {
    try {
      const res = await fetchWithAuth('/api/profile');
      const data = await res.json();
      setProfile(data);
      setMobileForm({
        first_name: data.first_name,
        last_name: data.last_name,
        email: data.email,
        phone: data.phone_number,
      });
    } catch (err) {
      console.error('Failed to fetch profile:', err);
    }
  }

  if (!isMobile) return null;

  return (
    <div ref={fadeRef} style={{ transition: 'opacity 0.22s', opacity: 1 }}>
      <ProfileMobileComponent
        profile={profile}
        editMode={editMode}
        mobileForm={mobileForm}
        loading={loading}
        errorMsg={errorMsg}
        avatarPreview={avatarPreview}
        showAvatarPicker={showAvatarPicker}
        defaultAvatars={defaultAvatars}
        setEditMode={setEditMode}
        setMobileForm={setMobileForm}
        setAvatarPreview={setAvatarPreview}
        setShowAvatarPicker={setShowAvatarPicker}
        onUpdate={async (e, closeModal) => {
          e.preventDefault();
          setLoading(true);
          setErrorMsg('');
          try {
            const newProfileData: UserType = {
              ...profile,
              first_name: mobileForm.first_name || '',
              last_name: mobileForm.last_name || '',
              email: mobileForm.email || '',
              phone_number: mobileForm.phone || '',
              avatar: avatarPreview !== null ? avatarPreview : profile?.avatar,
              relationship: profile?.relationship || '',
              blind_full_name: profile?.blind_full_name || '',
              blind_phone_number: profile?.blind_phone_number || '',
              blind_age: profile?.blind_age || '',
              impairment_level: profile?.impairment_level || '',
              serial_number: profile?.serial_number || '',
            };

            await fetchWithAuth('/api/profile', {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(newProfileData),
            });

            setProfile(newProfileData);
            setUser(newProfileData);
            setEditMode(false);
            setOriginalAvatar(null);
            if (closeModal) {
              closeModal();
            }
          } catch (err) {
            console.error(err);
            setErrorMsg('Could not save changes.');
          }
          setLoading(false);
        }}
        originalAvatar={originalAvatar}
        fetchProfile={fetchProfile}
      />
    </div>
  );
};

export default ProfileMobilePage;

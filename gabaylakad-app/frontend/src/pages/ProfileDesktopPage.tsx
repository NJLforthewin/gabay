import React, { useEffect, useContext } from 'react';
import AccountThreePanelLayout from '../components/ProfileComp/AccountThreePanelLayout';
import { UserContext } from './Profile'; 

const ProfileDesktopPage: React.FC = () => {
  const { user, setUser } = useContext(UserContext); 
  useEffect(() => {
  }, []);

  return (
    <>
      <div style={{ 
          display: 'flex', 
          justifyContent: 'center', 
          alignItems: 'center', 
          minHeight: 'calc(100vh - 90px)', 
          paddingTop: '20px' 
      }}>
        <AccountThreePanelLayout user={user} setUser={setUser} />
      </div>
    </>
  );
};

export default ProfileDesktopPage;

import React, { useEffect, useState } from 'react';
import Header from '../components/HeaderComp/Header';
import { useLocation } from 'react-router-dom';
import { UserContext, UserType } from '../pages/Profile';
import { Outlet } from 'react-router-dom';
import { fetchWithAuth } from '../utils/fetchWithAuth';

const MainLayout: React.FC = () => {
  const [user, setUser] = useState<UserType | null>(null);

  useEffect(() => {
    async function fetchUser() {
      // Check both sessionStorage and localStorage for token
      const token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
      if (!token) {
        setUser(null);
        return;
      }
      try {
        const res = await fetchWithAuth('/api/profile');
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        } else {
          setUser(null);
        }
      } catch (err) {
        setUser(null);
      }
    }
    fetchUser();
  }, []);

  const location = useLocation();

    // Use MUI theme for background color
    const theme = require('@mui/material/styles').useTheme();
    return (
      <UserContext.Provider value={{ user, setUser }}>
        <div className="app-layout" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', background: theme.palette.background.default, overflow: 'hidden' }}>
          {location.pathname !== '/location' && <Header />}
          <main
            className="main-content"
            style={{
              flex: 1,
              width: '100%',
              overflowY: 'auto',
              overflowX: 'hidden',
              position: 'relative',
              background: 'none',
            }}
          >
            <Outlet />
          </main>
        </div>
      </UserContext.Provider>
    );
};

export default MainLayout;

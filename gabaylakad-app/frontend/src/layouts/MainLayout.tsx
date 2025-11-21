import React, { useEffect, useState } from 'react';
import Header from '../components/HeaderComp/Header';
import { useLocation } from 'react-router-dom';
import { UserContext, UserType } from '../pages/Profile';
import { Outlet } from 'react-router-dom';
import { fetchWithAuth } from '../utils/fetchWithAuth';

const MainLayout: React.FC = () => {
  const [user, setUser] = useState<UserType | null>(null);
  const [isAuthChecking, setIsAuthChecking] = useState(true);

  useEffect(() => {
    async function fetchUser() {
      setIsAuthChecking(true);
      // Check both sessionStorage and localStorage for token
      const token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
      if (!token) {
        setUser(null);
        setIsAuthChecking(false);
        return;
      }
      try {
        const res = await fetchWithAuth('/api/profile');
        if (res.ok) {
          const data = await res.json();
          setUser(data);
        } else if (res.status === 401 || res.status === 403) {
          // Token refresh should be handled in fetchWithAuth
          // If we still get 401/403, tokens are truly invalid
          setUser(null);
        } else {
          setUser(null);
        }
      } catch (err) {
        console.error('[MainLayout] Error fetching user:', err);
        setUser(null);
      } finally {
        setIsAuthChecking(false);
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

import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import SessionExpiringDialog from '../components/SessionExpiringDialog';
import { useIdleTimer } from '../hooks/useIdleTimer';

interface IdleTimerProviderProps {
  children: React.ReactNode;
}

export const IdleTimerProvider: React.FC<IdleTimerProviderProps> = ({ children }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [showWarning, setShowWarning] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState({ minutes: 5, seconds: 0, total: 300000 });

  // Only enable idle timer for protected routes
  const isAuthPage = ['/', '/login', '/register', '/forgot-password', '/reset-password', '/verify'].includes(location.pathname);

  const { getTimeRemaining, extendSession } = useIdleTimer({
    onWarning: () => {
      if (!isAuthPage) {
        setShowWarning(true);
        // Start updating countdown
        const interval = setInterval(() => {
          const remaining = getTimeRemaining();
          setTimeRemaining(remaining);
          if (remaining.total <= 0) {
            clearInterval(interval);
          }
        }, 100);
      }
    },
    onLogout: () => {
      if (!isAuthPage) {
        // Clear tokens
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('refreshToken');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        
        setShowWarning(false);
        console.log('[IdleTimer] User logged out due to inactivity');
        navigate('/login');
      }
    }
  });

  const handleExtendSession = () => {
    setShowWarning(false);
    extendSession();
  };

  const handleLogout = () => {
    setShowWarning(false);
    // Clear tokens
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('refreshToken');
    localStorage.removeItem('accessToken');
    localStorage.removeItem('refreshToken');
    navigate('/login');
  };

  return (
    <>
      {children}
      <SessionExpiringDialog
        open={showWarning}
        onExtend={handleExtendSession}
        onLogout={handleLogout}
        timeRemaining={timeRemaining}
      />
    </>
  );
};

export default IdleTimerProvider;

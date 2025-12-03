import React from 'react';
import { useIdleTimer } from '../hooks/useIdleTimer';

interface IdleTimerProviderProps {
  children: React.ReactNode;
}

export const IdleTimerProvider: React.FC<IdleTimerProviderProps> = ({ children }) => {
  // Idle timer is now disabled - users remain logged in until they explicitly logout
  // The system uses browser caching for auto-login on same device
  useIdleTimer({
    // IDLE TIMER DISABLED - No automatic logout on inactivity
    onWarning: () => {
      // No warning - user stays logged in
      console.log('[IdleTimerProvider] Idle timer disabled - no auto-logout');
    },
    onLogout: () => {
      // No automatic logout
      console.log('[IdleTimerProvider] Idle timer disabled - no auto-logout');
    }
  });

  return (
    <>
      {children}
      {/* Session expiring dialog disabled - users stay logged in indefinitely */}
    </>
  );
};

export default IdleTimerProvider;

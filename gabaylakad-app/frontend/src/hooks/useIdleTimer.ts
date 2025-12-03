import { useEffect, useRef, useCallback } from 'react';

// IDLE TIMER DISABLED - Users will only be logged out on explicit logout
// The system now uses cached browser login instead of time-based logout

export interface IdleTimerCallbacks {
  onWarning?: () => void;
  onLogout?: () => void;
}

export const useIdleTimer = (_callbacks: IdleTimerCallbacks) => {
  const lastActivityRef = useRef<number>(Date.now());

  const resetIdleTimer = useCallback(() => {
    // No-op: Idle timer is disabled
    lastActivityRef.current = Date.now();
    console.log('[IdleTimer] Idle timer disabled - user remains logged in until explicit logout');
  }, []);

  // Detect user activity - for tracking only, no logout on inactivity
  useEffect(() => {
    const handleActivity = () => {
      resetIdleTimer();
    };

    // Listen for user interactions
    window.addEventListener('mousedown', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity);
    window.addEventListener('touchstart', handleActivity);

    return () => {
      window.removeEventListener('mousedown', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
    };
  }, [resetIdleTimer]);

  return {
    getTimeRemaining: () => {
      // Return infinite time (no timeout)
      return {
        minutes: 999,
        seconds: 59,
        total: Infinity
      };
    },
    extendSession: resetIdleTimer
  };
};

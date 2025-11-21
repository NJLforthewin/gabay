import { useEffect, useRef, useCallback } from 'react';

const IDLE_TIMEOUT = 15 * 60 * 1000; // 15 minutes in milliseconds
const WARNING_TIME = 10 * 60 * 1000; // Show warning at 10 minutes (5 minutes before logout)

export interface IdleTimerCallbacks {
  onWarning?: () => void;
  onLogout?: () => void;
}

export const useIdleTimer = (callbacks: IdleTimerCallbacks) => {
  const idleTimerRef = useRef<NodeJS.Timeout | null>(null);
  const warningTimerRef = useRef<NodeJS.Timeout | null>(null);
  const lastActivityRef = useRef<number>(Date.now());
  const hasShownWarningRef = useRef<boolean>(false);

  const resetIdleTimer = useCallback(() => {
    // Clear existing timers
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    
    // Reset state
    lastActivityRef.current = Date.now();
    hasShownWarningRef.current = false;

    // Set warning timer (5 minutes before logout)
    warningTimerRef.current = setTimeout(() => {
      if (callbacks.onWarning) {
        callbacks.onWarning();
        hasShownWarningRef.current = true;
      }
    }, WARNING_TIME);

    // Set logout timer (15 minutes total)
    idleTimerRef.current = setTimeout(() => {
      console.log('[IdleTimer] Session timeout - logging out user');
      if (callbacks.onLogout) {
        callbacks.onLogout();
      }
    }, IDLE_TIMEOUT);
  }, [callbacks]);

  // Detect user activity
  useEffect(() => {
    const handleActivity = () => {
      resetIdleTimer();
    };

    // Listen for user interactions
    window.addEventListener('mousedown', handleActivity);
    window.addEventListener('keydown', handleActivity);
    window.addEventListener('scroll', handleActivity);
    window.addEventListener('touchstart', handleActivity);

    // Initialize timer on mount
    resetIdleTimer();

    return () => {
      window.removeEventListener('mousedown', handleActivity);
      window.removeEventListener('keydown', handleActivity);
      window.removeEventListener('scroll', handleActivity);
      window.removeEventListener('touchstart', handleActivity);
      
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
      if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    };
  }, [resetIdleTimer]);

  return {
    getTimeRemaining: () => {
      const elapsed = Date.now() - lastActivityRef.current;
      const remaining = Math.max(0, IDLE_TIMEOUT - elapsed);
      return {
        minutes: Math.floor(remaining / 60000),
        seconds: Math.floor((remaining % 60000) / 1000),
        total: remaining
      };
    },
    extendSession: resetIdleTimer
  };
};

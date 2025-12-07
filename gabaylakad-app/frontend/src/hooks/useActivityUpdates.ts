import { useEffect, useCallback, useRef } from 'react';
import io, { Socket } from 'socket.io-client';

/**
 * Hook for real-time activity updates via Socket.IO
 * Emits callback whenever a new activity is received
 */
export function useActivityUpdates(onNewActivity: (activity: any) => void, enabled: boolean = true) {
  const socketRef = useRef<Socket | null>(null);
  const isConnectedRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;

    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
      
      if (!socketRef.current) {
        socketRef.current = io(backendUrl, {
          reconnection: true,
          reconnectionDelay: 1000,
          reconnectionDelayMax: 5000,
          reconnectionAttempts: 5,
          transports: ['websocket', 'polling']
        });

        socketRef.current.on('connect', () => {
          console.log('[useActivityUpdates] Socket connected');
          isConnectedRef.current = true;
        });

        socketRef.current.on('disconnect', () => {
          console.log('[useActivityUpdates] Socket disconnected');
          isConnectedRef.current = false;
        });

        // Listen for user activity events (real-time updates)
        socketRef.current.on('user:activity', (activity: any) => {
          console.log('[useActivityUpdates] New activity received:', activity);
          onNewActivity(activity);
        });

        socketRef.current.on('activity:created', (activity: any) => {
          console.log('[useActivityUpdates] Activity created:', activity);
          onNewActivity(activity);
        });

        socketRef.current.on('error', (error: any) => {
          console.error('[useActivityUpdates] Socket error:', error);
        });
      }
    } catch (error) {
      console.error('[useActivityUpdates] Failed to initialize socket:', error);
    }

    return () => {
      // Don't disconnect - keep connection alive for other components
      // Only cleanup listeners
    };
  }, [enabled, onNewActivity]);

  const disconnect = useCallback(() => {
    if (socketRef.current) {
      socketRef.current.disconnect();
      socketRef.current = null;
      isConnectedRef.current = false;
    }
  }, []);

  const isConnected = useCallback(() => isConnectedRef.current, []);

  return { disconnect, isConnected };
}

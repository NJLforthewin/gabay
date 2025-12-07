import { query as dbQuery } from './db';
import { ResultSetHeader } from 'mysql2';
import { Application } from 'express';

export type ActionType =
  | 'login'
  | 'logout'
  | 'register'
  | 'verifyEmail'
  | 'changePassword'
  | 'resetPassword'
  | 'forgotPassword'
  | 'profile_updated'
  | 'avatar_changed'
  | 'relationship_updated'
  | 'emergency_alert_triggered';

interface ActivityPayload {
  [key: string]: any;
}

/**
 * Log a user account activity to user_activity_log table
 * AND emit real-time Socket.IO event
 * @param userId - The user who performed the action
 * @param actionType - Type of action performed
 * @param payload - Optional context data (e.g., old/new values, metadata)
 * @param app - Express app instance (optional, for Socket.IO access)
 */
export const logUserActivity = async (
  userId: number,
  actionType: ActionType,
  payload?: ActivityPayload,
  app?: Application
): Promise<void> => {
  try {
    const payloadJson = payload ? JSON.stringify(payload) : null;

    const [result] = await dbQuery(
      `INSERT INTO user_activity_log (user_id, action_type, payload, timestamp) 
       VALUES (?, ?, ?, NOW())`,
      [userId, actionType, payloadJson]
    );

    const logTime = new Date().toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.log(`${logTime} [INFO]: ✓ [server]: User activity recorded`);

    // Emit real-time Socket.IO event to all connected clients
    try {
      if (app) {
        const io = app.get('io');
        if (io) {
          const activityEvent = {
            user_id: userId,
            action_type: actionType,
            action: actionType.replace(/_/g, ' ').toLowerCase(),
            message: formatActivityMessage(actionType, payload),
            timestamp: new Date().toISOString(),
            payload: payload || {}
          };
          
          // Broadcast to all connected clients
          io.emit('user:activity', activityEvent);
          io.emit('activity:created', activityEvent);
          
          const broadcastTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
          });
          console.log(`${broadcastTime} [INFO]: 📡 [server]: Activity event broadcasted`);
        }
      }
    } catch (socketError) {
      const warnTime = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
      });
      console.warn(`${warnTime} [WARN]: ⚠️ [server]: Activity broadcast failed (non-critical)`);
      // Don't throw - Socket.IO is optional
    }
  } catch (error) {
    const errorTime = new Date().toLocaleString('en-US', {
      year: 'numeric', month: '2-digit', day: '2-digit',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    console.error(`${errorTime} [ERROR]: ❌ [server]: Activity logging failed`);
    // Don't throw - this shouldn't block the main operation
  }
};

/**
 * Format activity message based on action type
 */
function formatActivityMessage(actionType: ActionType, payload?: ActivityPayload): string {
  const messages: Record<ActionType, string> = {
    login: 'User logged in',
    logout: 'User logged out',
    register: 'User registered',
    verifyEmail: 'Email verified',
    changePassword: 'Password changed',
    resetPassword: 'Password reset',
    forgotPassword: 'Password reset requested',
    profile_updated: 'Profile updated',
    avatar_changed: 'Avatar changed',
    relationship_updated: 'Relationship updated',
    emergency_alert_triggered: 'Emergency alert triggered'
  };
  
  return messages[actionType] || actionType;
}

/**
 * Centralized Auth Messages
 * Single source of truth for all authentication-related success/error messages
 * Used across: Register, Login, and future auth pages
 */

export const AUTH_MESSAGES = {
  REGISTER: {
    // Success Messages
    SUCCESS: 'Account created successfully! Redirecting...',
    
    // Error Messages
    VALIDATION_ERROR: 'Please check all fields and correct any errors.',
    NETWORK_ERROR: 'Unable to connect to server. Please check your internet connection.',
    DUPLICATE_EMAIL: 'An account with this email already exists.',
    DUPLICATE_PHONE: 'Phone number is already registered.',
    DUPLICATE_SERIAL: 'Device serial number is already assigned.',
    INVALID_SERIAL: 'Invalid device serial number format (GL001-GL100).',
    SERVER_ERROR: 'Registration failed. Please try again.',
  },
  
  LOGIN: {
    // Success Messages
    SUCCESS: 'Login successful! Redirecting...',
    
    // Error Messages
    INVALID_CREDENTIALS: 'Invalid email or password.',
    DEFAULT_ERROR: 'Login failed! Please check your credentials.',
    VALIDATION_ERROR: 'Please check your credentials.',
    NETWORK_ERROR: 'Unable to connect to server. Please check your internet connection.',
    ACCOUNT_NOT_VERIFIED: 'Please verify your email before logging in.',
    ACCOUNT_DISABLED: 'This account has been disabled.',
    SERVER_ERROR: 'Login failed. Please try again.',
  },
  
  COMMON: {
    // Generic Messages
    SUCCESS: 'Operation completed successfully!',
    ERROR: 'An error occurred. Please try again.',
    LOADING: 'Loading...',
    REDIRECTING: 'Redirecting...',
  },
} as const;

export type AuthMessageKey = keyof typeof AUTH_MESSAGES;
export type MessageCategory = keyof typeof AUTH_MESSAGES[AuthMessageKey];

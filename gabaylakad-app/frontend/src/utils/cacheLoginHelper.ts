/**
 * Cache Login Helper
 * 
 * This utility handles:
 * 1. Detecting cached auth tokens from browser storage
 * 2. Auto-login if valid tokens exist in localStorage (same browser/device)
 * 3. Session-only login if tokens only exist in sessionStorage
 * 4. Browser/device detection (different browsers = different cache)
 * 5. Clearing cache on logout
 */

export interface CachedAuthData {
  accessToken: string;
  refreshToken: string;
  userId?: string;
  deviceSerial?: string;
  deviceId?: string;
  cached: boolean;
}

/**
 * Get a unique identifier for the current browser/device
 * This helps identify if the user is on the same browser
 */
export function getBrowserFingerprint(): string {
  const navigator: any = window.navigator;
  const screen: any = window.screen;
  
  // Create a fingerprint from browser/device characteristics
  const fingerprint = [
    navigator.userAgent,
    navigator.language,
    screen.width + 'x' + screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
  ].join('|');
  
  return btoa(fingerprint); // Base64 encode
}

/**
 * Check if valid cached tokens exist in localStorage (persistent cache)
 * This means the user has checked "Remember Me" on this browser before
 */
export function getCachedAuthFromLocalStorage(): CachedAuthData | null {
  try {
    const accessToken = localStorage.getItem('accessToken');
    const refreshToken = localStorage.getItem('refreshToken');
    const userId = localStorage.getItem('userId');
    const deviceSerial = localStorage.getItem('deviceSerial');
    const deviceId = localStorage.getItem('deviceId');
    
    // Only return if both tokens exist
    if (accessToken && refreshToken) {
      return {
        accessToken,
        refreshToken,
        userId: userId || undefined,
        deviceSerial: deviceSerial || undefined,
        deviceId: deviceId || undefined,
        cached: true
      };
    }
  } catch (error) {
    console.error('[CacheLoginHelper] Error reading localStorage:', error);
  }
  
  return null;
}

/**
 * Check if valid cached tokens exist in sessionStorage (session-only cache)
 * This means the user did NOT check "Remember Me"
 */
export function getCachedAuthFromSessionStorage(): CachedAuthData | null {
  try {
    const accessToken = sessionStorage.getItem('accessToken');
    const refreshToken = sessionStorage.getItem('refreshToken');
    const userId = sessionStorage.getItem('userId');
    const deviceSerial = sessionStorage.getItem('deviceSerial');
    const deviceId = sessionStorage.getItem('deviceId');
    
    // Only return if both tokens exist
    if (accessToken && refreshToken) {
      return {
        accessToken,
        refreshToken,
        userId: userId || undefined,
        deviceSerial: deviceSerial || undefined,
        deviceId: deviceId || undefined,
        cached: false
      };
    }
  } catch (error) {
    console.error('[CacheLoginHelper] Error reading sessionStorage:', error);
  }
  
  return null;
}

/**
 * Get any cached auth data (priority: localStorage first, then sessionStorage)
 */
export function getCachedAuth(): CachedAuthData | null {
  // Persistent cache (Remember Me checked)
  const localAuth = getCachedAuthFromLocalStorage();
  if (localAuth) {
    console.log('[CacheLoginHelper] ✓ Found persistent cache (localStorage) - Remember Me was checked');
    return localAuth;
  }
  
  // Session cache (Remember Me not checked)
  const sessionAuth = getCachedAuthFromSessionStorage();
  if (sessionAuth) {
    console.log('[CacheLoginHelper] ✓ Found session cache (sessionStorage) - Remember Me was NOT checked');
    return sessionAuth;
  }
  
  console.log('[CacheLoginHelper] ✗ No cached auth data found');
  return null;
}

/**
 * Verify if a cached token is still valid by checking with backend
 * If invalid, the fetchWithAuth will handle token refresh or redirect to login
 */
export async function verifyCachedToken(accessToken: string): Promise<boolean> {
  try {
    const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
    console.log('[CacheLoginHelper] 🔐 Verifying cached token with backend:', backendUrl);
    
    // Use a simple fetch to check if token is valid
    // This bypasses fetchWithAuth to do a direct verification
    const response = await fetch(`${backendUrl}/api/profile`, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Content-Type': 'application/json'
      },
      credentials: 'include' // Include credentials for cookie-based auth if needed
    });
    
    console.log('[CacheLoginHelper] Token verification response status:', response.status);
    
    // 200 = Valid token
    if (response.ok) {
      console.log('[CacheLoginHelper] ✓ Cached token verified - still valid');
      return true;
    } 
    // 401 = Invalid/expired token
    else if (response.status === 401) {
      console.log('[CacheLoginHelper] ✗ Cached token invalid/expired (401 Unauthorized)');
      return false;
    }
    // Other errors = assume invalid
    else {
      console.log('[CacheLoginHelper] ✗ Cached token verification failed (status: ' + response.status + ')');
      const responseText = await response.text();
      console.log('[CacheLoginHelper] Response:', responseText.substring(0, 100));
      return false;
    }
  } catch (error) {
    console.error('[CacheLoginHelper] ❌ Error verifying token (network error?):', error);
    // If network error during cache verification, treat as invalid
    // User will need to log in again
    return false;
  }
}

/**
 * Clear all cached authentication data
 * Called on logout
 */
export function clearCachedAuth(): void {
  console.log('[CacheLoginHelper] Clearing all cached auth data');
  
  // Clear from localStorage
  localStorage.removeItem('accessToken');
  localStorage.removeItem('refreshToken');
  localStorage.removeItem('userId');
  localStorage.removeItem('deviceSerial');
  localStorage.removeItem('deviceId');
  localStorage.removeItem('serialNumber');
  
  // Clear from sessionStorage
  sessionStorage.removeItem('accessToken');
  sessionStorage.removeItem('refreshToken');
  sessionStorage.removeItem('userId');
  sessionStorage.removeItem('deviceSerial');
  sessionStorage.removeItem('deviceId');
  sessionStorage.removeItem('serialNumber');
}

/**
 * Migrate tokens from sessionStorage to localStorage when Remember Me is checked
 * Or vice versa
 */
export function migrateCachedAuthStorage(
  rememberMe: boolean,
  accessToken: string,
  refreshToken: string,
  userId?: string,
  deviceSerial?: string,
  deviceId?: string
): void {
  if (rememberMe) {
    console.log('[CacheLoginHelper] Migrating tokens to persistent cache (localStorage)');
    // Store in localStorage (persistent)
    localStorage.setItem('accessToken', accessToken);
    localStorage.setItem('refreshToken', refreshToken);
    if (userId) localStorage.setItem('userId', userId);
    if (deviceSerial) localStorage.setItem('deviceSerial', deviceSerial);
    if (deviceId) localStorage.setItem('deviceId', deviceId);
    
    // Remove from sessionStorage
    sessionStorage.removeItem('accessToken');
    sessionStorage.removeItem('refreshToken');
    sessionStorage.removeItem('userId');
    sessionStorage.removeItem('deviceSerial');
    sessionStorage.removeItem('deviceId');
  } else {
    console.log('[CacheLoginHelper] Storing tokens in session cache (sessionStorage)');
    // Store in sessionStorage (session-only)
    sessionStorage.setItem('accessToken', accessToken);
    sessionStorage.setItem('refreshToken', refreshToken);
    if (userId) sessionStorage.setItem('userId', userId);
    if (deviceSerial) sessionStorage.setItem('deviceSerial', deviceSerial);
    if (deviceId) sessionStorage.setItem('deviceId', deviceId);
    
    // Clear localStorage (but keep for future sessions)
    // Only clear if user explicitly unchecked "Remember Me"
  }
}

/**
 * Get storage type currently being used (localStorage or sessionStorage)
 */
export function getCurrentStorageType(): 'localStorage' | 'sessionStorage' | null {
  if (localStorage.getItem('accessToken')) return 'localStorage';
  if (sessionStorage.getItem('accessToken')) return 'sessionStorage';
  return null;
}

/**
 * Check if this is a new session (different from last cached session)
 */
export function isNewBrowserSession(): boolean {
  try {
    const currentFingerprint = getBrowserFingerprint();
    const lastFingerprint = sessionStorage.getItem('browserFingerprint');
    
    if (!lastFingerprint) {
      // First time this session - store fingerprint
      sessionStorage.setItem('browserFingerprint', currentFingerprint);
      return true;
    }
    
    if (currentFingerprint !== lastFingerprint) {
      console.log('[CacheLoginHelper] ⚠ Browser fingerprint mismatch - might be different browser');
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('[CacheLoginHelper] Error checking browser session:', error);
    return true;
  }
}

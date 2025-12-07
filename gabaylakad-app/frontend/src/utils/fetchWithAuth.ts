// Central fetch wrapper to always attach the correct Authorization header
// Includes automatic token refresh on 401/403 responses with retry logic

export async function fetchWithAuth(input: RequestInfo, init: RequestInit = {}) {
  let token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
  const refreshToken = sessionStorage.getItem('refreshToken') || localStorage.getItem('refreshToken');
  const isSessionStorage = !!sessionStorage.getItem('accessToken');
  
  // Prepend backend URL if input is a relative path
  const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
  const fullUrl = typeof input === 'string' && input.startsWith('/') 
    ? `${backendUrl}${input}` 
    : input;
  
  // Debug: Log the URL transformation
  if (typeof input === 'string' && input.startsWith('/')) {
    console.log(`[fetchWithAuth] URL TRANSFORMATION: "${input}" → "${fullUrl}"`);
  }
  
  // DEBUG: Log token availability
  console.log('[fetchWithAuth] Token Check:', {
    hasSessionToken: !!sessionStorage.getItem('accessToken'),
    hasLocalToken: !!localStorage.getItem('accessToken'),
    tokenExists: !!token,
    tokenLength: token ? token.length : 0,
    tokenPreview: token ? token.substring(0, 30) + '...' : 'null',
    endpoint: typeof input === 'string' ? input : 'complex',
    method: init.method || 'GET'
  });
  
  if (!init.headers) init.headers = {};
  if (token) {
    (init.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
    console.log('[fetchWithAuth] ✓ Authorization header SET');
  } else {
    console.warn('[fetchWithAuth] ⚠️ NO TOKEN FOUND - Authorization header NOT set. Profile fetch will fail with 401');
    // List what's in storage for debugging
    console.log('[fetchWithAuth] Storage contents:', {
      localStorageKeys: Object.keys(localStorage),
      sessionStorageKeys: Object.keys(sessionStorage)
    });
  }
  
  let response: Response;
  try {
    response = await fetch(fullUrl, init);
  } catch (err) {
    // Network error
    throw new Error('Network error. Please check your connection.');
  }
  
  // Check for refreshed token in response headers (sliding window expiration)
  const refreshedToken = response.headers.get('X-Refreshed-Token');
  if (refreshedToken) {
    // Update the token in the same storage where it was found
    if (isSessionStorage) {
      sessionStorage.setItem('accessToken', refreshedToken);
    } else {
      localStorage.setItem('accessToken', refreshedToken);
    }
  }
  
  // Handle 401/403 - Try to refresh token and retry
  if ((response.status === 401 || response.status === 403) && refreshToken && token) {
    console.log(`[fetchWithAuth] 🔄 TOKEN REFRESH ATTEMPT | Status: ${response.status} | Endpoint: ${fullUrl}`);
    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
      const refreshRes = await fetch(`${backendUrl}/api/auth/refresh-token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });
      
      if (refreshRes.ok) {
        const refreshData = await refreshRes.json();
        const newAccessToken = refreshData.token;
        const newRefreshToken = refreshData.refreshToken;
        
        console.log(`[fetchWithAuth] ✓ TOKEN REFRESHED | New token will expire in 10m`);
        
        // Store new tokens in same location as old ones
        if (isSessionStorage) {
          sessionStorage.setItem('accessToken', newAccessToken);
          sessionStorage.setItem('refreshToken', newRefreshToken);
        } else {
          localStorage.setItem('accessToken', newAccessToken);
          localStorage.setItem('refreshToken', newRefreshToken);
        }
        
        // Retry the original request with new token
        if (!init.headers) init.headers = {};
        (init.headers as Record<string, string>)["Authorization"] = `Bearer ${newAccessToken}`;
        
        try {
          console.log(`[fetchWithAuth] 🔄 RETRYING REQUEST | Endpoint: ${fullUrl}`);
          response = await fetch(fullUrl, init);
          console.log(`[fetchWithAuth] ✓ RETRY SUCCESS | Status: ${response.status}`);
          
          // Check for another refreshed token in retry response
          const retriedRefreshedToken = response.headers.get('X-Refreshed-Token');
          if (retriedRefreshedToken) {
            if (isSessionStorage) {
              sessionStorage.setItem('accessToken', retriedRefreshedToken);
            } else {
              localStorage.setItem('accessToken', retriedRefreshedToken);
            }
          }
          
          return response;
        } catch (retryErr) {
          console.error(`[fetchWithAuth] ❌ RETRY FAILED | Error:`, retryErr);
          throw new Error('Failed to retry request after token refresh');
        }
      } else {
        // Refresh failed - tokens are invalid, user must log in again
        console.log(`[fetchWithAuth] ❌ TOKEN REFRESH FAILED | Status: ${refreshRes.status}`);
        sessionStorage.removeItem('accessToken');
        sessionStorage.removeItem('refreshToken');
        localStorage.removeItem('accessToken');
        localStorage.removeItem('refreshToken');
        window.location.href = '/login';
      }
    } catch (err) {
      // Clear tokens and redirect to login
      console.error(`[fetchWithAuth] ❌ ERROR DURING TOKEN REFRESH | Error:`, err);
      sessionStorage.removeItem('accessToken');
      sessionStorage.removeItem('refreshToken');
      localStorage.removeItem('accessToken');
      localStorage.removeItem('refreshToken');
      window.location.href = '/login';
    }
  }
  
  return response;
}


// await fetchWithAuth('/api/profile', { method: 'GET' });

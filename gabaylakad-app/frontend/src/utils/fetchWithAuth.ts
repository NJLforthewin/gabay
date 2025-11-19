// Central fetch wrapper to always attach the correct Authorization header
// Checks both sessionStorage and localStorage for 'accessToken'

export async function fetchWithAuth(input: RequestInfo, init: RequestInit = {}) {
  let token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
  if (!init.headers) init.headers = {};
  if (token) {
    (init.headers as Record<string, string>)["Authorization"] = `Bearer ${token}`;
  } else {
    console.warn('[fetchWithAuth] No accessToken found in storage.');
  }
  let response: Response;
  try {
    response = await fetch(input, init);
  } catch (err) {
    // Network error
    throw new Error('Network error. Please check your connection.');
  }
  // Check for refreshed token in response headers
  const refreshedToken = response.headers.get('X-Refreshed-Token');
  if (refreshedToken) {
    // Update the token in the same storage where it was found
    if (sessionStorage.getItem('accessToken')) {
      sessionStorage.setItem('accessToken', refreshedToken);
    } else if (localStorage.getItem('accessToken')) {
      localStorage.setItem('accessToken', refreshedToken);
    }
  }
  return response;
}


// await fetchWithAuth('/api/profile', { method: 'GET' });

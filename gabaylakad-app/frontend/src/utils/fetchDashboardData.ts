import { fetchWithAuth } from './fetchWithAuth';

// Fetch dashboard data utility for Dashboard.tsx
export async function fetchDashboardData() {
  try {
    const res = await fetchWithAuth('/api/dashboard', {
      headers: {
        'Content-Type': 'application/json',
      },
    });
    if (!res.ok) {
      return { error: 'Unable to load dashboard. Please try again.' };
    }
    return await res.json();
  } catch (err) {
    return { error: 'Unable to load dashboard. Please try again.' };
  }
}

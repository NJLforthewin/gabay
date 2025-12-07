/**
 * GPS Utilities for calculating movement and distance
 */

/**
 * Calculate distance between two GPS coordinates using Haversine formula
 * Returns distance in meters
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371000; // Earth's radius in meters
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Convert degrees to radians
 */
function toRad(degrees: number): number {
  return degrees * (Math.PI / 180);
}

/**
 * Calculate bearing between two coordinates
 * Returns bearing in degrees (0-360)
 */
export function calculateBearing(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const dLon = toRad(lon2 - lon1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.cos(dLon);
  const bearing = Math.atan2(y, x);
  return (toRad(bearing) + 360) % 360;
}

/**
 * Format distance for display
 * Returns string like "123 m" or "1.2 km"
 */
export function formatDistance(meters: number): string {
  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }
  return `${(meters / 1000).toFixed(1)} km`;
}

/**
 * Calculate speed between two GPS points
 * Returns speed in km/h
 */
export function calculateSpeed(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
  time1: Date,
  time2: Date
): number {
  const distance = calculateDistance(lat1, lon1, lat2, lon2); // in meters
  const timeDiff = (time2.getTime() - time1.getTime()) / 1000 / 3600; // in hours

  if (timeDiff === 0) return 0;
  return distance / 1000 / timeDiff; // km/h
}

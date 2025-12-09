/**
 * Mapbox Map Matching API Integration
 * Snaps GPS coordinates to actual road network and returns waypoints
 */

export interface Waypoint {
  latitude: number;
  longitude: number;
  distance?: number; // meters from start
  bearing?: number;   // direction of travel
}

/**
 * Call Mapbox Map Matching API to snap coordinates to roads
 * @param latitude - GPS latitude
 * @param longitude - GPS longitude
 * @param previousLatitude - Previous location latitude (optional, for route context)
 * @param previousLongitude - Previous location longitude (optional, for route context)
 * @returns Array of snapped waypoints along the road
 */
export async function getMapMatchedWaypoints(
  latitude: number,
  longitude: number,
  previousLatitude?: number,
  previousLongitude?: number
): Promise<Waypoint[]> {
  const mapboxToken = process.env.MAPBOX_TOKEN || process.env.REACT_APP_MAPBOX_TOKEN;

  if (!mapboxToken) {
    console.warn('⚠️ [Map Matching] MAPBOX_TOKEN not set - returning fallback waypoint');
    return [{
      latitude,
      longitude,
      distance: 0,
      bearing: 0
    }];
  }

  try {
    // Build coordinates string for Map Matching API
    // Format: [lng,lat] for each point, separated by semicolons
    let coordinatesStr = `${longitude},${latitude}`;

    // If we have previous location, include it for better route matching
    if (previousLongitude !== undefined && previousLatitude !== undefined) {
      coordinatesStr = `${previousLongitude},${previousLatitude};${longitude},${latitude}`;
    }

    // Mapbox Map Matching API endpoint
    const url = `https://api.mapbox.com/matching/v5/mapbox/driving/${coordinatesStr}?access_token=${mapboxToken}&geometries=geojson&overview=simplified&steps=true`;

    const response = await fetch(url);

    if (!response.ok) {
      console.error(`⚠️ [Map Matching] API error: ${response.status} ${response.statusText}`);
      return [{
        latitude,
        longitude,
        distance: 0,
        bearing: 0
      }];
    }

    const data = await response.json();

    // If no matches found, return fallback
    if (!data.matchings || data.matchings.length === 0) {
      console.warn('⚠️ [Map Matching] No road match found - returning fallback');
      return [{
        latitude,
        longitude,
        distance: 0,
        bearing: 0
      }];
    }

    // Extract the best matching route
    const matching = data.matchings[0];
    const geometry = matching.geometry;

    if (!geometry || !geometry.coordinates) {
      console.warn('⚠️ [Map Matching] No geometry in response - returning fallback');
      return [{
        latitude,
        longitude,
        distance: 0,
        bearing: 0
      }];
    }

    // Convert GeoJSON coordinates to waypoints
    // Coordinates are [lng, lat] format from Mapbox
    const waypoints: Waypoint[] = geometry.coordinates.map(
      (coord: [number, number], index: number) => ({
        latitude: coord[1],
        longitude: coord[0],
        distance: calculateDistanceAlongRoute(geometry.coordinates, index),
        bearing: calculateBearingBetweenPoints(geometry.coordinates, index)
      })
    );

    console.log(`✅ [Map Matching] Snapped to road: ${waypoints.length} waypoints`);
    return waypoints;
  } catch (error) {
    console.error('❌ [Map Matching] Error:', error);
    // Fallback: return original coordinate
    return [{
      latitude,
      longitude,
      distance: 0,
      bearing: 0
    }];
  }
}

/**
 * Calculate cumulative distance along route from start to point at index
 */
function calculateDistanceAlongRoute(
  coordinates: [number, number][],
  toIndex: number
): number {
  let distance = 0;

  for (let i = 0; i < toIndex; i++) {
    const [lng1, lat1] = coordinates[i];
    const [lng2, lat2] = coordinates[i + 1];
    distance += haversineDistance(lat1, lng1, lat2, lng2);
  }

  return distance * 1000; // Convert km to meters
}

/**
 * Calculate bearing between two points (degrees, 0-360)
 */
function calculateBearingBetweenPoints(
  coordinates: [number, number][],
  atIndex: number
): number {
  // Use next point if available, otherwise use previous
  let lat1: number, lng1: number, lat2: number, lng2: number;

  if (atIndex < coordinates.length - 1) {
    [lng1, lat1] = coordinates[atIndex];
    [lng2, lat2] = coordinates[atIndex + 1];
  } else if (atIndex > 0) {
    [lng1, lat1] = coordinates[atIndex - 1];
    [lng2, lat2] = coordinates[atIndex];
  } else {
    return 0; // No bearing for single point
  }

  const toRad = (deg: number) => deg * Math.PI / 180;
  const toDeg = (rad: number) => rad * 180 / Math.PI;

  const dLon = toRad(lng2 - lng1);
  const y = Math.sin(dLon) * Math.cos(toRad(lat2));
  const x = Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
            Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLon);
  const bearing = Math.atan2(y, x);

  return (toDeg(bearing) + 360) % 360;
}

/**
 * Calculate distance between two coordinates (in km) using Haversine formula
 */
function haversineDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const toRad = (deg: number) => deg * Math.PI / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
            Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;

  return distance;
}

"use strict";
/**
 * Distance Calculation Utilities for GPS Data
 * Using Haversine formula to calculate distance between two GPS coordinates
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatDistance = exports.calculateTotalDistance = exports.haversineDistance = void 0;
/**
 * Calculate distance between two GPS points using Haversine formula
 * @param lat1 - Latitude of first point
 * @param lon1 - Longitude of first point
 * @param lat2 - Latitude of second point
 * @param lon2 - Longitude of second point
 * @returns Distance in kilometers
 */
function haversineDistance(lat1, lon1, lat2, lon2) {
    const R = 6371; // Earth's radius in kilometers
    const dLat = ((lat2 - lat1) * Math.PI) / 180;
    const dLon = ((lon2 - lon1) * Math.PI) / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos((lat1 * Math.PI) / 180) *
            Math.cos((lat2 * Math.PI) / 180) *
            Math.sin(dLon / 2) *
            Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
}
exports.haversineDistance = haversineDistance;
/**
 * Calculate total distance traveled from an array of location points
 * @param locations - Array of objects with latitude and longitude
 * @returns Total distance in kilometers
 */
function calculateTotalDistance(locations) {
    if (locations.length < 2)
        return 0;
    let totalDistance = 0;
    for (let i = 0; i < locations.length - 1; i++) {
        const current = locations[i];
        const next = locations[i + 1];
        const distance = haversineDistance(current.latitude, current.longitude, next.latitude, next.longitude);
        totalDistance += distance;
    }
    return totalDistance;
}
exports.calculateTotalDistance = calculateTotalDistance;
/**
 * Format distance value to specified decimal places
 * @param distance - Distance in kilometers
 * @param decimals - Number of decimal places (default 2)
 * @returns Formatted distance string
 */
function formatDistance(distance, decimals = 2) {
    return `${distance.toFixed(decimals)} km`;
}
exports.formatDistance = formatDistance;

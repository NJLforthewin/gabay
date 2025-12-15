/// <reference types="vite/client" />
import axios from 'axios';

// HARDCODED FALLBACK: If .env fails, use this production URL
const API_BASE = import.meta.env.VITE_API_BASE_URL || 'https://gabay-admin-backend.onrender.com/api/admin';

// Public client for Login (No Token)
const publicClient = axios.create({
  baseURL: API_BASE,
  headers: { 'Content-Type': 'application/json' }
});

// Private client factory
export const createApiClient = (token: string | null) => {
  return axios.create({
    baseURL: API_BASE,
    headers: {
      'Authorization': token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json'
    }
  });
};

// Auth endpoints (Login)
export const authApi = {
  // This automatically appends '/login' to API_BASE
  // Resulting URL: https://gabay-admin-backend.onrender.com/api/admin/login
  login: (credentials: { username: string; password: string }) => 
    publicClient.post('/login', credentials) 
};

// Device endpoints
export const deviceApi = {
  listDevices: (token: string) => createApiClient(token).get('/devices'),
  getDeviceStats: (token: string) => createApiClient(token).get('/devices/stats/count'),
  getDeviceStatus: (token: string, deviceId: string) => createApiClient(token).get(`/devices/${deviceId}`),
  activateDevice: (token: string, deviceId: string) => createApiClient(token).post(`/devices/${deviceId}/activate`),
  deactivateDevice: (token: string, deviceId: string) => createApiClient(token).post(`/devices/${deviceId}/deactivate`),
  getDeviceHealth: (token: string, deviceId: string) => createApiClient(token).get(`/devices/${deviceId}/health`),
  getDeviceHealthHistory: (token: string, deviceId: string, hours = 24) => createApiClient(token).get(`/devices/${deviceId}/health-history?hours=${hours}`),
  getDeviceAlerts: (token: string, deviceId: string, limit = 20) => createApiClient(token).get(`/devices/${deviceId}/alerts?limit=${limit}`),
  getDeviceSensorStatus: (token: string, deviceId: string) => createApiClient(token).get(`/devices/${deviceId}/sensor-status`),
  getDeviceNightReflectorStatus: (token: string, deviceId: string) => createApiClient(token).get(`/devices/${deviceId}/night-reflector-status`),
  getDeviceGsmStatus: (token: string, deviceId: string) => createApiClient(token).get(`/devices/${deviceId}/gsm-status`),
  getDeviceLocation: (token: string, deviceId: string) => createApiClient(token).get(`/devices/${deviceId}/location`),
  acknowledgeAlert: (token: string, alertId: string) => createApiClient(token).post(`/alerts/${alertId}/acknowledge`),
  getDashboardDeviceStats: (token: string) => createApiClient(token).get('/dashboard/device-stats')
};

// User endpoints
export const userApi = {
  listUsers: (token: string) => createApiClient(token).get('/users'),
  getUserStats: (token: string) => createApiClient(token).get('/users/stats/summary'),
  getUserDetails: (token: string, userId: string) => createApiClient(token).get(`/users/${userId}`),
  verifyUser: (token: string, userId: string) => createApiClient(token).post(`/users/${userId}/verify`),
  deactivateUser: (token: string, userId: string) => createApiClient(token).post(`/users/${userId}/deactivate`),
  activateUser: (token: string, userId: string) => createApiClient(token).post(`/users/${userId}/activate`),
  deleteUser: (token: string, userId: string) => createApiClient(token).post(`/users/${userId}/delete`),
  restoreUser: (token: string, userId: string) => createApiClient(token).post(`/users/${userId}/restore`),
  permanentlyDeleteUser: (token: string, userId: string) => createApiClient(token).delete(`/users/${userId}/permanent`, { data: { confirm: true } }),
  promoteToAdmin: (token: string, userId: string) => createApiClient(token).post(`/users/${userId}/promote-admin`),
  demoteFromAdmin: (token: string, userId: string) => createApiClient(token).post(`/users/${userId}/demote-admin`)
};

// System endpoints
export const systemApi = {
  getOverview: (token: string) => createApiClient(token).get('/system/overview'),
  getAuditLog: (token: string, limit = 50, offset = 0) => createApiClient(token).get(`/system/audit-log?limit=${limit}&offset=${offset}`),
  getDeviceDiagnostics: (token: string) => createApiClient(token).get('/system/device-diagnostics'),
  getHealth: (token: string) => createApiClient(token).get('/system/health')
};
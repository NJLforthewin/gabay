# Gabaylakad Admin Dashboard Frontend

A React + TypeScript admin dashboard for managing the Gabaylakad IoT system.

## Project Structure

```
src/
├── App.tsx                    # Main app with routing
├── index.tsx                  # Entry point
├── pages/
│   ├── LoginPage.tsx          # Admin login form
│   ├── DashboardPage.tsx      # Dashboard with stats overview
│   ├── DeviceManagementPage.tsx  # Device activation/deactivation
│   ├── UserManagementPage.tsx    # User verification and admin management
│   └── SystemOverviewPage.tsx    # System health and audit logs
├── components/
│   └── Layout.tsx             # Sidebar navigation and layout
├── context/
│   └── AuthContext.tsx        # Authentication state management
└── services/
    └── api.ts                 # API client configuration
```

## Setup

### Prerequisites
- Node.js 16+
- npm 8+

### Installation

```bash
npm install
```

### Environment Configuration

Create or update `.env` file:

```
VITE_API_BASE_URL=http://localhost:5001
VITE_API_LOGIN_URL=http://localhost:5000/api/auth/login
```

## Running the Application

### Development

```bash
npm run dev
```

The app will run at `http://localhost:3000`

### Build for Production

```bash
npm run build
npm run preview
```

## Architecture

### Authentication Flow

1. User logs in at `/login` using admin credentials
2. LoginPage calls main backend (`/api/auth/login` on port 5000)
3. Token stored in localStorage and React context
4. Subsequent requests use token in Authorization header
5. Protected routes redirect unauthenticated users to login

### API Integration

All API calls go through `src/services/api.ts`:

- **Device API**: listDevices, getDeviceStats, getDeviceStatus, activateDevice, deactivateDevice
- **User API**: listUsers, getUserStats, getUserDetails, verifyUser, promoteToAdmin, demoteFromAdmin
- **System API**: getOverview, getAuditLog, getDeviceDiagnostics, getHealth

Admin backend runs on port 5001.

### State Management

- **AuthContext**: Manages login state, token, and user info
- Stores in localStorage for persistence across page reloads
- Provides `useAuth()` hook to all components

## Pages

### Login Page
- Email/password authentication
- Validates user is super_admin
- Redirects to dashboard on success

### Dashboard
- Overview stats (devices, users)
- Device status breakdown
- User verification status
- Quick links to other sections

### Device Management
- List all devices with ID, serial, status
- Activate/deactivate devices
- Real-time status updates
- Error handling

### User Management
- List all users with details
- Verify users (mark as verified)
- Promote users to admin
- Demote admins back to regular users

### System Overview
- System health status
- Device and user statistics
- Audit log of admin actions
- Database connectivity check

## Features

✅ Admin-only access (validates super_admin role)
✅ Device activation workflow
✅ User verification and admin management
✅ System health monitoring
✅ Action audit logging
✅ Protected routes with automatic redirect
✅ Error handling and loading states
✅ Persistent authentication (localStorage)

## Notes

- No styling/CSS framework applied (functional UI)
- All components use plain HTML with inline styles
- Ready for design/styling to be added
- Compatible with any CSS framework or design system

## Next Steps

1. Install npm dependencies: `npm install`
2. Ensure admin backend is running on port 5001
3. Ensure main backend is running on port 5000
4. Start development server: `npm run dev`
5. Login with: username=admin, password=admin123
6. Apply styling/design as needed

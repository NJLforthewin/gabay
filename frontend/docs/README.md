# 🎨 Frontend Documentation

Frontend-specific documentation for the Gabaylakad Smart Cane System UI - for blind persons and their caregivers.

## Overview

This folder contains documentation relevant to frontend development for the Smart Cane System, including real-time tracking dashboard, accessibility-focused blind user interface design, navigation features, and caregiver control components.

## Documentation Categories

### Features & Components

#### History Page
- **History Page Analysis**: `docs/FEATURES/HISTORY_PAGE/HISTORY_PAGE_ANALYSIS.md`
  - Component structure
  - Data fetching strategy
  - Performance optimization techniques

- **Responsiveness Fixes**: `docs/FEATURES/HISTORY_PAGE/RESPONSIVENESS_FIXES_SUMMARY.md`
  - Mobile responsive design patterns
  - CSS media query implementation
  - UI adaptation strategies

- **Dashboard Data Centralization**: `docs/FEATURES/HISTORY_PAGE/DASHBOARD_DATA_CENTRALIZATION.md`
  - State management patterns
  - Data flow architecture
  - Context API implementation

#### Real-time Features
- **Phase 2 - Frontend Hooks**: `docs/FEATURES/REAL_TIME/PHASE_2_FRONTEND_HOOK_COMPLETE.md`
  - Socket.io React hooks
  - Real-time data subscriptions
  - Component lifecycle integration
  - Event handling patterns

- **Real-time History Analysis**: `docs/FEATURES/REAL_TIME/REAL_TIME_HISTORY_ANALYSIS.md`
  - Real-time update mechanisms
  - Data consistency strategies
  - Performance considerations

#### PDF Export Feature
- **Export Architecture**: `docs/FEATURES/EXPORT_PDF/EXPORT_ARCHITECTURE.md`
  - Frontend export UI
  - API integration
  - Error handling
  - User feedback mechanisms

- **Integration Verification**: `docs/FEATURES/EXPORT_PDF/INTEGRATION_VERIFICATION.md`
  - Frontend-backend API contract
  - Type definitions
  - Request/response validation

### Setup & Configuration

- **IoT Connection Guide**: `docs/SETUP_GUIDES/IOT_CONNECTION_GUIDE.md`
  - Device pairing instructions
  - WebSocket connection setup
  - Real-time data subscription

### Bug Fixes & Improvements

- **Responsiveness Fixes**: `docs/FEATURES/HISTORY_PAGE/RESPONSIVENESS_FIXES_SUMMARY.md`
- **All Fixes Applied**: `docs/FIXES/FIXES_APPLIED.md`

## Key Technologies

- **Framework**: React with TypeScript
- **Styling**: Material-UI, CSS Modules
- **State Management**: React Context API
- **Real-time**: Socket.io Client
- **Routing**: React Router
- **HTTP Client**: Fetch API
- **Maps**: Mapbox GL
- **PDF Export**: jsPDF with Canvas

## Project Structure

```
frontend/
├── src/
│   ├── components/         # Reusable React components
│   ├── pages/              # Page components (History, Dashboard, etc.)
│   ├── hooks/              # Custom React hooks (useSocket, useHistory, etc.)
│   ├── context/            # React Context providers and consumers
│   ├── layouts/            # Layout wrapper components
│   ├── utils/              # Helper functions and utilities
│   ├── constants/          # Application constants
│   ├── styles/             # Global and component styles
│   ├── App.tsx             # Root component
│   ├── index.tsx           # Entry point
│   └── theme.ts            # Material-UI theme configuration
├── public/
│   ├── index.html          # HTML template
│   └── avatars/            # Avatar images
├── docs/                   # This folder - frontend-specific docs
├── build/                  # Production build output
├── package.json            # Dependencies
├── tsconfig.json           # TypeScript configuration
└── README.md               # Frontend readme
```

## Common Tasks

### Working with Real-time Features
1. Review `PHASE_2_FRONTEND_HOOK_COMPLETE.md` for hook patterns
2. Check `src/hooks/` for real-time hooks implementation
3. Follow Socket.io subscription patterns in existing pages
4. Ensure proper cleanup on component unmount

### Working with History Page
1. Reference `HISTORY_PAGE_ANALYSIS.md` for component structure
2. Check responsive design patterns in `RESPONSIVENESS_FIXES_SUMMARY.md`
3. Review data fetching in History.tsx page component
4. Check Material-UI breakpoints for responsive design

### Working with Export Feature
1. Check `EXPORT_ARCHITECTURE.md` for UI/UX design
2. Review `History.tsx` for export button and handler implementation
3. See `INTEGRATION_VERIFICATION.md` for API contract
4. Test PDF generation in browser

### Adding New Components
1. Create component in `src/components/`
2. Define TypeScript interfaces for props
3. Follow Material-UI styling patterns
4. Add responsive design for mobile
5. Document component usage in component folder README

### Working with State Management
1. Check existing Context providers in `src/context/`
2. Follow patterns from AlertNotificationContext.tsx
3. Create new context only when necessary
4. Prefer Context API over Redux for this scale

## Quick Links

- **Master Documentation Hub**: `docs/README.md`
- **Real-time Features**: `docs/FEATURES/REAL_TIME/`
- **History Page**: `docs/FEATURES/HISTORY_PAGE/`
- **Export Feature**: `docs/FEATURES/EXPORT_PDF/`
- **Setup Guides**: `docs/SETUP_GUIDES/`
- **Quick Start**: `docs/QUICK_START/`

## Dependencies

See `package.json` for complete dependency list. Key packages:

```json
{
  "dependencies": {
    "react": "^18.x",
    "react-router-dom": "^6.x",
    "@mui/material": "^5.x",
    "@mui/icons-material": "^5.x",
    "socket.io-client": "^4.x",
    "mapbox-gl": "^2.x",
    "jspdf": "^2.x",
    "chart.js": "^3.x"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "@types/react": "^18.x",
    "@types/react-dom": "^18.x"
  }
}
```

## UI Components Folder Structure

```
src/components/
├── Dashboard/              # Dashboard page components
├── History/                # History page components
├── Navigation/             # Navigation and header components
├── Common/                 # Shared/reusable components
├── Forms/                  # Form components
└── ...
```

## Hooks Overview

Common custom hooks found in `src/hooks/`:

- `useSocket`: Real-time socket connection management
- `useHistory`: History data fetching and caching
- `useDashboard`: Dashboard data management
- `useAuth`: Authentication state management
- `useLocation`: Location tracking and display

## Theme & Styling

- **Theme File**: `src/theme.ts` - Material-UI theme configuration
- **CSS Modules**: Component-specific styling
- **Responsive Breakpoints**: xs, sm, md, lg, xl (Material-UI standard)
- **Color Scheme**: Light/dark mode support in theme

## Environment Variables

Required frontend environment variables (`.env` file):

```
REACT_APP_API_URL=http://localhost:3001
REACT_APP_SOCKET_URL=http://localhost:3001
REACT_APP_MAPBOX_TOKEN=your_mapbox_token
```

## Support & Questions

For questions about:
- **Real-time features**: See PHASE_2_FRONTEND_HOOK_COMPLETE.md
- **History page**: See HISTORY_PAGE_ANALYSIS.md
- **Responsive design**: See RESPONSIVENESS_FIXES_SUMMARY.md
- **Export feature**: See EXPORT_ARCHITECTURE.md
- **State management**: See DASHBOARD_DATA_CENTRALIZATION.md

---

**Project**: Gabaylakad Smart Cane System - Frontend  
**Last Updated**: 2025  
**Documentation Version**: 1.0

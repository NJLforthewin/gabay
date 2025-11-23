# 🔧 Backend Documentation

Backend-specific documentation for the Gabaylakad Smart Cane System API - providing real-time location tracking, navigation guidance, and user management for blind persons.

## Overview

This folder contains documentation relevant to backend development for the Smart Cane System, including real-time location tracking APIs, navigation guidance, user assistance alerts, and service implementations.

## Documentation Categories

### Architecture & Design
- **Socket.io Real-time Communication**: See `docs/FEATURES/REAL_TIME/` for real-time event architecture
- **Export Service Architecture**: See `docs/FEATURES/EXPORT_PDF/EXPORT_ARCHITECTURE.md`
- **Database Schema**: Located in `db/schema.sql`

### API Reference
- **Device API**: See `docs/DEVICE_REFERENCE/ARDUINO_API_REFERENCE.md`
- **Device Identification**: See `docs/DEVICE_REFERENCE/DEVICE_IDENTIFICATION_REFERENCE.md`

### Implementation Details

#### Real-time Features
- **Phase 1 - Backend Events**: `docs/FEATURES/REAL_TIME/PHASE_1_BACKEND_EVENTS_COMPLETE.md`
  - Socket.io event emissions
  - Real-time data broadcasting
  - Event handling architecture

- **Real-time History Analysis**: `docs/FEATURES/REAL_TIME/REAL_TIME_HISTORY_ANALYSIS.md`
  - Data consistency mechanisms
  - Update propagation patterns
  - Performance optimization

#### Export Feature
- **Service Architecture**: `docs/FEATURES/EXPORT_PDF/EXPORT_ARCHITECTURE.md`
- **Refactoring Summary**: `docs/FEATURES/EXPORT_PDF/REFACTORING_SUMMARY.md`
- **Integration Verification**: `docs/FEATURES/EXPORT_PDF/INTEGRATION_VERIFICATION.md`

### Setup & Configuration

- **Database Setup**: `docs/SETUP_GUIDES/DATABASE_SETUP_CHECKLIST.md`
- **IoT Connection Guide**: `docs/SETUP_GUIDES/IOT_CONNECTION_GUIDE.md`

### Bug Fixes & Improvements

- **Login Serial Number Fix**: `docs/FIXES/LOGIN_SERIALNUMBER_FIX.md`
- **All Fixes Applied**: `docs/FIXES/FIXES_APPLIED.md`

## Key Technologies

- **Framework**: Express.js (Node.js)
- **Language**: TypeScript
- **Database**: MySQL
- **Real-time**: Socket.io
- **Report Generation**: jsPDF, jspdf-autotable
- **Analytics Charts**: Chart.js with Canvas

## Project Structure

```
backend/
├── db/
│   ├── schema.sql          # Database schema definition
│   └── migrations/         # Database migrations
├── src/
│   ├── controllers/        # HTTP request handlers
│   ├── services/           # Business logic (exportService.ts, etc.)
│   ├── middleware/         # Authentication, logging, etc.
│   ├── models/             # Data models
│   ├── routes/             # API route definitions
│   └── utils/              # Helper functions and utilities
├── docs/                   # This folder - backend-specific docs
├── package.json            # Dependencies
├── tsconfig.json           # TypeScript configuration
├── app.ts                  # Express app setup
└── README.md               # Backend readme
```

## Common Tasks

### Adding a New Endpoint
1. Create controller method in `src/controllers/`
2. Define route in `src/routes/`
3. Register route in main app.ts
4. Update API documentation in docs

### Working with Real-time Features
1. Reference `PHASE_1_BACKEND_EVENTS_COMPLETE.md` for event structure
2. Review Socket.io middleware in app.ts
3. Follow emission patterns established in existing controllers

### Working with Export Feature
1. Review service in `src/services/exportService.ts`
2. Check controller at `src/controllers/mainController.ts`
3. See `EXPORT_ARCHITECTURE.md` for design patterns

### Database Changes
1. Create migration in `db/migrations/`
2. Update `db/schema.sql` for reference
3. Document changes in migration file
4. Update relevant model definitions

## Quick Links

- **Master Documentation Hub**: `docs/README.md`
- **Setup Guides**: `docs/SETUP_GUIDES/`
- **Real-time Features**: `docs/FEATURES/REAL_TIME/`
- **Export Feature**: `docs/FEATURES/EXPORT_PDF/`
- **Device Reference**: `docs/DEVICE_REFERENCE/`
- **Quick Start**: `docs/QUICK_START/`

## Dependencies

See `package.json` for complete dependency list. Key packages:

```json
{
  "dependencies": {
    "express": "^4.x",
    "socket.io": "^4.x",
    "mysql2": "^3.x",
    "cors": "^2.x",
    "bcryptjs": "^2.x",
    "jsonwebtoken": "^9.x",
    "jspdf": "^2.x",
    "chart.js": "^3.x"
  },
  "devDependencies": {
    "typescript": "^5.x",
    "@types/node": "^20.x",
    "@types/express": "^4.x"
  }
}
```

## Support & Questions

For questions about:
- **Real-time features**: See PHASE_1_BACKEND_EVENTS_COMPLETE.md
- **Database**: See DATABASE_SETUP_CHECKLIST.md
- **Device protocols**: See ARDUINO_API_REFERENCE.md
- **Export feature**: See EXPORT_ARCHITECTURE.md

---

**Project**: Gabaylakad Smart Cane System - Backend  
**Last Updated**: 2025  
**Documentation Version**: 1.0

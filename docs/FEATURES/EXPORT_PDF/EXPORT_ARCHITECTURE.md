# Export Functionality Architecture Diagram

## Data Flow Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                        │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │             History.tsx (HistoryPage)                    │  │
│  │                                                          │  │
│  │  • Manages date range state (startDate, endDate)       │  │
│  │  • Default: yesterday to today                         │  │
│  │  • User can select custom date ranges                  │  │
│  │                                                          │  │
│  │  ┌────────────────────────────────────────────────────┐ │  │
│  │  │ handleExportPDF() Function                         │ │  │
│  │  │                                                    │ │  │
│  │  │ 1. Build query params with startDate & endDate   │ │  │
│  │  │ 2. Call: fetchWithAuth('/api/history/export?...') │ │  │
│  │  │ 3. Get PDF Blob from response                     │ │  │
│  │  │ 4. Extract filename from Content-Disposition      │ │  │
│  │  │ 5. Create temporary download link                 │ │  │
│  │  │ 6. Trigger browser download                       │ │  │
│  │  │ 7. Cleanup resources                              │ │  │
│  │  └────────────────────────────────────────────────────┘ │  │
│  │                                                          │  │
│  │  ┌────────────────────────────────────────────────────┐ │  │
│  │  │ Export PDF Button                                  │ │  │
│  │  │ • Icon: FileDownloadOutlinedIcon                   │ │  │
│  │  │ • onClick: handleExportPDF                         │ │  │
│  │  │ • Text: "Export PDF"                               │ │  │
│  │  │ • Styling: iOS-style (blue, rounded)               │ │  │
│  │  └────────────────────────────────────────────────────┘ │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     │ fetchWithAuth()
                     │ (with JWT token attached)
                     │ GET /api/history/export?startDate=X&endDate=Y
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    NETWORK / HTTP REQUEST                       │
│                                                                 │
│  Method: GET                                                    │
│  Endpoint: /api/history/export                                  │
│  Query Params:                                                  │
│    • startDate: YYYY-MM-DD                                      │
│    • endDate: YYYY-MM-DD                                        │
│  Headers:                                                       │
│    • Authorization: Bearer <JWT_TOKEN>                          │
│    • Content-Type: application/json (from fetchWithAuth)        │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BACKEND (Express/Node)                       │
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │          mainRoutes.ts (Route Definition)               │  │
│  │                                                          │  │
│  │  router.get('/history/export',                          │  │
│  │    authenticateToken,    ← Middleware                   │  │
│  │    exportHistory         ← Controller Function           │  │
│  │  );                                                       │  │
│  └────────────┬─────────────────────────────────────────────┘  │
│               │                                                 │
│               ▼                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │       mainController.ts (exportHistory Handler)          │  │
│  │                                                          │  │
│  │  1. Extract userId from JWT (req.user.userId)          │  │
│  │  2. Extract startDate & endDate from query params       │  │
│  │  3. Validate authentication (throw 401 if not auth)    │  │
│  │                                                          │  │
│  │  4. Call: generateHistoryPDF({                          │  │
│  │       userId,                                           │  │
│  │       startDate,                                        │  │
│  │       endDate                                           │  │
│  │     })                                                   │  │
│  │                                                          │  │
│  │  5. Set response headers:                               │  │
│  │     • Content-Type: application/pdf                     │  │
│  │     • Content-Disposition: attachment; filename="..."   │  │
│  │                                                          │  │
│  │  6. Send PDF Buffer as response                         │  │
│  │  7. Handle errors with 500 + error message             │  │
│  └────────────┬─────────────────────────────────────────────┘  │
│               │                                                 │
│               ▼                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │   exportService.ts (generateHistoryPDF Function)         │  │
│  │                                                          │  │
│  │   Step 1: Validate & Get Device ID                     │  │
│  │   ├─ Query: SELECT device_id FROM user WHERE user_id   │  │
│  │   └─ Return error if user not found or no device       │  │
│  │                                                          │  │
│  │   Step 2: Fetch All Data from Database                 │  │
│  │   ├─ Sensor Logs: activity_log table                   │  │
│  │   ├─ Emergency Logs: emergency_log table               │  │
│  │   ├─ Location Logs: location_log table                 │  │
│  │   └─ Activity Logs: activity_log table                 │  │
│  │   (All filtered by device_id & date range)             │  │
│  │                                                          │  │
│  │   Step 3: Calculate Statistics                         │  │
│  │   ├─ Peak Activity Time (hour with most events)        │  │
│  │   ├─ Avg Daily Distance (haversine formula)            │  │
│  │   ├─ Most Frequent Location (place with most visits)   │  │
│  │   └─ Device Uptime (based on activity presence)        │  │
│  │                                                          │  │
│  │   Step 4: Generate PDF Document                        │  │
│  │   ├─ Create jsPDF instance (A4 portrait)              │  │
│  │   ├─ Add title & date range                            │  │
│  │   ├─ Add summary statistics table                      │  │
│  │   └─ Add page breaks as needed                         │  │
│  │                                                          │  │
│  │   Step 5: Generate Charts (Canvas + Chart.js)         │  │
│  │   ├─ Chart 1: Activity by Hour (Bar Chart)            │  │
│  │   │  └─ 24-hour distribution of events                │  │
│  │   ├─ Chart 2: Event Distribution (Doughnut Chart)     │  │
│  │   │  └─ Proportion of event types                     │  │
│  │   ├─ Chart 3: Top 5 Locations (Horizontal Bar)        │  │
│  │   │  └─ Most visited places                           │  │
│  │   └─ Chart 4: Daily Distance Trend (Line Chart)       │  │
│  │      └─ Distance traveled per day                     │  │
│  │                                                          │  │
│  │   Step 6: Embed Charts in PDF                         │  │
│  │   ├─ Convert each canvas to base64 PNG                │  │
│  │   ├─ addImage() with proper positioning               │  │
│  │   └─ Check page height and add new pages if needed    │  │
│  │                                                          │  │
│  │   Step 7: Return PDF Buffer                           │  │
│  │   └─ Convert jsPDF to ArrayBuffer                     │  │
│  └────────────┬─────────────────────────────────────────────┘  │
│               │                                                 │
│               ▼                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │         Database Queries (MySQL)                         │  │
│  │                                                          │  │
│  │  SELECT event_type, payload, timestamp                 │  │
│  │  FROM activity_log                                     │  │
│  │  WHERE device_id = ? AND timestamp BETWEEN ? AND ?    │  │
│  │                                                          │  │
│  │  SELECT event_type, triggered_by, status, timestamp    │  │
│  │  FROM emergency_log                                    │  │
│  │  WHERE device_id = ? AND timestamp BETWEEN ? AND ?    │  │
│  │                                                          │  │
│  │  SELECT street_name, place_name, barangay, ...         │  │
│  │  FROM location_log                                     │  │
│  │  WHERE device_id = ? AND timestamp BETWEEN ? AND ?    │  │
│  └──────────────────────────────────────────────────────────┘  │
└────────────────────┬────────────────────────────────────────────┘
                     │
                     │ Response with PDF Buffer
                     │ + Headers:
                     │   Content-Type: application/pdf
                     │   Content-Disposition: attachment
                     │
                     ▼
┌─────────────────────────────────────────────────────────────────┐
│                    BROWSER DOWNLOAD                             │
│                                                                 │
│  1. Browser receives PDF blob                                   │
│  2. Creates temporary download link (blob URL)                  │
│  3. Triggers download with filename from header                 │
│  4. File saved to user's Downloads folder                       │
│  5. Temporary resources cleaned up                              │
│                                                                 │
│  Result: history-YYYY-MM-DD-to-YYYY-MM-DD.pdf                  │
└─────────────────────────────────────────────────────────────────┘
```

## Key Components & Their Relationships

### Frontend Components
```
History.tsx
├── State Management
│   ├── startDate, endDate (date range)
│   ├── tab (active tab index)
│   └── Various data states (sensorLogs, etc.)
├── Handlers
│   ├── handleExportPDF() → triggers export
│   └── handleChange() → tab switching
├── Child Components
│   ├── SensorLogsTab
│   ├── EmergencyHistoryTab
│   ├── LocationTrackingTab
│   └── ActivityTimelineTab
└── Utilities
    ├── fetchWithAuth() → API calls with JWT
    ├── useHistorySocket() → real-time updates
    └── historyStatsFormatters → data formatting
```

### Backend Components
```
mainRoutes.ts
└── GET /api/history/export
    ├── Middleware: authenticateToken
    └── Handler: exportHistory

mainController.ts
└── exportHistory()
    ├── Validates auth
    ├── Extracts params
    └── Calls generateHistoryPDF()

exportService.ts
├── generateHistoryPDF()
├── calculateStatistics()
├── generateActivityChart()
├── generateEventDistributionChart()
├── generateTopLocationsChart()
├── generateDistanceTrendChart()
└── Helper functions
    └── calculateHaversineDistance()
```

## Error Handling Flow

```
Frontend Error                    Backend Error
         │                               │
         ├─ Network error       ├─ User not found
         ├─ 401 Unauthorized    ├─ No device assigned
         ├─ Export failed       ├─ Database query error
         └─ alert("Failed...")  └─ JSON error response
                                    │
                                    └─ 500 + error message
```

## File Sizes

- `exportService.ts`: 12.5 KB (TypeScript source)
- `exportService.js`: 15.8 KB (Compiled JavaScript)
- PDF Output: Varies (typically 50-500 KB depending on data volume)

## Performance Characteristics

- **Database Query Time**: ~100-500ms (depending on data volume)
- **Chart Generation Time**: ~200-1000ms (4 charts with canvas rendering)
- **PDF Creation Time**: ~50-200ms (jsPDF compilation)
- **Total Response Time**: ~500-2000ms (including database + charts + PDF)
- **Network Transfer**: Varies (PDF size dependent on data)

## Security Measures

1. **Authentication**: JWT token required (authenticateToken middleware)
2. **Authorization**: Only user's own data returned (filtered by device_id)
3. **SQL Injection Prevention**: Parameterized queries used
4. **CORS**: Same-origin requests only
5. **Token Refresh**: Automatic on frontend if token expires
6. **Error Messages**: Generic messages sent to client (detailed logs server-side)

## Verification Checklist

- ✅ Frontend → Backend API endpoint exists
- ✅ Authentication middleware applied
- ✅ Service function properly imported
- ✅ All database tables accessible
- ✅ Chart libraries installed and working
- ✅ PDF generation tested
- ✅ Response headers correct
- ✅ Download triggers on frontend
- ✅ TypeScript compilation successful
- ✅ No circular dependencies
- ✅ Error handling in place
- ✅ Date range filtering working

# Export Service Documentation

## Overview

The `exportService.ts` provides a centralized, reusable service for generating history reports in PDF format with embedded analytics visualizations.

## Architecture

### Service Structure

```
exportService.ts
├── Interfaces (TypeScript types for type safety)
├── Utility Functions
│   ├── calculateHaversineDistance()
│   ├── calculateStatistics()
│   └── Chart Generation Functions (4 separate functions)
├── Main Export Function
│   └── generateHistoryPDF()
```

## Core Functions

### `generateHistoryPDF(options: ExportOptions): Promise<Buffer>`

Main entry point for PDF generation.

**Parameters:**
- `userId` (string): The user requesting the export
- `startDate` (string, optional): Start date for filtering (YYYY-MM-DD)
- `endDate` (string, optional): End date for filtering (YYYY-MM-DD)

**Returns:** Promise<Buffer> - Binary PDF file ready to send as HTTP response

**Flow:**
1. Validates user and retrieves device_id
2. Fetches all data sources (sensors, emergencies, locations, activities)
3. Calculates statistics using helper functions
4. Creates PDF document with:
   - Title and date range header
   - Summary statistics table
   - 4 embedded analytics charts
5. Returns PDF as buffer

### Helper Functions

#### `calculateStatistics()`
Aggregates raw data into meaningful metrics:
- **Peak Activity Time**: Hour with most events (HH:00 format)
- **Peak Activity Count**: Total events in peak hour
- **Total Distance**: Sum of haversine distances between consecutive points
- **Avg Daily Distance**: Total distance ÷ number of unique days
- **Most Frequent Location**: Location with most visits
- **Device Uptime %**: Always 100% if activity logs exist

#### `calculateHaversineDistance(lat1, lon1, lat2, lon2)`
Calculates great-circle distance between two points on Earth using the Haversine formula.
- Uses Earth radius: 6371 km
- Returns distance in kilometers

#### Chart Generation Functions

**1. `generateActivityChart(activityLogs)`**
- **Type**: Bar chart
- **Data**: Activity count per hour (0-23)
- **Color**: Blue (iOS standard)
- **Size**: 500×250px

**2. `generateEventDistributionChart(sensorLogs, emergencyLogs)`**
- **Type**: Doughnut chart
- **Data**: Event type breakdown across all log types
- **Colors**: iOS palette (blue, red, green, orange, purple)
- **Size**: 300×300px

**3. `generateTopLocationsChart(locationLogs)`**
- **Type**: Horizontal bar chart
- **Data**: Top 5 most visited locations by visit count
- **Color**: Green (iOS standard)
- **Size**: 500×200px

**4. `generateDistanceTrendChart(locationLogs)`**
- **Type**: Line chart
- **Data**: Daily distance traveled (km per day)
- **Color**: Orange (iOS standard)
- **Size**: 500×200px
- **Features**: Smooth curves (tension: 0.4), filled area

## PDF Layout

### Page 1
```
History Report
Period: YYYY-MM-DD to YYYY-MM-DD
Generated: [timestamp]

📈 ANALYTICS DASHBOARD
[Summary Statistics Table]
- Peak Activity Time
- Avg Daily Distance
- Most Frequent Location
- Device Uptime

[Activity by Hour Bar Chart]
[Event Distribution Doughnut Chart]
```

### Page 2+
```
[Top 5 Locations Bar Chart]
[Distance Trend Line Chart]
(Auto-pagination when content exceeds page height)
```

## Data Filtering

All database queries use date range filtering:
```sql
AND timestamp BETWEEN '${startDate} 00:00:00' AND '${endDate} 23:59:59'
```

If `startDate` or `endDate` are omitted, all data is included.

## Technology Stack

- **jsPDF**: PDF document generation
- **jspdf-autotable**: Table rendering in PDFs
- **Chart.js**: Chart definitions and rendering
- **canvas**: Server-side chart rendering to image format
- **TypeScript**: Type-safe code with interfaces

## Error Handling

- User validation: 401 if not authenticated
- Device validation: 404 if user has no device assigned
- Chart generation: Wrapped in try-catch to prevent failures
- Service errors: Thrown to controller for HTTP error response

## Type Definitions

```typescript
interface ExportOptions {
  userId: string;
  startDate?: string;
  endDate?: string;
}

interface Statistics {
  peakActivityTime: string;
  peakActivityCount: number;
  totalDistance: number;
  avgDailyDistance: number;
  mostFrequentLocation: string;
  mostFrequentLocationCount: number;
  deviceUptimePercent: number;
}
```

## Usage in Controller

```typescript
import { generateHistoryPDF } from '../services/exportService';

export const exportHistory = async (req: Request, res: Response) => {
  try {
    const pdfBuffer = await generateHistoryPDF({
      userId: req.user?.userId,
      startDate: req.query.startDate,
      endDate: req.query.endDate
    });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="history.pdf"`);
    res.send(pdfBuffer);
  } catch (error) {
    res.status(500).json({ message: 'Export failed', error });
  }
};
```

## Performance Considerations

- **Chart Generation**: Canvas rendering can be CPU-intensive for large datasets
- **Database Queries**: Uses Promise.all() for parallel data fetching
- **Memory**: PDF buffer stored in memory before sending
- **Page Breaks**: Automatic pagination prevents oversized PDFs

## Future Enhancements

1. **Caching**: Cache generated PDFs for repeated date ranges
2. **Streaming**: Stream PDF response instead of buffering
3. **Custom Themes**: Support user-selected color schemes
4. **Additional Charts**: Heart rate zones, activity type breakdown, etc.
5. **Data Export**: Option to export underlying data as CSV alongside PDF

## Dependencies

Ensure these packages are installed in package.json:
```json
{
  "dependencies": {
    "jspdf": "^2.x.x",
    "jspdf-autotable": "^3.x.x",
    "chart.js": "^4.x.x",
    "canvas": "^2.x.x"
  }
}
```

Install with legacy peer deps flag if needed:
```bash
npm install --legacy-peer-deps
```

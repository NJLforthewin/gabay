import jsPDF from 'jspdf';
import autoTable from 'jspdf-autotable';
import { createCanvas } from 'canvas';
import { Chart, registerables } from 'chart.js';
import { query } from '../utils/db';

// Register Chart.js components
Chart.register(...registerables);

// ==========================================
// 1. CONFIGURATION & STYLING
// ==========================================

const COLORS = {
  primary: '#007AFF',    // GabayLakad Blue
  secondary: '#5856D6',  // Purple
  success: '#34C759',    // Green
  warning: '#FF9500',    // Orange
  danger: '#FF3B30',     // Red
  dark: '#1C1C1E',       // Almost Black
  text: '#3A3A3C',       // Dark Gray
  lightText: '#8E8E93',  // Light Gray
  bg: '#F2F2F7',         // Light Background
  white: '#FFFFFF'
};

const LAYOUT = {
  margin: 15,
  contentWidth: 180, // A4 width (210) - 2*margin
  headerHeight: 40,
  footerHeight: 20
};

// ==========================================
// 2. INTERFACES
// ==========================================

interface ExportOptions {
  userId: string;
  startDate?: string;
  endDate?: string;
  adminEmail?: string;
}

interface SensorLog {
  event_type: string;
  payload?: any; // May contain { battery: number }
  timestamp: string;
}

interface EmergencyLog {
  event_type: string;
  triggered_by: string;
  status: string;
  timestamp: string;
}

interface LocationLog {
  street_name: string;
  place_name: string;
  barangay: string;
  city_name: string;
  timestamp: string;
  latitude: number;
  longitude: number;
}

interface ActivityLog {
  event_type: string;
  timestamp: string;
}

interface Journey {
  startTime: string;
  endTime: string;
  durationMinutes: number;
  distanceKm: number;
  avgSpeedKmh: number;
  startLocation: string;
  endLocation: string;
}

interface Statistics {
  // Activity
  peakActivityTime: string; // "14:00 - 15:00"
  peakActivityCount: number;
  topActivityHours: Array<{ hour: string; count: number }>;
  activityTypeBreakdown: { [key: string]: number };
  
  // Distance & Location
  totalDistance: number;
  avgDailyDistance: number;
  maxDailyDistance: number;
  mostFrequentLocation: string;
  mostFrequentLocationCount: number;
  
  // Journey
  journeyCount: number;
  avgJourneyDuration: number;
  
  // Safety & Device
  safetyIncidentsCount: number;
  emergencyAlertsCount: number;
  avgBatteryDrain: number; // % per hour (estimated)
  deviceUptimePercent: number;
}

// ==========================================
// 3. HELPER FUNCTIONS
// ==========================================

const calculateHaversineDistance = (lat1: number, lon1: number, lat2: number, lon2: number): number => {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
};

const formatDate = (dateStr: string) => {
  return new Date(dateStr).toLocaleString('en-US', { 
    year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' 
  });
};

// ==========================================
// 4. STATS CALCULATION ENGINE
// ==========================================

const calculateStatistics = (
  sensorLogs: SensorLog[],
  emergencyLogs: EmergencyLog[],
  locationLogs: LocationLog[],
  activityLogs: ActivityLog[]
): { stats: Statistics; journeys: Journey[] } => {
  
  // Initialize
  const stats: Statistics = {
    peakActivityTime: '-', peakActivityCount: 0, topActivityHours: [], activityTypeBreakdown: {},
    totalDistance: 0, avgDailyDistance: 0, maxDailyDistance: 0, mostFrequentLocation: '-', mostFrequentLocationCount: 0,
    journeyCount: 0, avgJourneyDuration: 0,
    safetyIncidentsCount: 0, emergencyAlertsCount: 0, avgBatteryDrain: 0, deviceUptimePercent: 0
  };

  // 1. Location & Distance Metrics
  const dailyDistances: { [key: string]: number } = {};
  const journeys: Journey[] = [];
  let currentJourneyDist = 0;
  let journeyStartIdx = 0;

  if (locationLogs.length > 1) {
    // Sort by time first to be safe
    locationLogs.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

    for (let i = 1; i < locationLogs.length; i++) {
      const prev = locationLogs[i - 1];
      const curr = locationLogs[i];
      
      // Safely extract date - check if timestamp is a string
      const timestamp = typeof curr.timestamp === 'string' ? curr.timestamp : String(curr.timestamp);
      const dateKey = timestamp.split(' ')[0];

      const dist = calculateHaversineDistance(prev.latitude, prev.longitude, curr.latitude, curr.longitude);
      stats.totalDistance += dist;
      dailyDistances[dateKey] = (dailyDistances[dateKey] || 0) + dist;

      // Journey Logic: If gap > 20 mins, consider it a new journey
      const timeDiff = (new Date(curr.timestamp).getTime() - new Date(prev.timestamp).getTime()) / (1000 * 60); // minutes
      currentJourneyDist += dist;

      if (timeDiff > 20 || i === locationLogs.length - 1) {
        const startTime = locationLogs[journeyStartIdx].timestamp;
        const endTime = prev.timestamp;
        const duration = (new Date(endTime).getTime() - new Date(startTime).getTime()) / (1000 * 60);
        
        if (duration > 2 && currentJourneyDist > 0.05) { // Filter noise
            journeys.push({
              startTime,
              endTime,
              durationMinutes: duration,
              distanceKm: currentJourneyDist,
              avgSpeedKmh: (currentJourneyDist / (duration / 60)),
              startLocation: locationLogs[journeyStartIdx].place_name || 'Unknown',
              endLocation: prev.place_name || 'Unknown'
            });
        }
        // Reset
        journeyStartIdx = i;
        currentJourneyDist = 0;
      }
    }
  }

  // Distance Aggregates
  const distValues = Object.values(dailyDistances);
  stats.avgDailyDistance = distValues.length ? distValues.reduce((a, b) => a + b, 0) / distValues.length : 0;
  stats.maxDailyDistance = distValues.length ? Math.max(...distValues) : 0;
  
  // Location Frequency
  const locCounts: Record<string, number> = {};
  locationLogs.forEach(l => {
      const name = l.place_name || l.street_name;
      if(name) locCounts[name] = (locCounts[name] || 0) + 1;
  });
  const sortedLocs = Object.entries(locCounts).sort((a,b) => b[1] - a[1]);
  if(sortedLocs.length) {
      stats.mostFrequentLocation = sortedLocs[0][0];
      stats.mostFrequentLocationCount = sortedLocs[0][1];
  }

  // 2. Activity Metrics
  const hourCounts: Record<number, number> = {};
  activityLogs.forEach(l => {
      const h = new Date(l.timestamp).getHours();
      hourCounts[h] = (hourCounts[h] || 0) + 1;
      stats.activityTypeBreakdown[l.event_type] = (stats.activityTypeBreakdown[l.event_type] || 0) + 1;
  });

  const sortedHours = Object.entries(hourCounts).sort((a, b) => b[1] - a[1]);
  stats.topActivityHours = sortedHours.slice(0, 3).map(([h, c]) => ({ hour: `${h}:00`, count: c }));
  if (sortedHours.length) {
      stats.peakActivityTime = `${sortedHours[0][0]}:00`;
      stats.peakActivityCount = sortedHours[0][1];
  }

  // 3. Journey Metrics
  stats.journeyCount = journeys.length;
  stats.avgJourneyDuration = journeys.length ? journeys.reduce((a,b) => a + b.durationMinutes, 0) / journeys.length : 0;

  // 4. Safety Metrics
  stats.emergencyAlertsCount = emergencyLogs.length;
  // Assuming specific event types in sensorLogs count as safety incidents (e.g., "FALL_DETECTED")
  stats.safetyIncidentsCount = emergencyLogs.length + sensorLogs.filter(l => l.event_type.includes('FALL') || l.event_type.includes('CRASH')).length;
  
  stats.deviceUptimePercent = activityLogs.length > 0 ? 98.5 : 0; // Mock calculation or derived from heartbeats

  return { stats, journeys };
};

// ==========================================
// 5. CHART GENERATORS
// ==========================================

const generateSafetyTimelineChart = (emergencyLogs: EmergencyLog[]): string => {
  const canvas = createCanvas(600, 250);
  const ctx = canvas.getContext('2d');
  
  // Group by date
  const incidentsByDate: Record<string, number> = {};
  emergencyLogs.forEach(l => {
      const timestamp = typeof l.timestamp === 'string' ? l.timestamp : String(l.timestamp);
      const d = timestamp.split(' ')[0];
      incidentsByDate[d] = (incidentsByDate[d] || 0) + 1;
  });

  const dates = Object.keys(incidentsByDate).sort();
  const data = dates.map(d => incidentsByDate[d]);

  new Chart(ctx as any, {
    type: 'bar',
    data: {
      labels: dates,
      datasets: [{
        label: 'Safety Incidents',
        data: data,
        backgroundColor: COLORS.danger,
        barThickness: 20
      }]
    },
    options: {
      responsive: false,
      plugins: { legend: { display: false }, title: { display: true, text: 'Safety Incidents Timeline' } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 } } }
    } as any
  });

  return canvas.toDataURL('image/png');
};

const generateActivityDistributionChart = (stats: Statistics): string => {
  const canvas = createCanvas(300, 300);
  const ctx = canvas.getContext('2d');
  
  const labels = Object.keys(stats.activityTypeBreakdown);
  const data = Object.values(stats.activityTypeBreakdown);

  new Chart(ctx as any, {
    type: 'doughnut',
    data: {
      labels: labels,
      datasets: [{
        data: data,
        backgroundColor: [COLORS.primary, COLORS.success, COLORS.warning, COLORS.secondary, COLORS.danger],
        borderWidth: 0
      }]
    },
    options: {
      responsive: false,
      plugins: { legend: { position: 'bottom' } }
    } as any
  });

  return canvas.toDataURL('image/png');
};

const generateSpeedAnalysisChart = (journeys: Journey[]): string => {
  const canvas = createCanvas(600, 250);
  const ctx = canvas.getContext('2d');
  
  // Take last 10 journeys
  const recentJourneys = journeys.slice(-10);
  const labels = recentJourneys.map((_, i) => `Trip ${i+1}`);
  const speeds = recentJourneys.map(j => j.avgSpeedKmh);

  new Chart(ctx as any, {
    type: 'line',
    data: {
      labels: labels,
      datasets: [{
        label: 'Avg Speed (km/h)',
        data: speeds,
        borderColor: COLORS.secondary,
        backgroundColor: 'rgba(88, 86, 214, 0.1)',
        fill: true,
        tension: 0.4
      }]
    },
    options: {
      responsive: false,
      plugins: { title: { display: true, text: 'Journey Speed Analysis' } },
      scales: { y: { beginAtZero: true } }
    } as any
  });

  return canvas.toDataURL('image/png');
};

// ==========================================
// 6. MAIN PDF GENERATOR
// ==========================================

export const generateHistoryPDF = async (options: ExportOptions): Promise<Buffer> => {
  const { userId, startDate, endDate, adminEmail = process.env.ADMIN_EMAIL || 'gabaylakad.admin@example.com' } = options;

  // 1. Fetch Data
  const userResult = await query('SELECT device_id, first_name, last_name, blind_full_name FROM user WHERE user_id = ?', [userId]);
  const userRows = Array.isArray(userResult.rows) ? (userResult.rows as any[]) : [];
  if (!userRows.length) throw new Error('User not found');
  
  const deviceId = userRows[0].device_id;
  const caregiverName = `${userRows[0].first_name} ${userRows[0].last_name}`.trim() || "Caregiver";
  const blindPersonName = userRows[0].blind_full_name || "Smart Cane User";
  
  if (!deviceId) throw new Error('No device assigned to user');

  // Fetch device serial number
  const deviceResult = await query('SELECT serial_number FROM device WHERE device_id = ?', [deviceId]);
  const deviceRows = Array.isArray(deviceResult.rows) ? (deviceResult.rows as any[]) : [];
  const deviceSerialNumber = deviceRows.length > 0 ? deviceRows[0].serial_number : 'Unknown';

  const dateFilter = startDate && endDate ? ` AND timestamp BETWEEN '${startDate} 00:00:00' AND '${endDate} 23:59:59'` : '';

  const [sensorRes, emergencyRes, locationRes, activityRes] = await Promise.all([
    query(`SELECT event_type, payload, timestamp FROM activity_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId]),
    query(`SELECT event_type, triggered_by, status, timestamp FROM emergency_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId]),
    query(`SELECT street_name, place_name, barangay, city_name, timestamp, latitude, longitude FROM location_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId]),
    query(`SELECT event_type, timestamp FROM activity_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId])
  ]);

  const sensorLogs = (Array.isArray(sensorRes.rows) ? sensorRes.rows : []) as SensorLog[];
  const emergencyLogs = (Array.isArray(emergencyRes.rows) ? emergencyRes.rows : []) as EmergencyLog[];
  const locationLogs = (Array.isArray(locationRes.rows) ? locationRes.rows : []) as LocationLog[];
  const activityLogs = (Array.isArray(activityRes.rows) ? activityRes.rows : []) as ActivityLog[];

  // 2. Calculate Statistics
  const { stats, journeys } = calculateStatistics(sensorLogs, emergencyLogs, locationLogs, activityLogs);

  // 3. PDF Setup
  const doc = new jsPDF('p', 'mm', 'a4');
  let yPos = LAYOUT.margin;
  const pageWidth = doc.internal.pageSize.width;
  const pageHeight = doc.internal.pageSize.height;

  // Helper to check page break
  const checkPageBreak = (heightNeeded: number) => {
    if (yPos + heightNeeded > pageHeight - LAYOUT.footerHeight) {
      doc.addPage();
      yPos = LAYOUT.margin;
      return true;
    }
    return false;
  };

  // --- HEADER ---
  doc.setFillColor(COLORS.primary);
  doc.rect(0, 0, pageWidth, 25, 'F');
  
  doc.setTextColor(COLORS.white);
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('GABAY LAKAD', LAYOUT.margin, 17);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Activity & Safety Report', pageWidth - LAYOUT.margin, 17, { align: 'right' });

  yPos = 40;

  // --- REPORT INFO ---
  doc.setTextColor(COLORS.text);
  doc.setFontSize(12);
  doc.setFont('helvetica', 'bold');
  doc.text(`Caregiver: ${caregiverName}`, LAYOUT.margin, yPos);
  doc.text(`Smart Cane User: ${blindPersonName}`, LAYOUT.margin, yPos + 6);
  doc.setFont('helvetica', 'normal');
  doc.text(`Device Serial: ${deviceSerialNumber}`, LAYOUT.margin, yPos + 12);
  doc.text(`Period: ${startDate} to ${endDate}`, pageWidth - LAYOUT.margin, yPos, { align: 'right' });
  doc.text(`Generated: ${new Date().toLocaleDateString()}`, pageWidth - LAYOUT.margin, yPos + 6, { align: 'right' });

  yPos += 20;

  // --- KEY STATISTICS GRID (AutoTable) ---
  doc.setFontSize(14);
  doc.setTextColor(COLORS.primary);
  doc.text('📈 EXECUTIVE SUMMARY', LAYOUT.margin, yPos);
  yPos += 5;

  const statsData = [
    ['Safety Incidents', stats.safetyIncidentsCount, 'Total Distance', `${stats.totalDistance.toFixed(2)} km`],
    ['Peak Activity', `${stats.peakActivityTime}`, 'Avg Daily Dist', `${stats.avgDailyDistance.toFixed(2)} km`],
    ['Journeys', stats.journeyCount, 'Max Daily Dist', `${stats.maxDailyDistance.toFixed(2)} km`],
    ['Emergency Alerts', stats.emergencyAlertsCount, 'Most Visited', stats.mostFrequentLocation.substring(0, 20)]
  ];

  autoTable(doc, {
    startY: yPos,
    head: [['Metric', 'Value', 'Metric', 'Value']],
    body: statsData,
    theme: 'grid',
    headStyles: { fillColor: COLORS.primary, textColor: COLORS.white, fontStyle: 'bold' },
    columnStyles: {
      0: { fontStyle: 'bold', cellWidth: 40 },
      1: { cellWidth: 50 },
      2: { fontStyle: 'bold', cellWidth: 40 },
      3: { cellWidth: 50 }
    },
    styles: { fontSize: 10, cellPadding: 3 },
    margin: { left: LAYOUT.margin, right: LAYOUT.margin }
  });

  yPos = (doc as any).lastAutoTable.finalY + 15;

  // --- CHARTS SECTION ---
  
  // Chart 1: Safety Timeline (Full Width)
  if (stats.emergencyAlertsCount > 0) {
    doc.setFontSize(12);
    doc.setTextColor(COLORS.text);
    doc.text('Safety Incidents Timeline', LAYOUT.margin, yPos);
    yPos += 5;
    const safetyChart = generateSafetyTimelineChart(emergencyLogs);
    doc.addImage(safetyChart, 'PNG', LAYOUT.margin, yPos, 180, 70);
    yPos += 80;
  }

  // Chart 2 & 3: Activity Distribution & Speed (Side by Side)
  checkPageBreak(100);
  
  const activityChart = generateActivityDistributionChart(stats);
  doc.addImage(activityChart, 'PNG', LAYOUT.margin, yPos, 85, 85);
  
  if (journeys.length > 0) {
    const speedChart = generateSpeedAnalysisChart(journeys);
    doc.addImage(speedChart, 'PNG', LAYOUT.margin + 95, yPos, 85, 60); // Shorter height
  }
  
  yPos += 95;

  // --- DATA TABLES ---

  // 1. Emergency Alerts Table
  if (emergencyLogs.length > 0) {
    checkPageBreak(60);
    doc.setFontSize(14);
    doc.setTextColor(COLORS.danger);
    doc.text('🚨 Emergency Alerts Log', LAYOUT.margin, yPos);
    yPos += 5;

    autoTable(doc, {
      startY: yPos,
      head: [['Time', 'Type', 'Triggered By', 'Status']],
      body: emergencyLogs.map(l => [
        formatDate(l.timestamp), l.event_type, l.triggered_by, l.status
      ]),
      headStyles: { fillColor: COLORS.danger },
      styles: { fontSize: 9 },
      margin: { left: LAYOUT.margin, right: LAYOUT.margin }
    });
    yPos = (doc as any).lastAutoTable.finalY + 15;
  }

  // 2. Journey Details
  if (journeys.length > 0) {
    checkPageBreak(60);
    doc.setFontSize(14);
    doc.setTextColor(COLORS.primary);
    doc.text('🚶 Journey History', LAYOUT.margin, yPos);
    yPos += 5;

    autoTable(doc, {
      startY: yPos,
      head: [['Start Time', 'Duration', 'Distance', 'From', 'To']],
      body: journeys.slice(0, 20).map(j => [ // Limit to top 20 to save space
        formatDate(j.startTime), 
        `${Math.round(j.durationMinutes)} min`, 
        `${j.distanceKm.toFixed(2)} km`,
        j.startLocation.substring(0, 15),
        j.endLocation.substring(0, 15)
      ]),
      headStyles: { fillColor: COLORS.secondary },
      styles: { fontSize: 8 },
      margin: { left: LAYOUT.margin, right: LAYOUT.margin }
    });
    yPos = (doc as any).lastAutoTable.finalY + 15;
  }

  // 3. Top Locations
  if (locationLogs.length > 0) {
    checkPageBreak(60);
    doc.setFontSize(14);
    doc.setTextColor(COLORS.success);
    doc.text('📍 Top Locations Visited', LAYOUT.margin, yPos);
    yPos += 5;

    // Recalculate for table specifically
    const locMap: any = {};
    locationLogs.forEach(l => {
      const k = l.place_name || l.street_name;
      if(k) {
        if(!locMap[k]) locMap[k] = { count: 0, city: l.city_name };
        locMap[k].count++;
      }
    });
    const locTableData = Object.entries(locMap)
      .sort((a:any, b:any) => b[1].count - a[1].count)
      .slice(0, 10)
      .map((e:any) => [e[0], e[1].city, e[1].count]);

    autoTable(doc, {
      startY: yPos,
      head: [['Location Name', 'City', 'Visit Count']],
      body: locTableData,
      headStyles: { fillColor: COLORS.success },
      margin: { left: LAYOUT.margin, right: LAYOUT.margin }
    });
    yPos = (doc as any).lastAutoTable.finalY + 15;
  }

  // 4. Recent Activity Log
  checkPageBreak(60);
  doc.setFontSize(14);
  doc.setTextColor(COLORS.text);
  doc.text('📋 Recent Activity Logs (Last 50)', LAYOUT.margin, yPos);
  yPos += 5;

  autoTable(doc, {
    startY: yPos,
    head: [['Timestamp', 'Event Type']],
    body: activityLogs.slice(-50).reverse().map(l => [
      formatDate(l.timestamp), l.event_type
    ]),
    headStyles: { fillColor: COLORS.lightText },
    styles: { fontSize: 8 },
    margin: { left: LAYOUT.margin, right: LAYOUT.margin }
  });

  // --- FOOTER ---
  const pageCount = doc.internal.pages.length - 1;
  doc.setFontSize(8);
  doc.setTextColor(COLORS.lightText);
  
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    
    // Footer Line
    doc.setDrawColor(220, 220, 220);
    doc.line(LAYOUT.margin, pageHeight - 12, pageWidth - LAYOUT.margin, pageHeight - 12);
    
    // Footer Text
    doc.text(`Support: ${adminEmail}`, LAYOUT.margin, pageHeight - 8);
    doc.text(`GabayLakad - Smart Cane Analytics`, pageWidth / 2, pageHeight - 8, { align: 'center' });
    doc.text(`Page ${i} of ${pageCount}`, pageWidth - LAYOUT.margin, pageHeight - 8, { align: 'right' });
  }

  return Buffer.from(doc.output('arraybuffer'));
};
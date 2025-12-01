"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateHistoryPDF = void 0;
const jspdf_1 = __importDefault(require("jspdf"));
const jspdf_autotable_1 = __importDefault(require("jspdf-autotable"));
const canvas_1 = require("canvas");
const chart_js_1 = require("chart.js");
const db_1 = require("../utils/db");
// Register Chart.js components
chart_js_1.Chart.register(...chart_js_1.registerables);
// ==========================================
// 1. CONFIGURATION & STYLING
// ==========================================
const COLORS = {
    primary: '#007AFF',
    secondary: '#5856D6',
    success: '#34C759',
    warning: '#FF9500',
    danger: '#FF3B30',
    dark: '#1C1C1E',
    text: '#3A3A3C',
    lightText: '#8E8E93',
    bg: '#F2F2F7',
    white: '#FFFFFF'
};
const LAYOUT = {
    margin: 15,
    contentWidth: 180,
    headerHeight: 40,
    footerHeight: 20
};
// ==========================================
// 3. HELPER FUNCTIONS
// ==========================================
const calculateHaversineDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
        Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
};
const formatDate = (dateStr) => {
    return new Date(dateStr).toLocaleString('en-US', {
        year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
};
// ==========================================
// 4. STATS CALCULATION ENGINE
// ==========================================
const calculateStatistics = (sensorLogs, emergencyLogs, locationLogs, activityLogs) => {
    // Initialize
    const stats = {
        peakActivityTime: '-', peakActivityCount: 0, topActivityHours: [], activityTypeBreakdown: {},
        totalDistance: 0, avgDailyDistance: 0, maxDailyDistance: 0, mostFrequentLocation: '-', mostFrequentLocationCount: 0,
        journeyCount: 0, avgJourneyDuration: 0,
        safetyIncidentsCount: 0, emergencyAlertsCount: 0, avgBatteryDrain: 0, deviceUptimePercent: 0
    };
    // 1. Location & Distance Metrics
    const dailyDistances = {};
    const journeys = [];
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
    const locCounts = {};
    locationLogs.forEach(l => {
        const name = l.place_name || l.street_name;
        if (name)
            locCounts[name] = (locCounts[name] || 0) + 1;
    });
    const sortedLocs = Object.entries(locCounts).sort((a, b) => b[1] - a[1]);
    if (sortedLocs.length) {
        stats.mostFrequentLocation = sortedLocs[0][0];
        stats.mostFrequentLocationCount = sortedLocs[0][1];
    }
    // 2. Activity Metrics
    const hourCounts = {};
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
    stats.avgJourneyDuration = journeys.length ? journeys.reduce((a, b) => a + b.durationMinutes, 0) / journeys.length : 0;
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
const generateSafetyTimelineChart = (emergencyLogs) => {
    const canvas = (0, canvas_1.createCanvas)(600, 250);
    const ctx = canvas.getContext('2d');
    // Group by date
    const incidentsByDate = {};
    emergencyLogs.forEach(l => {
        const timestamp = typeof l.timestamp === 'string' ? l.timestamp : String(l.timestamp);
        const d = timestamp.split(' ')[0];
        incidentsByDate[d] = (incidentsByDate[d] || 0) + 1;
    });
    const dates = Object.keys(incidentsByDate).sort();
    const data = dates.map(d => incidentsByDate[d]);
    new chart_js_1.Chart(ctx, {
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
        }
    });
    return canvas.toDataURL('image/png');
};
const generateActivityDistributionChart = (stats) => {
    const canvas = (0, canvas_1.createCanvas)(300, 300);
    const ctx = canvas.getContext('2d');
    const labels = Object.keys(stats.activityTypeBreakdown);
    const data = Object.values(stats.activityTypeBreakdown);
    new chart_js_1.Chart(ctx, {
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
        }
    });
    return canvas.toDataURL('image/png');
};
const generateSpeedAnalysisChart = (journeys) => {
    const canvas = (0, canvas_1.createCanvas)(600, 250);
    const ctx = canvas.getContext('2d');
    // Take last 10 journeys
    const recentJourneys = journeys.slice(-10);
    const labels = recentJourneys.map((_, i) => `Trip ${i + 1}`);
    const speeds = recentJourneys.map(j => j.avgSpeedKmh);
    new chart_js_1.Chart(ctx, {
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
        }
    });
    return canvas.toDataURL('image/png');
};
// ==========================================
// 6. MAIN PDF GENERATOR
// ==========================================
const generateHistoryPDF = (options) => __awaiter(void 0, void 0, void 0, function* () {
    const { userId, startDate, endDate, adminEmail = process.env.ADMIN_EMAIL || 'gabaylakad.admin@example.com' } = options;
    // 1. Fetch Data
    const userResult = yield (0, db_1.query)('SELECT device_id, first_name, last_name, blind_full_name FROM user WHERE user_id = ?', [userId]);
    const userRows = Array.isArray(userResult.rows) ? userResult.rows : [];
    if (!userRows.length)
        throw new Error('User not found');
    const deviceId = userRows[0].device_id;
    const caregiverName = `${userRows[0].first_name} ${userRows[0].last_name}`.trim() || "Caregiver";
    const blindPersonName = userRows[0].blind_full_name || "Smart Cane User";
    if (!deviceId)
        throw new Error('No device assigned to user');
    // Fetch device serial number
    const deviceResult = yield (0, db_1.query)('SELECT serial_number FROM device WHERE device_id = ?', [deviceId]);
    const deviceRows = Array.isArray(deviceResult.rows) ? deviceResult.rows : [];
    const deviceSerialNumber = deviceRows.length > 0 ? deviceRows[0].serial_number : 'Unknown';
    const dateFilter = startDate && endDate ? ` AND timestamp BETWEEN '${startDate} 00:00:00' AND '${endDate} 23:59:59'` : '';
    const [sensorRes, emergencyRes, locationRes, activityRes] = yield Promise.all([
        (0, db_1.query)(`SELECT event_type, payload, timestamp FROM activity_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId]),
        (0, db_1.query)(`SELECT event_type, triggered_by, status, timestamp FROM emergency_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId]),
        (0, db_1.query)(`SELECT street_name, place_name, barangay, city_name, timestamp, latitude, longitude FROM location_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId]),
        (0, db_1.query)(`SELECT event_type, timestamp FROM activity_log WHERE device_id = ? ${dateFilter} ORDER BY timestamp ASC`, [deviceId])
    ]);
    const sensorLogs = (Array.isArray(sensorRes.rows) ? sensorRes.rows : []);
    const emergencyLogs = (Array.isArray(emergencyRes.rows) ? emergencyRes.rows : []);
    const locationLogs = (Array.isArray(locationRes.rows) ? locationRes.rows : []);
    const activityLogs = (Array.isArray(activityRes.rows) ? activityRes.rows : []);
    // 2. Calculate Statistics
    const { stats, journeys } = calculateStatistics(sensorLogs, emergencyLogs, locationLogs, activityLogs);
    // 3. PDF Setup
    const doc = new jspdf_1.default('p', 'mm', 'a4');
    let yPos = LAYOUT.margin;
    const pageWidth = doc.internal.pageSize.width;
    const pageHeight = doc.internal.pageSize.height;
    // Helper to check page break
    const checkPageBreak = (heightNeeded) => {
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
    (0, jspdf_autotable_1.default)(doc, {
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
    yPos = doc.lastAutoTable.finalY + 15;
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
        (0, jspdf_autotable_1.default)(doc, {
            startY: yPos,
            head: [['Time', 'Type', 'Triggered By', 'Status']],
            body: emergencyLogs.map(l => [
                formatDate(l.timestamp), l.event_type, l.triggered_by, l.status
            ]),
            headStyles: { fillColor: COLORS.danger },
            styles: { fontSize: 9 },
            margin: { left: LAYOUT.margin, right: LAYOUT.margin }
        });
        yPos = doc.lastAutoTable.finalY + 15;
    }
    // 2. Journey Details
    if (journeys.length > 0) {
        checkPageBreak(60);
        doc.setFontSize(14);
        doc.setTextColor(COLORS.primary);
        doc.text('🚶 Journey History', LAYOUT.margin, yPos);
        yPos += 5;
        (0, jspdf_autotable_1.default)(doc, {
            startY: yPos,
            head: [['Start Time', 'Duration', 'Distance', 'From', 'To']],
            body: journeys.slice(0, 20).map(j => [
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
        yPos = doc.lastAutoTable.finalY + 15;
    }
    // 3. Top Locations
    if (locationLogs.length > 0) {
        checkPageBreak(60);
        doc.setFontSize(14);
        doc.setTextColor(COLORS.success);
        doc.text('📍 Top Locations Visited', LAYOUT.margin, yPos);
        yPos += 5;
        // Recalculate for table specifically
        const locMap = {};
        locationLogs.forEach(l => {
            const k = l.place_name || l.street_name;
            if (k) {
                if (!locMap[k])
                    locMap[k] = { count: 0, city: l.city_name };
                locMap[k].count++;
            }
        });
        const locTableData = Object.entries(locMap)
            .sort((a, b) => b[1].count - a[1].count)
            .slice(0, 10)
            .map((e) => [e[0], e[1].city, e[1].count]);
        (0, jspdf_autotable_1.default)(doc, {
            startY: yPos,
            head: [['Location Name', 'City', 'Visit Count']],
            body: locTableData,
            headStyles: { fillColor: COLORS.success },
            margin: { left: LAYOUT.margin, right: LAYOUT.margin }
        });
        yPos = doc.lastAutoTable.finalY + 15;
    }
    // 4. Recent Activity Log
    checkPageBreak(60);
    doc.setFontSize(14);
    doc.setTextColor(COLORS.text);
    doc.text('📋 Recent Activity Logs (Last 50)', LAYOUT.margin, yPos);
    yPos += 5;
    (0, jspdf_autotable_1.default)(doc, {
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
});
exports.generateHistoryPDF = generateHistoryPDF;

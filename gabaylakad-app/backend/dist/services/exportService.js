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
chart_js_1.Chart.register(...chart_js_1.registerables);
/**
 * Calculate distance between two geographical points using Haversine formula
 */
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
/**
 * Calculate overall statistics from activity logs
 */
const calculateStatistics = (sensorLogs, emergencyLogs, locationLogs, activityLogs) => {
    let totalDistance = 0;
    let peakActivityTime = '-';
    let peakActivityCount = 0;
    let mostFrequentLocation = '-';
    let mostFrequentLocationCount = 0;
    let deviceUptimePercent = 0;
    // Calculate total distance from location logs
    if (locationLogs.length > 0) {
        for (let i = 1; i < locationLogs.length; i++) {
            const lat1 = locationLogs[i - 1].latitude;
            const lon1 = locationLogs[i - 1].longitude;
            const lat2 = locationLogs[i].latitude;
            const lon2 = locationLogs[i].longitude;
            if (lat1 && lon1 && lat2 && lon2) {
                totalDistance += calculateHaversineDistance(lat1, lon1, lat2, lon2);
            }
        }
    }
    // Calculate average daily distance
    let avgDailyDistance = 0;
    if (locationLogs.length > 0) {
        const uniqueDays = new Set(locationLogs.map((log) => { var _a; return (_a = log.timestamp) === null || _a === void 0 ? void 0 : _a.split(' ')[0]; })).size;
        avgDailyDistance = uniqueDays > 0 ? totalDistance / uniqueDays : 0;
    }
    // Get peak activity time from activity logs
    const activityByHour = {};
    activityLogs.forEach((log) => {
        if (log.timestamp) {
            const hour = new Date(log.timestamp).getHours();
            activityByHour[hour] = (activityByHour[hour] || 0) + 1;
        }
    });
    const maxHourEntry = Object.entries(activityByHour).sort((a, b) => b[1] - a[1])[0];
    if (maxHourEntry) {
        peakActivityTime = `${String(maxHourEntry[0]).padStart(2, '0')}:00`;
        peakActivityCount = maxHourEntry[1];
    }
    // Get most frequent location
    const locationCounts = {};
    locationLogs.forEach((log) => {
        const key = `${log.place_name || log.street_name || 'Unknown'}`;
        locationCounts[key] = (locationCounts[key] || 0) + 1;
    });
    const topLocationEntry = Object.entries(locationCounts).sort((a, b) => b[1] - a[1])[0];
    if (topLocationEntry) {
        mostFrequentLocation = topLocationEntry[0];
        mostFrequentLocationCount = topLocationEntry[1];
    }
    // Calculate device uptime (based on activity logs presence)
    if (activityLogs.length > 0) {
        deviceUptimePercent = 100;
    }
    return {
        peakActivityTime,
        peakActivityCount,
        totalDistance,
        avgDailyDistance,
        mostFrequentLocation,
        mostFrequentLocationCount,
        deviceUptimePercent
    };
};
/**
 * Generate activity chart (bar chart by hour)
 */
const generateActivityChart = (activityLogs) => {
    const activityByHour = {};
    activityLogs.forEach((log) => {
        if (log.timestamp) {
            const hour = new Date(log.timestamp).getHours();
            activityByHour[hour] = (activityByHour[hour] || 0) + 1;
        }
    });
    const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`);
    const data = hours.map((_, i) => activityByHour[i] || 0);
    const canvas = (0, canvas_1.createCanvas)(500, 250);
    const ctx = canvas.getContext('2d');
    new chart_js_1.Chart(ctx, {
        type: 'bar',
        data: {
            labels: hours,
            datasets: [
                {
                    label: 'Activity Events by Hour',
                    data: data,
                    backgroundColor: 'rgba(0, 122, 255, 0.7)',
                    borderColor: 'rgba(0, 122, 255, 1)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            responsive: false,
            plugins: { legend: { display: false } },
            scales: { y: { beginAtZero: true } }
        }
    });
    return canvas.toDataURL('image/png');
};
/**
 * Generate event distribution chart (doughnut chart)
 */
const generateEventDistributionChart = (sensorLogs, emergencyLogs) => {
    const eventCounts = {};
    sensorLogs.forEach((log) => {
        const type = log.event_type || 'Unknown';
        eventCounts[type] = (eventCounts[type] || 0) + 1;
    });
    emergencyLogs.forEach((log) => {
        const type = log.event_type || 'Unknown';
        eventCounts[type] = (eventCounts[type] || 0) + 1;
    });
    const labels = Object.keys(eventCounts);
    const dataPoints = Object.values(eventCounts);
    const canvas = (0, canvas_1.createCanvas)(300, 300);
    const ctx = canvas.getContext('2d');
    new chart_js_1.Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [
                {
                    data: dataPoints,
                    backgroundColor: [
                        'rgba(0, 122, 255, 0.8)',
                        'rgba(255, 59, 48, 0.8)',
                        'rgba(52, 199, 89, 0.8)',
                        'rgba(255, 149, 0, 0.8)',
                        'rgba(175, 82, 222, 0.8)'
                    ]
                }
            ]
        },
        options: {
            responsive: false,
            plugins: { legend: { position: 'bottom' } }
        }
    });
    return canvas.toDataURL('image/png');
};
/**
 * Generate top locations chart (horizontal bar chart)
 */
const generateTopLocationsChart = (locationLogs) => {
    const locationCounts = {};
    locationLogs.forEach((log) => {
        const key = `${log.place_name || log.street_name || 'Unknown'}`;
        locationCounts[key] = (locationCounts[key] || 0) + 1;
    });
    const topLocations = Object.entries(locationCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);
    const labels = topLocations.map((l) => l[0].substring(0, 20));
    const data = topLocations.map((l) => l[1]);
    const canvas = (0, canvas_1.createCanvas)(500, 200);
    const ctx = canvas.getContext('2d');
    new chart_js_1.Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Visit Count',
                    data: data,
                    backgroundColor: 'rgba(52, 199, 89, 0.7)',
                    borderColor: 'rgba(52, 199, 89, 1)',
                    borderWidth: 1
                }
            ]
        },
        options: {
            indexAxis: 'y',
            responsive: false,
            plugins: { legend: { display: false } },
            scales: { x: { beginAtZero: true } }
        }
    });
    return canvas.toDataURL('image/png');
};
/**
 * Generate daily distance trend chart (line chart)
 */
const generateDistanceTrendChart = (locationLogs) => {
    var _a;
    const dailyDistances = {};
    for (let i = 1; i < locationLogs.length; i++) {
        const date = (_a = locationLogs[i].timestamp) === null || _a === void 0 ? void 0 : _a.split(' ')[0];
        const lat1 = locationLogs[i - 1].latitude;
        const lon1 = locationLogs[i - 1].longitude;
        const lat2 = locationLogs[i].latitude;
        const lon2 = locationLogs[i].longitude;
        if (lat1 && lon1 && lat2 && lon2 && date) {
            const distance = calculateHaversineDistance(lat1, lon1, lat2, lon2);
            dailyDistances[date] = (dailyDistances[date] || 0) + distance;
        }
    }
    const dates = Object.keys(dailyDistances).sort();
    const distances = dates.map((d) => parseFloat(dailyDistances[d].toFixed(2)));
    const canvas = (0, canvas_1.createCanvas)(500, 200);
    const ctx = canvas.getContext('2d');
    new chart_js_1.Chart(ctx, {
        type: 'line',
        data: {
            labels: dates,
            datasets: [
                {
                    label: 'Distance (km)',
                    data: distances,
                    borderColor: 'rgba(255, 149, 0, 1)',
                    backgroundColor: 'rgba(255, 149, 0, 0.1)',
                    borderWidth: 2,
                    fill: true,
                    tension: 0.4
                }
            ]
        },
        options: {
            responsive: false,
            plugins: { legend: { display: true } },
            scales: { y: { beginAtZero: true } }
        }
    });
    return canvas.toDataURL('image/png');
};
/**
 * Generate PDF document with analytics dashboard
 */
const generateHistoryPDF = (options) => __awaiter(void 0, void 0, void 0, function* () {
    const { userId, startDate, endDate } = options;
    // Get user's device_id
    const userResult = yield (0, db_1.query)('SELECT device_id FROM user WHERE user_id = ?', [userId]);
    const userRows = Array.isArray(userResult.rows) ? userResult.rows : [];
    if (!userRows.length) {
        throw new Error('User not found');
    }
    const deviceId = userRows[0].device_id;
    if (!deviceId) {
        throw new Error('No device assigned to user');
    }
    // Fetch all data sources
    const dateFilter = startDate && endDate ? ` AND timestamp BETWEEN '${startDate} 00:00:00' AND '${endDate} 23:59:59'` : '';
    const [sensorRes, emergencyRes, locationRes, activityRes] = yield Promise.all([
        (0, db_1.query)(`SELECT event_type, payload, timestamp FROM activity_log WHERE device_id = ? ${dateFilter}`, [deviceId]),
        (0, db_1.query)(`SELECT event_type, triggered_by, status, timestamp FROM emergency_log WHERE device_id = ? ${dateFilter}`, [deviceId]),
        (0, db_1.query)(`SELECT street_name, place_name, barangay, city_name, timestamp, latitude, longitude FROM location_log WHERE device_id = ? ${dateFilter}`, [deviceId]),
        (0, db_1.query)(`SELECT event_type, timestamp FROM activity_log WHERE device_id = ? ${dateFilter}`, [deviceId])
    ]);
    const sensorLogs = (Array.isArray(sensorRes.rows) ? sensorRes.rows : []);
    const emergencyLogs = (Array.isArray(emergencyRes.rows) ? emergencyRes.rows : []);
    const locationLogs = (Array.isArray(locationRes.rows) ? locationRes.rows : []);
    const activityLogs = (Array.isArray(activityRes.rows) ? activityRes.rows : []);
    // Calculate statistics
    const stats = calculateStatistics(sensorLogs, emergencyLogs, locationLogs, activityLogs);
    // Create PDF document
    const doc = new jspdf_1.default('p', 'mm', 'a4');
    let yPosition = 15;
    const margin = 14;
    const pageHeight = doc.internal.pageSize.height;
    // ===== TITLE PAGE =====
    doc.setFontSize(24);
    doc.text('History Report', margin, yPosition);
    yPosition += 15;
    doc.setFontSize(11);
    doc.text(`Period: ${startDate} to ${endDate}`, margin, yPosition);
    yPosition += 8;
    doc.text(`Generated: ${new Date().toLocaleString()}`, margin, yPosition);
    yPosition += 15;
    // ===== ANALYTICS DASHBOARD - SUMMARY STATS =====
    doc.setFontSize(14);
    doc.text('📈 ANALYTICS DASHBOARD', margin, yPosition);
    yPosition += 12;
    // Summary Statistics Box
    const summaryData = [
        ['Peak Activity Time', stats.peakActivityTime !== '-' ? `${stats.peakActivityTime} (${stats.peakActivityCount} events)` : '-'],
        ['Avg Daily Distance', `${stats.avgDailyDistance.toFixed(2)} km`],
        ['Most Frequent Location', stats.mostFrequentLocation !== '-' ? `${stats.mostFrequentLocation} (${stats.mostFrequentLocationCount} visits)` : '-'],
        ['Device Uptime', `${stats.deviceUptimePercent}%`]
    ];
    (0, jspdf_autotable_1.default)(doc, {
        head: [['Metric', 'Value']],
        body: summaryData,
        startY: yPosition,
        margin: margin,
        headStyles: { fillColor: [0, 122, 255], textColor: 255, fontStyle: 'bold', fontSize: 11 },
        bodyStyles: { textColor: 0, fontSize: 10 },
        columnStyles: { 0: { cellWidth: 60 }, 1: { cellWidth: 'auto' } }
    });
    yPosition = doc.lastAutoTable.finalY + 15;
    // ===== CHART 1: Activity by Hour =====
    if (Object.keys(activityLogs).length > 0) {
        try {
            const imageData1 = generateActivityChart(activityLogs);
            doc.addImage(imageData1, 'PNG', margin, yPosition, 175, 87);
            yPosition += 100;
        }
        catch (e) {
            console.error('Error generating activity chart:', e);
        }
    }
    // Check for new page
    if (yPosition > pageHeight - 50) {
        doc.addPage();
        yPosition = 15;
    }
    // ===== CHART 2: Event Type Distribution =====
    if (sensorLogs.length > 0 || emergencyLogs.length > 0) {
        try {
            const imageData2 = generateEventDistributionChart(sensorLogs, emergencyLogs);
            doc.addImage(imageData2, 'PNG', margin, yPosition, 120, 120);
            yPosition += 130;
        }
        catch (e) {
            console.error('Error generating event distribution chart:', e);
        }
    }
    // Check for new page
    if (yPosition > pageHeight - 50) {
        doc.addPage();
        yPosition = 15;
    }
    // ===== CHART 3: Top 5 Locations =====
    if (locationLogs.length > 0) {
        try {
            const imageData3 = generateTopLocationsChart(locationLogs);
            doc.addImage(imageData3, 'PNG', margin, yPosition, 175, 87);
            yPosition += 100;
        }
        catch (e) {
            console.error('Error generating locations chart:', e);
        }
    }
    // Check for new page
    if (yPosition > pageHeight - 50) {
        doc.addPage();
        yPosition = 15;
    }
    // ===== CHART 4: Daily Distance =====
    if (locationLogs.length > 0) {
        try {
            const imageData4 = generateDistanceTrendChart(locationLogs);
            doc.addImage(imageData4, 'PNG', margin, yPosition, 175, 87);
            yPosition += 100;
        }
        catch (e) {
            console.error('Error generating distance chart:', e);
        }
    }
    return Buffer.from(doc.output('arraybuffer'));
});
exports.generateHistoryPDF = generateHistoryPDF;


import React, { useState, useEffect } from "react";
import { fetchWithAuth } from "../utils/fetchWithAuth";
import {
  Box,
  Stack,
  Typography,
  Button,
  TextField,
  Paper,
  Tabs,
  Tab,
} from "@mui/material";
import SensorLogsTab from "../components/HistoryComp/SensorLogsTab";
import EmergencyHistoryTab from "../components/HistoryComp/EmergencyHistoryTab";
import LocationTrackingTab from "../components/HistoryComp/LocationTrackingTab";
import ActivityTimelineTab from "../components/HistoryComp/ActivityTimelineTab";
import HistorySidebar from "../components/HistoryComp/HistorySidebar";
import { formatHistoryStats, createSummaryCards, HistoryStatsResponse } from "../utils/historyStatsFormatters";

export default function HistoryPage() {
  const TAB_STORAGE_KEY = 'historyTabIndex';
  const [tab, setTab] = useState(() => {
    const saved = localStorage.getItem(TAB_STORAGE_KEY);
    return saved !== null ? Number(saved) : 0;
  });
  const handleChange = (_: React.SyntheticEvent, newValue: number) => {
    setTab(newValue);
    localStorage.setItem(TAB_STORAGE_KEY, String(newValue));
  };

  // Export handler
  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const response = await fetchWithAuth(`/api/history/export?${params.toString()}`);
      if (!response.ok) {
        throw new Error('Export failed');
      }
      
      // Get filename from response header
      const contentDisposition = response.headers.get('content-disposition');
      let filename = 'history-export.csv';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="([^"]+)"/);
        if (match) filename = match[1];
      }
      
      // Create blob and download
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      console.log('Export successful:', filename);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export CSV');
    }
  };
  const tabs = [
    { label: "Sensor Logs", id: 0 },
    { label: "Emergency History", id: 1 },
    { label: "Location Tracking", id: 2 },
    { label: "Activity Timeline", id: 3 },
  ];

  // Initialize dates to today (last 24 hours)
  const getTodayDateRange = () => {
    const today = new Date();
    const endDate = today.toISOString().split('T')[0];
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const startDate = yesterday.toISOString().split('T')[0];
    return { startDate, endDate };
  };

  const initialDates = getTodayDateRange();

  // Date range and filters - auto-populate with today's range
  const [startDate, setStartDate] = useState(initialDates.startDate);
  const [endDate, setEndDate] = useState(initialDates.endDate);
  const [selectedEventType, setSelectedEventType] = useState("All events");
  const [selectedDevice, setSelectedDevice] = useState("All devices");

  // Data states
  const [sensorLogs, setSensorLogs] = useState([]);
  const [emergencyHistory, setEmergencyHistory] = useState([]);
  const [locationTracking, setLocationTracking] = useState([]);
  const [activityTimeline, setActivityTimeline] = useState([]);
  const [historyStats, setHistoryStats] = useState<HistoryStatsResponse | null>(null);
  const [summaryCards, setSummaryCards] = useState<any[]>([]);

  // Loading and error states
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    // Always fetch data (dates are now auto-populated)
    setLoading(true);
    setError("");
    const params = {
      startDate,
      endDate,
      eventType: selectedEventType !== "All events" ? selectedEventType : undefined,
      deviceId: selectedDevice !== "All devices" ? selectedDevice : undefined,
    };
    const buildQuery = (paramsObj: any) => {
      const q = Object.entries(paramsObj)
        .filter(([_, v]) => v !== undefined && v !== "")
        .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v as string)}`)
        .join("&");
      return q ? `?${q}` : "";
    };
    const fetchAll = async () => {
      try {
        // Fetch device_id for the current user
        const profileRes = await fetchWithAuth('/api/profile');
        if (!profileRes.ok) throw new Error('Failed to fetch user profile');
        const profile = await profileRes.json();
        const deviceId = profile.device_id || profile.data?.device_id;
        let serialNumber = profile.serial_number || profile.data?.serial_number;
        
        // Fallback to stored device serial if not in profile
        if (!serialNumber) {
          serialNumber = sessionStorage.getItem('deviceSerial') || localStorage.getItem('deviceSerial');
        }
        
        if (!deviceId && !serialNumber) throw new Error('No device assigned to user.');

        // Fetch history data and stats in parallel
        const [sensorRes, emergencyRes, locationRes, activityRes, statsRes] = await Promise.all([
          fetchWithAuth(`/api/dashboard/sensor${buildQuery(params)}`),
          fetchWithAuth(`/api/history${buildQuery(params)}`),
          fetchWithAuth(serialNumber ? `/api/location/history/serial/${serialNumber}${buildQuery(params)}` : `/api/location/history/${deviceId}${buildQuery(params)}`),
          fetchWithAuth(`/api/activity${buildQuery(params)}`),
          fetchWithAuth('/api/history/stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              startDate,
              endDate,
              deviceId,
              serialNumber,
            }),
          }),
        ]);

        // Error handling
        if (!sensorRes.ok) throw new Error('Failed to fetch sensor logs');
        if (!emergencyRes.ok) throw new Error('Failed to fetch emergency history');
        if (!locationRes.ok) throw new Error('Failed to fetch location logs');
        if (!activityRes.ok) throw new Error('Failed to fetch activity timeline');
        if (!statsRes.ok) throw new Error('Failed to fetch history stats');

        const sensorData = await sensorRes.json();
        const emergencyData = await emergencyRes.json();
        const locationData = await locationRes.json();
        const activityData = await activityRes.json();
        const statsData = await statsRes.json();

        // Map sensor logs
        const mappedSensorLogs = Array.isArray(sensorData.data)
          ? sensorData.data.map((row: any) => ({
              eventType: row.event_type || row.type || '-',
              details: row.details || row.value || row.sensor_value || JSON.stringify(row.payload || {}),
              timestamp: row.timestamp || '-',
            }))
          : [];
        setSensorLogs(mappedSensorLogs);

        // Map emergency history
        setEmergencyHistory(
          Array.isArray(emergencyData.data)
            ? emergencyData.data.map((row: any) => ({
                type: row.event_type || '-',
                triggeredBy: row.triggered_by || '-',
                status: row.status || '-',
                timestamp: row.timestamp || '-',
              }))
            : []
        );

        // Map location tracking
        setLocationTracking(
          Array.isArray(locationData.data)
            ? locationData.data.map((row: any) => ({
                street: row.street_name || '-',
                place: row.place_name || '-',
                barangay: row.barangay || row.city_name || '-',
                timestamp: row.timestamp || '-',
              }))
            : []
        );

        // Map activity timeline
        setActivityTimeline(
          Array.isArray(activityData.data)
            ? activityData.data.map((row: any) => ({
                activity: row.event_type || row.type || '-',
                dateTime: row.timestamp || '-',
              }))
            : []
        );

        // Process history stats and create summary cards
        console.log('Stats response:', statsData);
        
        if (statsData && statsData.data) {
          const stats: HistoryStatsResponse = statsData.data;
          setHistoryStats(stats);
          
          // Format and create summary cards
          const formatted = formatHistoryStats(stats);
          const cards = createSummaryCards(formatted);
          console.log('Formatted cards:', cards);
          setSummaryCards(cards);
        } else {
          console.warn('No stats data received:', statsData);
          setSummaryCards([]);
        }
      } catch (err: any) {
        console.error('Error fetching data:', err);
        setError(err?.message || "Failed to fetch data");
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [startDate, endDate, selectedEventType, selectedDevice]);

  return (
    <>
      <Box sx={{ p: { xs: 2, sm: 3 }, backgroundColor: "#f4f6fb", height: "100vh", display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
      {/* HEADER */}
      <Stack
        direction={{ xs: "column", sm: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", sm: "center" }}
        spacing={{ xs: 1.5, sm: 2 }}
        mb={3}
      >
        <Box>
          <Typography variant="h5" fontWeight={700} sx={{ fontSize: { xs: '1.5rem', sm: '1.75rem' } }}>
            History
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
            Sensor logs, emergencies, location trails, and activity timeline
          </Typography>
        </Box>

        <Stack direction={{ xs: "row", sm: "row" }} spacing={{ xs: 0.4, sm: 1 }} width={{ xs: "100%", sm: "auto" }} flexWrap={{ xs: "nowrap", sm: "wrap" }} sx={{ overflowX: { xs: 'auto', sm: 'visible' }, pb: { xs: 0.5, sm: 0 } }}>
          <TextField type="date" size="small" value={startDate} onChange={e => setStartDate(e.target.value)} sx={{ width: { xs: "calc(25% - 3px)", sm: "auto" }, minWidth: { xs: 'calc(25% - 3px)', sm: 'auto' }, fontSize: { xs: '0.65rem', sm: '0.875rem' }, '& input': { fontSize: { xs: '0.6rem', sm: '0.875rem' }, padding: { xs: '3px 6px', sm: '8px 14px' } } }} />
          <TextField type="date" size="small" value={endDate} onChange={e => setEndDate(e.target.value)} sx={{ width: { xs: "calc(25% - 3px)", sm: "auto" }, minWidth: { xs: 'calc(25% - 3px)', sm: 'auto' }, fontSize: { xs: '0.65rem', sm: '0.875rem' }, '& input': { fontSize: { xs: '0.6rem', sm: '0.875rem' }, padding: { xs: '3px 6px', sm: '8px 14px' } } }} />
          <Button variant="outlined" size="small" onClick={handleExportCSV} sx={{ width: { xs: "calc(25% - 3px)", sm: "auto" }, minWidth: { xs: 'calc(25% - 3px)', sm: 'auto' }, fontSize: { xs: '0.55rem', sm: '0.875rem' }, padding: { xs: '3px 4px', sm: '6px 16px' }, height: { xs: '28px', sm: '36px' }, whiteSpace: 'nowrap' }}>Export CSV</Button>
          <Button variant="contained" size="small" sx={{ width: { xs: "calc(25% - 3px)", sm: "auto" }, minWidth: { xs: 'calc(25% - 3px)', sm: 'auto' }, fontSize: { xs: '0.55rem', sm: '0.875rem' }, padding: { xs: '3px 4px', sm: '6px 16px' }, height: { xs: '28px', sm: '36px' }, whiteSpace: 'nowrap' }}>Generate Report</Button>
        </Stack>
      </Stack>

      {/* SUMMARY CARDS */}
      <Stack
        direction="row"
        spacing={{ xs: 0.5, sm: 1, md: 1.5 }}
        mb={2}
        flexWrap="nowrap"
        sx={{ overflowX: 'auto', pb: { xs: 1, sm: 0.5 } }}
      >
        {summaryCards.length > 0 ? (
          summaryCards.map((card, i) => (
            <Paper
              key={i}
              sx={{
                flex: "1 1 calc(25% - 9px)",
                minWidth: "calc(25% - 9px)",
                p: { xs: 0.75, sm: 1.5, md: 2 },
                borderRadius: 1,
                boxShadow: 1,
                textAlign: "center",
              }}
            >
              <Typography fontWeight={700} fontSize={{ xs: 12, sm: 16, md: 18 }} sx={{ lineHeight: 1.1 }}>
                {card.num}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.6rem', sm: '0.75rem', md: '0.875rem' }, lineHeight: 1.1, mt: 0.25 } }>
                {card.label}
              </Typography>
              {card.subtitle && (
                <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.5rem', sm: '0.65rem', md: '0.75rem' }, lineHeight: 1.1, mt: 0.25 } }>
                  {card.subtitle}
                </Typography>
              )}
            </Paper>
          ))
        ) : (
          <Paper
            sx={{
              width: "100%",
              p: { xs: 1.5, sm: 2 },
              borderRadius: 1,
              boxShadow: 1,
              textAlign: "center",
            }}
          >
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
              {loading ? '📊 Loading today\'s statistics...' : 'No activity data available for today'}
            </Typography>
          </Paper>
        )}
      </Stack>

      {/* TABS */}
      <Tabs
        value={tab}
        onChange={handleChange}
        textColor="primary"
        indicatorColor="primary"
        sx={{ mb: 2 }}
        variant="scrollable"
        scrollButtons="auto"
      >
        {tabs.map((t) => (
          <Tab key={t.id} label={t.label} />
        ))}
      </Tabs>

      {/* BODY LAYOUT */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        alignItems={{ xs: "stretch", md: "flex-start" }}
        spacing={{ xs: 2, md: 2 }}
        flex={1}
        minHeight={0}
        sx={{ height: '100%', overflowY: 'auto' }}
      >
        {/* LEFT CONTENT */}
        <Stack spacing={2} flex={1} minWidth={0} sx={{ overflowY: 'auto', height: '100%', minHeight: 0 }}>
          {tab === 0 && <SensorLogsTab data={sensorLogs} loading={loading} error={error} />}
          {tab === 1 && <EmergencyHistoryTab data={emergencyHistory} loading={loading} error={error} />}
          {tab === 2 && <LocationTrackingTab data={locationTracking} loading={loading} error={error} />}
          {tab === 3 && <ActivityTimelineTab data={activityTimeline} loading={loading} error={error} />}
        </Stack>

        {/* RIGHT SIDEBAR */}
        <HistorySidebar
          summary={historyStats}
          loading={loading}
          error={error}
          selectedEventType={selectedEventType}
          setSelectedEventType={setSelectedEventType}
          selectedDevice={selectedDevice}
          setSelectedDevice={setSelectedDevice}
        />
      </Stack>
      </Box>
    </>
  );
}

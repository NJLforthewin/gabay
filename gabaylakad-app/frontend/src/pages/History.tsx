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
  useTheme,
  useMediaQuery,
  InputAdornment,
  alpha
} from "@mui/material";
import { motion, AnimatePresence } from "framer-motion";

// Icons
import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';

// Child Components
import SensorLogsTab from "../components/HistoryComp/SensorLogsTab";
import EmergencyHistoryTab from "../components/HistoryComp/EmergencyHistoryTab";
import LocationTrackingTab from "../components/HistoryComp/LocationTrackingTab";
import ActivityTimelineTab from "../components/HistoryComp/ActivityTimelineTab";
import HistorySidebar from "../components/HistoryComp/HistorySidebar";
import { formatHistoryStats, createSummaryCards, HistoryStatsResponse } from "../utils/historyStatsFormatters";

// --- STYLES & CONSTANTS ---
const IOS_BLUE = "#007AFF";

const tabSx = {
  textTransform: 'none',
  fontWeight: 600,
  fontSize: '0.95rem',
  minHeight: 44,
  color: 'text.secondary',
  borderRadius: '12px',
  transition: 'all 0.2s',
  '&.Mui-selected': {
    color: IOS_BLUE,
    bgcolor: alpha(IOS_BLUE, 0.1),
  },
};

const inputSx = (isDark: boolean) => ({
  '& .MuiOutlinedInput-root': {
    borderRadius: '12px',
    backgroundColor: isDark ? '#1C1C1E' : '#FFFFFF',
    fontSize: '0.9rem',
    fontWeight: 500,
    '& fieldset': { borderColor: 'transparent' },
    '&:hover fieldset': { borderColor: 'transparent' },
    '&.Mui-focused fieldset': { borderColor: IOS_BLUE },
    boxShadow: isDark ? 'none' : '0 2px 8px rgba(0,0,0,0.04)',
  },
  '& input': { py: 1.2 }
});

export default function HistoryPage() {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const isDark = theme.palette.mode === 'dark';

  const TAB_STORAGE_KEY = 'historyTabIndex';
  const [tab, setTab] = useState(() => {
    const saved = localStorage.getItem(TAB_STORAGE_KEY);
    return saved !== null ? Number(saved) : 0;
  });

  const handleChange = (_: React.SyntheticEvent, newValue: number) => {
    setTab(newValue);
    localStorage.setItem(TAB_STORAGE_KEY, String(newValue));
  };

  // Dates
  const getTodayDateRange = () => {
    const today = new Date();
    const endDate = today.toISOString().split('T')[0];
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const startDate = yesterday.toISOString().split('T')[0];
    return { startDate, endDate };
  };

  const initialDates = getTodayDateRange();
  const [startDate, setStartDate] = useState(initialDates.startDate);
  const [endDate, setEndDate] = useState(initialDates.endDate);
  const [selectedEventType, setSelectedEventType] = useState("All events");
  const [selectedDevice, setSelectedDevice] = useState("All devices");

  // Data
  const [sensorLogs, setSensorLogs] = useState([]);
  const [emergencyHistory, setEmergencyHistory] = useState([]);
  const [locationTracking, setLocationTracking] = useState([]);
  const [activityTimeline, setActivityTimeline] = useState([]);
  const [historyStats, setHistoryStats] = useState<HistoryStatsResponse | null>(null);
  const [summaryCards, setSummaryCards] = useState<any[]>([]);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleExportCSV = async () => {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const response = await fetchWithAuth(`/api/history/export?${params.toString()}`);
      if (!response.ok) throw new Error('Export failed');
      
      const contentDisposition = response.headers.get('content-disposition');
      let filename = 'history-export.csv';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="([^"]+)"/);
        if (match) filename = match[1];
      }
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Export error:', error);
      alert('Failed to export CSV');
    }
  };

  useEffect(() => {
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
        const profileRes = await fetchWithAuth('/api/profile');
        if (!profileRes.ok) throw new Error('Failed to fetch user profile');
        const profile = await profileRes.json();
        const deviceId = profile.device_id || profile.data?.device_id;
        let serialNumber = profile.serial_number || profile.data?.serial_number;
        
        if (!serialNumber) {
          serialNumber = sessionStorage.getItem('deviceSerial') || localStorage.getItem('deviceSerial');
        }
        
        if (!deviceId && !serialNumber) throw new Error('No device assigned to user.');

        const [sensorRes, emergencyRes, locationRes, activityRes, statsRes] = await Promise.all([
          fetchWithAuth(`/api/dashboard/sensor${buildQuery(params)}`),
          fetchWithAuth(`/api/history${buildQuery(params)}`),
          fetchWithAuth(serialNumber ? `/api/location/history/serial/${serialNumber}${buildQuery(params)}` : `/api/location/history/${deviceId}${buildQuery(params)}`),
          fetchWithAuth(`/api/activity${buildQuery(params)}`),
          fetchWithAuth('/api/history/stats', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ startDate, endDate, deviceId, serialNumber }),
          }),
        ]);

        if (!sensorRes.ok || !emergencyRes.ok || !locationRes.ok || !activityRes.ok || !statsRes.ok) {
            throw new Error('Failed to fetch one or more data sources');
        }

        const sensorData = await sensorRes.json();
        const emergencyData = await emergencyRes.json();
        const locationData = await locationRes.json();
        const activityData = await activityRes.json();
        const statsData = await statsRes.json();

        setSensorLogs(Array.isArray(sensorData.data) ? sensorData.data.map((row: any) => ({
            id: row.id || Math.random().toString(),
            eventType: row.event_type || row.type || '-',
            details: row.details || row.value || row.sensor_value || JSON.stringify(row.payload || {}),
            timestamp: row.timestamp || '-',
        })) : []);

        setEmergencyHistory(Array.isArray(emergencyData.data) ? emergencyData.data.map((row: any) => ({
            id: row.id || Math.random().toString(),
            type: row.event_type || '-',
            triggeredBy: row.triggered_by || '-',
            status: row.status || '-',
            timestamp: row.timestamp || '-',
        })) : []);

        setLocationTracking(Array.isArray(locationData.data) ? locationData.data.map((row: any) => ({
            id: row.id || Math.random().toString(),
            street: row.street_name || '-',
            place: row.place_name || '-',
            barangay: row.barangay || row.city_name || '-',
            timestamp: row.timestamp || '-',
        })) : []);

        setActivityTimeline(Array.isArray(activityData.data) ? activityData.data.map((row: any) => ({
            activity: row.activity_type || row.event_type || row.type || '-',
            dateTime: row.timestamp || '-',
        })) : []);

        if (statsData && statsData.data) {
          const stats: HistoryStatsResponse = statsData.data;
          setHistoryStats(stats);
          const formatted = formatHistoryStats(stats);
          setSummaryCards(createSummaryCards(formatted));
        } else {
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

  const tabs = [
    { label: "Sensor Logs", id: 0 },
    { label: "Emergency", id: 1 },
    { label: "Location", id: 2 },
    { label: "Activity", id: 3 },
  ];

  return (
    <Box sx={{ 
        p: { xs: 2, md: 4 }, 
        backgroundColor: isDark ? '#000000' : '#F2F2F7', 
        height: "100vh", 
        display: 'flex', 
        flexDirection: 'column', 
        overflow: 'hidden' 
    }}>
      {/* 1. HEADER & CONTROLS */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "center" }}
        spacing={3}
        sx={{ mb: 3, flexShrink: 0 }}
      >
        <Box>
          <Typography variant="h4" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', letterSpacing: '-0.02em' }}>
            History
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.5, color: 'text.secondary' }}>
            Logs and timeline analysis
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5} alignItems="center" sx={{ width: { xs: '100%', md: 'auto' }, overflowX: 'auto' }}>
          <TextField
            type="date"
            size="small"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            sx={inputSx(isDark)}
            InputProps={{ startAdornment: <InputAdornment position="start"><CalendarTodayIcon fontSize="small" sx={{ color: IOS_BLUE }} /></InputAdornment> }}
          />
          <Box component={ArrowForwardIosIcon} sx={{ fontSize: 12, color: 'text.disabled' }} />
          <TextField
            type="date"
            size="small"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            sx={inputSx(isDark)}
          />
          <Button 
            variant="contained" 
            startIcon={<FileDownloadOutlinedIcon />} 
            onClick={handleExportCSV}
            sx={{ 
                borderRadius: '12px', 
                textTransform: 'none', 
                fontWeight: 600, 
                bgcolor: IOS_BLUE, 
                boxShadow: '0 4px 12px rgba(0,122,255,0.25)',
                height: 40,
                minWidth: 'auto'
            }}
          >
            Export
          </Button>
        </Stack>
      </Stack>

      {/* 2. SUMMARY WIDGETS (2x2 Grid on Mobile, 1x4 on Desktop) */}
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
          gap: 2,
          mb: 3,
          flexShrink: 0
        }}
      >
        <AnimatePresence mode="wait">
          {summaryCards.length > 0 ? (
            summaryCards.map((card, i) => (
              <Paper
                key={i}
                component={motion.div}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.05 }}
                elevation={0}
                sx={{
                  p: 2.5,
                  borderRadius: '20px',
                  bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
                  boxShadow: isDark ? 'none' : '0 4px 20px rgba(0,0,0,0.03)',
                  border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  height: '100%',
                  minHeight: 110
                }}
              >
                <Typography variant="h4" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', letterSpacing: '-1px', fontSize: { xs: '1.5rem', md: '2rem' } }}>
                  {card.num}
                </Typography>
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', mt: 0.5, display: 'block', fontSize: { xs: '0.65rem', md: '0.75rem' } }}>
                  {card.label}
                </Typography>
                {card.subtitle && (
                  <Typography variant="caption" sx={{ color: IOS_BLUE, fontWeight: 600, fontSize: { xs: '0.6rem', md: '0.7rem' } }}>
                    {card.subtitle}
                  </Typography>
                )}
              </Paper>
            ))
          ) : (
            // Loading / Empty State (Spans all columns)
            <Box sx={{ gridColumn: '1 / -1' }}>
              <Paper sx={{ width: '100%', p: 2, borderRadius: '16px', textAlign: 'center', bgcolor: isDark ? '#1C1C1E' : '#FFFFFF' }}>
                 <Typography variant="body2" color="text.secondary">
                   {loading ? 'Loading stats...' : 'No activity data found'}
                 </Typography>
              </Paper>
            </Box>
          )}
        </AnimatePresence>
      </Box>

      {/* 3. MAIN LAYOUT */}
      <Stack
        direction={{ xs: "column", lg: "row" }}
        spacing={3}
        flex={1}
        minHeight={0} // Vital for nested scrolling
      >
        {/* LEFT COLUMN: Content */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          {/* Navigation Tabs */}
          <Paper 
            elevation={0} 
            sx={{ 
              mb: 2, 
              borderRadius: '16px', 
              bgcolor: isDark ? '#1C1C1E' : '#FFFFFF', 
              p: 0.5,
              width: 'fit-content',
              border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none'
            }}
          >
            <Tabs
              value={tab}
              onChange={handleChange}
              variant="scrollable"
              scrollButtons="auto"
              TabIndicatorProps={{ style: { display: 'none' } }} // Hide default indicator
              sx={{ minHeight: 44 }}
            >
              {tabs.map((t) => (
                <Tab key={t.id} label={t.label} sx={tabSx} />
              ))}
            </Tabs>
          </Paper>

          {/* Tab Content */}
          <Box sx={{ flex: 1, position: 'relative', overflow: 'hidden' }}>
            <AnimatePresence mode="wait">
              <motion.div
                key={tab}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.2 }}
                style={{ height: '100%' }}
              >
                {tab === 0 && <SensorLogsTab data={sensorLogs} loading={loading} error={error} />}
                {tab === 1 && <EmergencyHistoryTab data={emergencyHistory} loading={loading} error={error} />}
                {tab === 2 && <LocationTrackingTab data={locationTracking} loading={loading} error={error} />}
                {tab === 3 && <ActivityTimelineTab data={activityTimeline} loading={loading} error={error} />}
              </motion.div>
            </AnimatePresence>
          </Box>
        </Box>

        {/* RIGHT COLUMN: Sidebar */}
        <Box sx={{ width: { xs: '100%', lg: 340 }, flexShrink: 0, display: { xs: 'none', lg: 'block' } }}>
          <HistorySidebar
            summary={historyStats}
            loading={loading}
            error={error}
          />
        </Box>
      </Stack>
    </Box>
  );
}
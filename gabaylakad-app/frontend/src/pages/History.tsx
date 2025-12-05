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
  InputAdornment,
  alpha
} from "@mui/material";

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
import { useHistorySocket } from "../hooks/useHistorySocket";

// --- STYLES & CONSTANTS ---
const IOS_BLUE = "#007AFF";

const tabSx = {
  textTransform: 'none',
  fontWeight: 600,
  fontSize: { xs: '0.8rem', sm: '0.9rem', md: '0.95rem' },
  minHeight: { xs: 40, sm: 44, md: 48 },
  minWidth: { xs: '60px', sm: '80px', md: '100px' },
  px: { xs: 1, sm: 1.5, md: 2 },
  py: { xs: 0.75, sm: 1, md: 1.25 },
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
  const isDark = theme.palette.mode === 'dark';

  // Set document title
  useEffect(() => {
    document.title = 'History | GabayLakad';
  }, []);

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

  // Get minimum date (30 days before today)
  const getMinDate = () => {
    const today = new Date();
    const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);
    return thirtyDaysAgo.toISOString().split('T')[0];
  };

  // Get maximum date (today)
  const getMaxDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  const initialDates = getTodayDateRange();
  const [startDate, setStartDate] = useState(initialDates.startDate);
  const [endDate, setEndDate] = useState(initialDates.endDate);

  const minDate = getMinDate();
  const maxDate = getMaxDate();

  // Data
  const [sensorLogs, setSensorLogs] = useState<any[]>([]);
  const [emergencyHistory, setEmergencyHistory] = useState<any[]>([]);
  const [locationTracking, setLocationTracking] = useState<any[]>([]);
  const [activityTimeline, setActivityTimeline] = useState<any[]>([]);
  const [historyStats, setHistoryStats] = useState<HistoryStatsResponse | null>(null);
  const [summaryCards, setSummaryCards] = useState<any[]>([]);
  const selectedEventType = "All events";
  const selectedDevice = "All devices";
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Real-time history socket listener
  const { 
    sensorLogs: newSensorLogs, 
    emergencyAlerts: newEmergencyAlerts,
    locations: newLocations,
    activities: newActivities
  } = useHistorySocket();

  const handleExportPDF = async () => {
    try {
      // Validate 30-day limit
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffInDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffInDays > 30) {
        alert('Export is limited to 30 days maximum.\n\nFor data older than 30 days, please contact the administrator at: gabaylakad.admin@example.com');
        return;
      }
      
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const response = await fetchWithAuth(`/api/history/export?${params.toString()}`);
      if (!response || !response.ok) {
        const errorData = response ? await response.json().catch(() => ({})) : {};
        if (errorData.adminEmail) {
          throw new Error(`${errorData.message}\n\nContact: ${errorData.adminEmail}`);
        }
        throw new Error(errorData.message || 'Export failed');
      }
      
      const contentDisposition = response?.headers.get('content-disposition');
      let filename = 'history-export.pdf';
      if (contentDisposition) {
        const match = contentDisposition.match(/filename="([^"]+)"/);
        if (match) filename = match[1];
      }
      
      const blob = await response?.blob();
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
      const message = error instanceof Error ? error.message : 'Failed to export PDF';
      alert(message);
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
        if (!profileRes || !profileRes.ok) {
          // No device, set empty data
          setSensorLogs([]);
          setEmergencyHistory([]);
          setLocationTracking([]);
          setActivityTimeline([]);
          setSummaryCards([]);
          return;
        }
        
        const profile = await profileRes.json();
        const deviceId = profile.device_id || profile.data?.device_id;
        let serialNumber = profile.serial_number || profile.data?.serial_number;
        
        // CRITICAL: Serial number from profile is REQUIRED
        if (!serialNumber) {
          // Try storage as last resort
          serialNumber = sessionStorage.getItem('deviceSerial') || localStorage.getItem('deviceSerial');
          if (!serialNumber) {
            console.error('[History] ❌ CRITICAL: Serial number not available from profile or storage!');
          }
        } else {
          console.log('[History] ✓ Serial from profile:', serialNumber);
        }
        
        if (!deviceId && !serialNumber) {
          // No device assigned and no serial - cannot proceed
          console.error('[History] ❌ No device or serial available');
          setSensorLogs([]);
          setEmergencyHistory([]);
          setLocationTracking([]);
          setActivityTimeline([]);
          setSummaryCards([]);
          return;
        }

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

        // Helper function to safely parse and map data
        const parseData = async (res: Response | null, mapper: (row: any) => any): Promise<any[]> => {
          if (!res?.ok) return [];
          try {
            const json = await res.json();
            return Array.isArray(json.data) ? json.data.map(mapper) : [];
          } catch (e) {
            return [];
          }
        };

        // Parse each response, defaulting to empty array on error
        setSensorLogs(await parseData(sensorRes, (row: any) => ({
            id: row.id || Math.random().toString(),
            eventType: row.event_type || row.type || '-',
            details: row.details || row.value || row.sensor_value || JSON.stringify(row.payload || {}),
            timestamp: row.timestamp || '-',
        })));

        setEmergencyHistory(await parseData(emergencyRes, (row: any) => ({
            id: row.id || Math.random().toString(),
            type: row.event_type || '-',
            triggeredBy: row.triggered_by || '-',
            status: row.status || '-',
            timestamp: row.timestamp || '-',
        })));

        setLocationTracking(await parseData(locationRes, (row: any) => ({
            id: row.id || Math.random().toString(),
            street: row.street_name || '-',
            place: row.place_name || '-',
            barangay: row.barangay || row.city_name || '-',
            timestamp: row.timestamp || '-',
        })));

        setActivityTimeline(await parseData(activityRes, (row: any) => ({
            activity: row.activity_type || row.event_type || row.type || '-',
            dateTime: row.timestamp || '-',
        })));

        // Handle stats
        const statsData = statsRes?.ok ? await statsRes.json() : null;
        if (statsData?.data) {
          const stats: HistoryStatsResponse = statsData.data;
          setHistoryStats(stats);
          const formatted = formatHistoryStats(stats);
          setSummaryCards(createSummaryCards(formatted));
        } else {
          setSummaryCards([]);
        }
        
        setError(""); // Clear any previous errors

      } catch (err: any) {
        console.error('Error fetching data:', err);
        // Set empty states on error instead of showing error message
        setSensorLogs([]);
        setEmergencyHistory([]);
        setLocationTracking([]);
        setActivityTimeline([]);
        setSummaryCards([]);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, [startDate, endDate, selectedEventType, selectedDevice]);

  // Merge real-time socket events with existing state
  useEffect(() => {
    if (newSensorLogs && newSensorLogs.length > 0) {
      setSensorLogs((prev) => {
        // Map socket events to match component format
        const mapped = newSensorLogs.map((event: any) => ({
          id: event.id,
          eventType: event.event_type,
          details: event.details,
          timestamp: event.timestamp,
        }));
        return [...mapped, ...prev];
      });
    }
  }, [newSensorLogs]);

  // Merge real-time emergency alerts
  useEffect(() => {
    if (newEmergencyAlerts && newEmergencyAlerts.length > 0) {
      setEmergencyHistory((prev) => {
        const mapped = newEmergencyAlerts.map((event: any) => ({
          id: event.id,
          type: event.type,
          triggeredBy: event.triggered_by || '-',
          status: event.status || '-',
          timestamp: event.timestamp,
        }));
        return [...mapped, ...prev];
      });
    }
  }, [newEmergencyAlerts]);

  // Merge real-time location updates
  useEffect(() => {
    if (newLocations && newLocations.length > 0) {
      setLocationTracking((prev) => {
        const mapped = newLocations.map((event: any) => ({
          id: event.id,
          street: event.street_name || '-',
          place: event.place_name || '-',
          barangay: event.barangay || '-',
          timestamp: event.timestamp,
        }));
        return [...mapped, ...prev];
      });
    }
  }, [newLocations]);

  // Merge real-time activity events
  useEffect(() => {
    if (newActivities && newActivities.length > 0) {
      setActivityTimeline((prev) => {
        const mapped = newActivities.map((event: any) => ({
          activity: event.activity_type || '-',
          dateTime: event.timestamp,
        }));
        return [...mapped, ...prev];
      });
    }
  }, [newActivities]);

  const tabs = [
    { label: "Sensor Logs", id: 0 },
    { label: "Emergency", id: 1 },
    { label: "Location", id: 2 },
    { label: "Activity", id: 3 },
  ];

  return (
    <Box sx={{ 
        p: { xs: 1.5, sm: 2, md: 4 }, 
        backgroundColor: isDark ? '#000000' : '#F2F2F7',
        backgroundImage: isDark ? 'none' : 'none',
        height: "100vh", 
        display: 'flex', 
        flexDirection: 'column', 
        overflow: 'hidden',
        transition: 'background-color 0.2s ease' // Smooth transition when theme changes
    }}>
      {/* 1. HEADER WITH SUMMARY CARDS & CONTROLS */}
      <Stack
        direction={{ xs: "column", md: "row" }}
        justifyContent="space-between"
        alignItems={{ xs: "flex-start", md: "flex-start" }}
        spacing={{ xs: 2, md: 3 }}
        sx={{ mb: 3, flexShrink: 0 }}
      >
        {/* LEFT: Summary Cards Grid */}
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
            gap: { xs: 1.5, sm: 2 },
            flex: 1,
            width: '100%',
            minHeight: { xs: 'auto', sm: 140 },
          }}
        >
          {/* Show 4 cards always - merged skeleton and loaded state */}
          {(() => {
            // Default cards for skeleton state
            const displayCards = summaryCards.length > 0 ? summaryCards : [
              { num: '', label: 'Peak Activity Time', subtitle: '(-- events)', isLoading: loading },
              { num: '', label: 'Avg Daily Distance', subtitle: '(-- km total)', isLoading: loading },
              { num: '', label: 'Most Frequent Location', subtitle: '(-- visits)', isLoading: loading },
              { num: '', label: 'Device Uptime', subtitle: '(--/-- days)', isLoading: loading },
            ];

            return displayCards.map((card, i) => (
              <Paper
                key={i}
                elevation={0}
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  borderRadius: { xs: '16px', sm: '20px' },
                  bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
                  boxShadow: isDark ? 'none' : '0 4px 20px rgba(0,0,0,0.03)',
                  border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'center',
                  height: { xs: 'auto', sm: '100%' },
                  minHeight: { xs: '100px', sm: 110 },
                  maxHeight: { xs: 'none', sm: 110 } // Prevent growth on tablet+ only
                }}
              >
                {/* Value - Shows skeleton or actual value, no animation */}
                {card.num ? (
                  <Typography variant="h4" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', letterSpacing: '-1px', fontSize: { xs: '1.25rem', sm: '1.5rem', md: '2rem' } }}>
                    {card.num}
                  </Typography>
                ) : (
                  <Box sx={{ width: '60%', height: { xs: 28, sm: 36 }, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', mb: 1 }} />
                )}
                
                {/* Label - Always Visible, Never Changes */}
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', mt: 0.5, display: 'block', fontSize: { xs: '0.6rem', sm: '0.65rem', md: '0.75rem' }, flexShrink: 0, lineHeight: 1.2 }}>
                  {card.label}
                </Typography>
                
                {/* Subtitle - Always Visible, Changes with data */}
                {card.subtitle && (
                  <Typography variant="caption" sx={{ color: IOS_BLUE, fontWeight: 600, fontSize: { xs: '0.55rem', sm: '0.6rem', md: '0.7rem' }, flexShrink: 0, lineHeight: 1.2 }}>
                    {card.subtitle}
                  </Typography>
                )}
              </Paper>
            ));
          })()}
        </Box>

        {/* RIGHT: Date Controls */}
        <Stack direction={{ xs: 'column', sm: 'row' }} spacing={{ xs: 1, sm: 1.5 }} alignItems={{ xs: 'stretch', sm: 'flex-start' }} sx={{ width: { xs: '100%', md: 'auto' }, flexShrink: 0, overflowX: 'auto' }}>
          <TextField
            type="date"
            size="small"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            inputProps={{ min: minDate, max: maxDate }}
            sx={inputSx(isDark)}
            InputProps={{ startAdornment: <InputAdornment position="start"><CalendarTodayIcon fontSize="small" sx={{ color: IOS_BLUE }} /></InputAdornment> }}
          />
          <Box component={ArrowForwardIosIcon} sx={{ fontSize: 12, color: 'text.disabled', display: { xs: 'none', sm: 'block' } }} />
          <TextField
            type="date"
            size="small"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            inputProps={{ min: minDate, max: maxDate }}
            sx={inputSx(isDark)}
          />
          <Button 
            variant="contained" 
            startIcon={<FileDownloadOutlinedIcon />} 
            onClick={handleExportPDF}
            sx={{ 
                borderRadius: '12px', 
                textTransform: 'none', 
                fontWeight: 600, 
                bgcolor: IOS_BLUE, 
                boxShadow: '0 4px 12px rgba(0,122,255,0.25)',
                height: 40,
                minWidth: 'auto',
                fontSize: { xs: '0.85rem', sm: '1rem' }
            }}
          >
            Export PDF
          </Button>
        </Stack>
      </Stack>

      {/* 3. MAIN LAYOUT */}
      <Stack
        direction={{ xs: "column", lg: "row" }}
        spacing={{ xs: 2, md: 3 }}
        flex={1}
        minHeight={0} // Vital for nested scrolling
        alignItems="flex-start"
      >
        {/* LEFT COLUMN: Content */}
        <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0, width: '100%' }}>
          {/* Navigation Tabs - Fixed height to prevent jumping */}
          <Paper 
            elevation={0} 
            sx={{ 
              mb: 0.5, 
              borderRadius: '16px', 
              bgcolor: isDark ? '#1C1C1E' : '#FFFFFF', 
              p: { xs: 0.4, sm: 0.5 },
              width: 'fit-content',
              border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none',
              flexShrink: 0,
              height: { xs: 48, sm: 52, md: 56 },
              minHeight: { xs: 48, sm: 52, md: 56 },
              maxHeight: { xs: 48, sm: 52, md: 56 },
              overflow: 'auto',
              overflowY: 'hidden'
            }}
          >
            <Tabs
              value={tab}
              onChange={handleChange}
              variant="scrollable"
              scrollButtons="auto"
              TabIndicatorProps={{ style: { display: 'none' } }} // Hide default indicator
              sx={{ minHeight: { xs: 48, sm: 52, md: 56 }, height: { xs: 48, sm: 52, md: 56 }, maxHeight: { xs: 48, sm: 52, md: 56 } }}
            >
              {tabs.map((t) => (
                <Tab key={t.id} label={t.label} sx={tabSx} />
              ))}
            </Tabs>
          </Paper>

          {/* Tab Content - NO ANIMATION to prevent jumping during load */}
          <Box sx={{ flex: 1, position: 'relative', overflow: 'hidden', minHeight: 0, borderRadius: { xs: '12px', sm: '14px', md: '16px' } }}>
            {tab === 0 && <SensorLogsTab data={sensorLogs} loading={loading} error={error} />}
            {tab === 1 && <EmergencyHistoryTab data={emergencyHistory} loading={loading} error={error} />}
            {tab === 2 && <LocationTrackingTab data={locationTracking} loading={loading} error={error} />}
            {tab === 3 && <ActivityTimelineTab data={activityTimeline} loading={loading} error={error} />}
          </Box>
        </Box>

        {/* RIGHT COLUMN: Sidebar - Responsive visibility */}
        <Box sx={{ width: { xs: '100%', sm: '100%', md: '100%', lg: 340 }, flexShrink: 0, display: { xs: 'block', sm: 'block', md: 'block', lg: 'block' } }}>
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
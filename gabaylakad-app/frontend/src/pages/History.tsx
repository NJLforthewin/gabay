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
  alpha,
  useMediaQuery
} from "@mui/material";

import CalendarTodayIcon from '@mui/icons-material/CalendarToday';
import FileDownloadOutlinedIcon from '@mui/icons-material/FileDownloadOutlined';
import ArrowForwardIosIcon from '@mui/icons-material/ArrowForwardIos';

// Components
import SensorLogsTab from "../components/HistoryComp/SensorLogsTab";
import EmergencyHistoryTab from "../components/HistoryComp/EmergencyHistoryTab";
import LocationTrackingTab from "../components/HistoryComp/LocationTrackingTab";
import ActivityTimelineTab from "../components/HistoryComp/ActivityTimelineTab";
import HistorySidebar from "../components/HistoryComp/HistorySidebar";
import { formatHistoryStats, createSummaryCards, HistoryStatsResponse } from "../utils/historyStatsFormatters";
import { useHistorySocket } from "../hooks/useHistorySocket";

const IOS_BLUE = "#007AFF";

const tabSx = {
  textTransform: 'none',
  fontWeight: 600,
  fontSize: { xs: '0.7rem', sm: '0.75rem', md: '0.8rem' },
  minHeight: { xs: 32, sm: 36, md: 40 },
  flex: { xs: 1, sm: 'none' },
  px: { xs: 1.5, sm: 2 },
  py: { xs: 0.25, sm: 0.5, md: 0.75 },
  color: 'text.secondary',
  borderRadius: '12px',
  transition: 'all 0.2s',
  '&.Mui-selected': { color: IOS_BLUE, bgcolor: alpha(IOS_BLUE, 0.1) },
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
  
  // BREAKPOINT: Switch layout at 1200px
  const isMobileLayout = useMediaQuery(theme.breakpoints.down('lg')); 

  useEffect(() => { document.title = 'History | GabayLakad'; }, []);

  const TAB_STORAGE_KEY = 'historyTabIndex';
  const [tab, setTab] = useState(() => {
    const saved = localStorage.getItem(TAB_STORAGE_KEY);
    return saved !== null ? Number(saved) : 0;
  });

  const handleChange = (_: React.SyntheticEvent, newValue: number) => {
    setTab(newValue);
    localStorage.setItem(TAB_STORAGE_KEY, String(newValue));
  };

  // Date Logic
  const getTodayDateRange = () => {
    const today = new Date();
    const endDate = today.toISOString().split('T')[0];
    const yesterday = new Date(today.getTime() - 24 * 60 * 60 * 1000);
    const startDate = yesterday.toISOString().split('T')[0];
    return { startDate, endDate };
  };
  const [startDate, setStartDate] = useState(getTodayDateRange().startDate);
  const [endDate, setEndDate] = useState(getTodayDateRange().endDate);

  // Data State
  const [sensorLogs, setSensorLogs] = useState<any[]>([]);
  const [emergencyHistory, setEmergencyHistory] = useState<any[]>([]);
  const [locationTracking, setLocationTracking] = useState<any[]>([]);
  const [activityTimeline, setActivityTimeline] = useState<any[]>([]);
  const [historyStats, setHistoryStats] = useState<HistoryStatsResponse | null>(null);
  const [summaryCards, setSummaryCards] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const { sensorLogs: newSensorLogs, emergencyAlerts: newEmergencyAlerts, locations: newLocations, activities: newActivities } = useHistorySocket();

  const handleExportPDF = async () => {
    try {
      const start = new Date(startDate);
      const end = new Date(endDate);
      const diffInDays = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffInDays > 30) {
        alert('Export is limited to 30 days maximum.');
        return;
      }
      
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);
      
      const response = await fetchWithAuth(`/api/history/export?${params.toString()}`);
      if (!response || !response.ok) throw new Error('Export failed');
      
      const blob = await response?.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'history-export.pdf';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error(error);
      alert('Failed to export PDF');
    }
  };

  // Fetch Logic
  useEffect(() => {
    setLoading(true);
    const params = { startDate, endDate };
    const buildQuery = (paramsObj: any) => {
      const q = Object.entries(paramsObj).filter(([_, v]) => v !== undefined && v !== "").map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v as string)}`).join("&");
      return q ? `?${q}` : "";
    };

    const fetchAll = async () => {
      try {
        const profileRes = await fetchWithAuth('/api/profile');
        if (!profileRes?.ok) { setLoading(false); return; }
        const profile = await profileRes.json();
        const deviceId = profile.device_id || profile.data?.device_id;
        let serialNumber = profile.serial_number || profile.data?.serial_number;
        if (!deviceId && !serialNumber) { setLoading(false); return; }

        const [sensorRes, emergencyRes, locationRes, activityRes, statsRes] = await Promise.all([
          fetchWithAuth(`/api/dashboard/sensor${buildQuery(params)}`),
          fetchWithAuth(`/api/history${buildQuery(params)}`),
          fetchWithAuth(serialNumber ? `/api/location/history/serial/${serialNumber}${buildQuery(params)}` : `/api/location/history/${deviceId}${buildQuery(params)}`),
          fetchWithAuth(`/api/activity${buildQuery(params)}`),
          fetchWithAuth('/api/history/stats', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ startDate, endDate, deviceId, serialNumber }), }),
        ]);

        const parseData = async (res: Response | null, mapper: (row: any) => any) => {
          if (!res?.ok) return [];
          try { const json = await res.json(); return Array.isArray(json.data) ? json.data.map(mapper) : []; } catch (e) { return []; }
        };

        setSensorLogs(await parseData(sensorRes, (row: any) => ({ id: row.id || Math.random().toString(), eventType: row.event_type || row.type || '-', details: row.details || row.value || '-', timestamp: row.timestamp || '-' })));
        setEmergencyHistory(await parseData(emergencyRes, (row: any) => ({ id: row.id || Math.random().toString(), type: row.event_type || '-', triggeredBy: row.triggered_by || '-', status: row.status || '-', timestamp: row.timestamp || '-' })));
        setLocationTracking(await parseData(locationRes, (row: any) => ({ id: row.id || Math.random().toString(), street: row.street_name || '-', place: row.place_name || '-', barangay: row.barangay || row.city_name || '-', timestamp: row.timestamp || '-' })));
        setActivityTimeline(await parseData(activityRes, (row: any) => ({ activity: row.activity_type || row.event_type || '-', dateTime: row.timestamp || '-' })));

        const statsData = statsRes?.ok ? await statsRes.json() : null;
        if (statsData?.data) {
          const stats = statsData.data;
          setHistoryStats(stats);
          setSummaryCards(createSummaryCards(formatHistoryStats(stats)));
        } else { setSummaryCards([]); }
      } catch (err) { console.error(err); } finally { setLoading(false); }
    };
    fetchAll();
  }, [startDate, endDate]);

  // Socket Updates
  useEffect(() => {
    if (newSensorLogs?.length) setSensorLogs(prev => [...newSensorLogs.map((e:any) => ({ id: e.id, eventType: e.event_type, details: e.details, timestamp: e.timestamp })), ...prev]);
    if (newEmergencyAlerts?.length) setEmergencyHistory(prev => [...newEmergencyAlerts.map((e:any) => ({ id: e.id, type: e.type, triggeredBy: e.triggered_by || '-', status: e.status || '-', timestamp: e.timestamp })), ...prev]);
    if (newLocations?.length) setLocationTracking(prev => [...newLocations.map((e:any) => ({ id: e.id, street: e.street_name || '-', place: e.place_name || '-', barangay: e.barangay || '-', timestamp: e.timestamp })), ...prev]);
    if (newActivities?.length) setActivityTimeline(prev => [...newActivities.map((e:any) => ({ activity: e.activity_type || '-', dateTime: e.timestamp })), ...prev]);
  }, [newSensorLogs, newEmergencyAlerts, newLocations, newActivities]);

  const tabs = [{ label: "Sensors", id: 0 }, { label: "Emergency", id: 1 }, { label: "Location", id: 2 }, { label: "Activity", id: 3 }];

  return (
    <Box sx={{ 
        display: 'flex', 
        flexDirection: 'column', 
        backgroundColor: isDark ? '#000000' : '#F2F2F7',
        height: { xs: 'auto', lg: 'calc(100vh - 70px)' },
        overflow: { xs: 'visible', lg: 'hidden' }, 
        transition: 'background-color 0.2s ease'
    }}>
      <Box sx={{ p: { xs: 2, sm: 2, lg: 1.5 }, overflow: 'hidden', display: 'flex', flexDirection: 'column', flex: 1, gap: 1.5 }}>
        
        {/* 1. HEADER & SUMMARY CARDS */}
        <Stack spacing={1.5} sx={{ flexShrink: 0 }}>
          <Box sx={{ display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', lg: 'repeat(4, 1fr)' }, gap: 1.5, width: '100%' }}>
            {(summaryCards.length > 0 ? summaryCards : [{ label: 'Peak Time', isLoading: true }, { label: 'Distance', isLoading: true }, { label: 'Top Spot', isLoading: true }, { label: 'Uptime', isLoading: true }]).map((card, i) => (
              <Paper 
                key={i} 
                elevation={0} 
                sx={{ 
                  p: 2, 
                  borderRadius: '16px', 
                  bgcolor: isDark ? '#1C1C1E' : '#FFFFFF', 
                  border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none', 
                  height: 110, 
                  display: 'flex', 
                  flexDirection: 'column', 
                  justifyContent: 'center' 
                }}
              >
                {card.num ? (
                  <Typography variant="h4" fontWeight={800} sx={{ color: isDark ? '#FFF' : '#1C1C1E', fontSize: { xs: '1.3rem', lg: '1.8rem' }, lineHeight: 1.2 }}>
                    {card.num}
                  </Typography>
                ) : (
                  <Box sx={{ width: '60%', height: 32, borderRadius: 2, bgcolor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)', mb: 0.5 }} />
                )}
                <Typography variant="caption" sx={{ color: 'text.secondary', fontWeight: 600, textTransform: 'uppercase', mt: 0.5, fontSize: '0.65rem' }}>
                  {card.label}
                </Typography>
                {card.subtitle && (
                  <Typography variant="caption" sx={{ color: IOS_BLUE, fontWeight: 600, fontSize: '0.7rem' }}>
                    {card.subtitle}
                  </Typography>
                )}
              </Paper>
            ))}
          </Box>

          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5} justifyContent="flex-end">
               <Stack direction="row" spacing={1}>
                  <TextField type="date" size="small" value={startDate} onChange={e => setStartDate(e.target.value)} sx={inputSx(isDark)} />
                  <Box component={ArrowForwardIosIcon} sx={{ fontSize: 12, alignSelf: 'center', color: 'text.disabled', display: { xs: 'none', sm: 'block' } }} />
                  <TextField type="date" size="small" value={endDate} onChange={e => setEndDate(e.target.value)} sx={inputSx(isDark)} />
               </Stack>
               <Button variant="contained" startIcon={<FileDownloadOutlinedIcon />} onClick={handleExportPDF} sx={{ borderRadius: '12px', bgcolor: IOS_BLUE, fontWeight: 600, textTransform: 'none', height: 40 }}>Export</Button>
          </Stack>
        </Stack>

        {/* 2. MAIN CONTENT LAYOUT */}
        <Box sx={{ display: 'flex', flexDirection: { xs: 'column', lg: 'row' }, gap: 1.5, flex: 1, minHeight: 0, width: '100%', alignItems: 'stretch' }}>
          
          {/* OVERVIEW SIDEBAR */}
          <Box sx={{ width: { xs: '100%', lg: '27%' }, flexShrink: 0, order: { xs: -1, lg: 2 }, minHeight: 0, minWidth: 0, height: { xs: 'auto', lg: '100%' } }}>
            <HistorySidebar summary={historyStats} loading={loading} error={error} />
          </Box>

          {/* TABS & DATA CONTENT */}
          <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', order: 1, minHeight: 0, minWidth: 0, height: { xs: 'auto', lg: '100%' } }}>
            
            {/* TABS CONTAINER: Snug on Desktop, Full on Mobile */}
            <Paper 
              elevation={0} 
              sx={{ 
                mb: 1.5, 
                borderRadius: '16px', 
                bgcolor: isDark ? '#1C1C1E' : '#FFFFFF', 
                p: 0.5, 
                // FIX: This removes the empty black bar.
                width: { xs: '100%', lg: 'auto' }, 
                alignSelf: { lg: 'flex-start' },
                minWidth: 0, 
                border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none', 
                flexShrink: 0, 
                overflow: 'hidden' 
              }}
            >
              <Tabs value={tab} onChange={handleChange} variant={isMobileLayout ? "fullWidth" : "scrollable"} sx={{ minHeight: 36 }}> 
                {tabs.map((t) => <Tab key={t.id} label={t.label} sx={tabSx} />)}
              </Tabs>
            </Paper>

            <Box sx={{ flex: 1, minHeight: 0, minWidth: 0, position: 'relative' }}>
              {/* 
                 RESTORED: Conditional positioning
                 Mobile: Relative (flows naturally).
                 Desktop: Absolute (pins to container).
              */}
              <Box sx={{ 
                  position: { xs: 'relative', lg: 'absolute' }, 
                  top: 0, left: 0, right: 0, bottom: 0, 
                  height: { xs: 'auto', lg: '100%' },
                  overflow: 'hidden' 
              }}>
                {tab === 0 && <SensorLogsTab data={sensorLogs} loading={loading} error={error} />}
                {tab === 1 && <EmergencyHistoryTab data={emergencyHistory} loading={loading} error={error} />}
                {tab === 2 && <LocationTrackingTab data={locationTracking} loading={loading} error={error} />}
                {tab === 3 && <ActivityTimelineTab data={activityTimeline} loading={loading} error={error} />}
              </Box>
            </Box>
          </Box>
        </Box>
      </Box>
    </Box>
  );
} 
import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import { useLanguage } from '../../../context/LanguageContext';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import HighlightIcon from '@mui/icons-material/Highlight';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchNightReflector = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/nightreflector');
    if (!res.ok) {
      if (res.status === 404) return { data: [] };
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return { data: [] };
  }
};

const DashboardNightReflectorCard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const COLOR = '#AF52DE';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true); else setLoading(true);
      try {
        const res = await fetchNightReflector();
        if (mounted && res) setData(res);
      } finally {
        if (mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const refl = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const eventType = refl ? refl.event_type : null;
  const status = refl ? refl.status : null;  // NEW: Get status field from database
  const detectedAt = refl ? (refl.detected_at || refl.timestamp) : null;
  
  // Calculate how old the data is
  let dataAgeMinutes = null;
  let isDataStale = false;
  if (detectedAt) {
    const detectedTime = new Date(detectedAt).getTime();
    const nowTime = new Date().getTime();
    dataAgeMinutes = Math.floor((nowTime - detectedTime) / (1000 * 60));
    isDataStale = dataAgeMinutes > 5; // Data older than 5 minutes is stale
  }
  
  // Get LED status from payload if available
  let ledStatus = null;
  let payloadData = null;
  
  if (refl && refl.payload) {
    try {
      payloadData = typeof refl.payload === 'string' ? JSON.parse(refl.payload) : refl.payload;
      ledStatus = payloadData?.led_status; // "ON" or "OFF"
      console.log('[NightReflectorCard] Payload parsed:', payloadData);
      console.log('[NightReflectorCard] LED Status:', ledStatus);
    } catch (e) {
      console.error('Error parsing payload:', e);
    }
  }
  
  // Determine display based on LED status (what device actually did)
  // LED ON = device detected DARK = Status: ON
  // LED OFF = device detected LIGHT = Status: OFF
  let statusLabel = null;
  let displayText = null;
  let isOn = false;
  
  if (ledStatus) {
    if (ledStatus?.toUpperCase() === 'ON') {
      statusLabel = 'ON';
      isOn = true;
      displayText = `🌙 Dark detected: ${detectedAt ? new Date(detectedAt).toLocaleTimeString() : 'Unknown'}`;
    } else if (ledStatus?.toUpperCase() === 'OFF') {
      statusLabel = 'OFF';
      isOn = false;
      displayText = `☀️ Light detected: ${detectedAt ? new Date(detectedAt).toLocaleTimeString() : 'Unknown'}`;
    }
  } else if (status) {
    // Use status field from database (matches enum: 'on'/'off')
    if (status?.toLowerCase() === 'on') {
      statusLabel = 'ON';
      isOn = true;
      displayText = `🌙 Dark detected: ${detectedAt ? new Date(detectedAt).toLocaleTimeString() : 'Unknown'}`;
    } else if (status?.toLowerCase() === 'off') {
      statusLabel = 'OFF';
      isOn = false;
      displayText = `☀️ Light detected: ${detectedAt ? new Date(detectedAt).toLocaleTimeString() : 'Unknown'}`;
    }
  } else if (eventType) {
    // Fallback: use event type if neither ledStatus nor status available
    if (eventType === 'dark_detected') {
      statusLabel = 'ON';
      isOn = true;
      displayText = `🌙 Dark detected: ${detectedAt ? new Date(detectedAt).toLocaleTimeString() : 'Unknown'}`;
    } else if (eventType === 'light_detected') {
      statusLabel = 'OFF';
      isOn = false;
      displayText = `☀️ Light detected: ${detectedAt ? new Date(detectedAt).toLocaleTimeString() : 'Unknown'}`;
    }
  }
  
  // Add staleness indicator
  if (isDataStale && displayText) {
    displayText += ` (${dataAgeMinutes} min ago)`;
  }

  return (
    <DashboardCardBoundary>
      <Paper
        elevation={0}
        sx={{
          p: 2.5, 
          borderRadius: '24px', 
          minHeight: 180, 
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'space-between',
          background: isOn 
             ? (isDark ? `linear-gradient(180deg, #1C1C1E 0%, ${alpha(COLOR, 0.2)} 100%)` : `linear-gradient(180deg, #FFFFFF 0%, ${alpha(COLOR, 0.05)} 100%)`)
             : (isDark ? '#1C1C1E' : '#FFFFFF'),
          border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
          boxShadow: isOn && !isDark ? `0 8px 24px ${alpha(COLOR, 0.15)}` : 'none',
          position: 'relative', 
          overflow: 'hidden'
        }}
      >
        {refreshing && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 2, background: `linear-gradient(90deg, transparent, ${theme.palette.primary.main}, transparent)`, animation: 'loadingScan 1.5s infinite linear', '@keyframes loadingScan': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } } }} />
        )}
        
        {/* Header */}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}` }}>
            <HighlightIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Typography variant="caption" fontWeight={700} sx={{ color: isDark ? '#8E8E93' : '#C7C7CC', letterSpacing: 1 }}>
            {t('dashboard.lights')}
          </Typography>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', transition: 'all 0.2s ease-in-out' }}>
            
            {/* SLOT A: LABEL (Always Visible) */}
            <Box sx={{ minHeight: 20, mb: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block', lineHeight: 1 }}>
                Status
              </Typography>
            </Box>

            {/* SLOT B: VALUE (The Fix: We render the Typography ALWAYS to hold the height) */}
            <Typography variant="h6" fontWeight={800} sx={{ 
              color: (loading && !refreshing) || statusLabel === null ? (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)') : (isOn ? COLOR : (isDark ? '#FFF' : '#1C1C1E')),
              lineHeight: 1.2, 
              overflow: 'hidden', 
              textOverflow: 'ellipsis', 
              display: '-webkit-box', 
              WebkitLineClamp: 2,
              minHeight: '29px' // Force exact height to prevent jump
            }}>
              {loading && !refreshing ? (
                 <Skeleton width="50%" />
              ) : (
                 statusLabel === null ? 'Syncing...' : statusLabel
              )}
            </Typography>

            {/* SLOT C: EVENT DISPLAY (Only shows LATEST event - either dark OR light) */}
            <Box sx={{ minHeight: 20, mt: 0.75, overflow: 'hidden' }}>
                <Typography variant="caption" sx={{ 
                    color: isDataStale ? (isDark ? '#FF6B6B' : '#FF4444') : (isDark ? '#8E8E93' : '#A9A9AE'), 
                    fontWeight: isDataStale ? 600 : 400, 
                    lineHeight: 1.4, 
                    display: 'block'
                }}>
                    {loading && !refreshing ? (
                         <Skeleton width="70%" />
                    ) : (
                        displayText || 'Waiting for device...'
                    )}
                    {isDataStale && displayText && (
                      <Box component="span" sx={{ display: 'block', mt: 0.5, fontSize: '0.7rem', opacity: 0.8 }}>
                        ⚠️ Device hasn't updated in {dataAgeMinutes} minutes
                      </Box>
                    )}
                </Typography>
            </Box>
        </Box>
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardNightReflectorCard;
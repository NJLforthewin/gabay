import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import { useLanguage } from '../../../context/LanguageContext';
import { Paper, Stack, Typography, Box, Skeleton, alpha, useTheme } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchEmergency = async () => {
  try {
    const res = await fetchWithAuth('/api/dashboard/emergency');
    if (!res.ok) {
      if (res.status === 404) return null;
      throw new Error(`HTTP ${res.status}`);
    }
    return await res.json();
  } catch (error) {
    return null;
  }
};

const DashboardEmergencyCard: React.FC = () => {
  const { t } = useLanguage();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const COLOR = '#FF3B30';

  useEffect(() => {
    let mounted = true;
    const fetchData = async (isBackground = false) => {
      if (isBackground) setRefreshing(true); else setLoading(true);
      try {
        const res = await fetchEmergency();
        if (mounted && res) setData(res);
      } finally {
        if (mounted) { setLoading(false); setRefreshing(false); }
      }
    };
    fetchData();
    const interval = setInterval(() => fetchData(true), 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const emer = data?.status ? data : null;
  const status = emer ? 'EMERGENCY!' : null;
  const eventType = emer?.event_type || null;
  const minutesAgo = emer?.minutes_ago ?? null;
  const location = emer?.location || null;
  const timestamp = emer?.timestamp || null;
  
  const isAlert = status !== null;

  return (
    <DashboardCardBoundary>
      <Paper
        elevation={0}
        sx={{
          p: 2.5, borderRadius: '24px', 
          minHeight: 180,
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'space-between',
          background: isAlert ? (isDark ? alpha(COLOR, 0.15) : '#FFEFEE') : (isDark ? '#1C1C1E' : '#FFFFFF'),
          border: isAlert ? `1px solid ${COLOR}` : (isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)'),
          position: 'relative', overflow: 'hidden'
        }}
      >
        {refreshing && (
          <Box sx={{ position: 'absolute', top: 0, left: 0, width: '100%', height: 2, background: `linear-gradient(90deg, transparent, ${theme.palette.primary.main}, transparent)`, animation: 'loadingScan 1.5s infinite linear', '@keyframes loadingScan': { '0%': { transform: 'translateX(-100%)' }, '100%': { transform: 'translateX(100%)' } } }} />
        )}
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start">
          <Box sx={{ width: 36, height: 36, borderRadius: '10px', background: `linear-gradient(135deg, ${COLOR} 0%, ${alpha(COLOR, 0.7)} 100%)`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 4px 12px ${alpha(COLOR, 0.3)}` }}>
            <WarningIcon sx={{ color: 'white', fontSize: 20 }} />
          </Box>
          <Typography variant="caption" fontWeight={700} sx={{ color: isAlert ? COLOR : (isDark ? '#8E8E93' : '#C7C7CC'), letterSpacing: 1 }}>
            {t('dashboard.emergency')}
          </Typography>
        </Stack>

        <Box sx={{ display: 'flex', flexDirection: 'column', transition: 'all 0.2s ease-in-out' }}>
            
            {/* SLOT A: LABEL (Always Visible) */}
            <Box sx={{ minHeight: 20, mb: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" color={isDark ? '#8E8E93' : 'text.secondary'} fontWeight={600} sx={{ textTransform: 'uppercase', display: 'block', lineHeight: 1 }}>
                Status
              </Typography>
            </Box>

            {/* SLOT B: VALUE (Always holds height) */}
            <Typography variant="h6" fontWeight={800} sx={{ 
              color: (loading && !refreshing) || status === null ? (isDark ? 'rgba(255,255,255,0.5)' : 'rgba(0,0,0,0.5)') : (isAlert ? COLOR : (isDark ? '#FFF' : '#1C1C1E')),
              lineHeight: 1.2, 
              overflow: 'hidden', 
              textOverflow: 'ellipsis', 
              display: '-webkit-box', 
              WebkitLineClamp: 2,
              minHeight: '29px'
            }}>
              {loading && !refreshing ? (
                <Skeleton width="50%" />
              ) : (
                status === null ? 'Ready - No Alert' : status
              )}
            </Typography>

            {/* SLOT C: FOOTER (Always at bottom - location + time) */}
            <Box sx={{ minHeight: 20, mt: 0.75, overflow: 'hidden' }}>
              <Typography variant="caption" sx={{ 
                color: isAlert ? COLOR : (isDark ? '#8E8E93' : '#A9A9AE'), 
                fontWeight: isAlert ? 600 : 400, 
                lineHeight: 1.4, 
                display: 'block'
              }}>
                {loading && !refreshing ? (
                  <Skeleton width="70%" />
                ) : isAlert && location ? (
                  <>
                    <Box 
                      component="a"
                      href={location}
                      target="_blank"
                      rel="noopener noreferrer"
                      sx={{ 
                        color: '#0B7EFF',
                        textDecoration: 'none',
                        '&:hover': { textDecoration: 'underline' },
                        display: 'block',
                        mb: 0.5
                      }}
                    >
                      📍 View on Map
                    </Box>
                    Button pressed {minutesAgo !== null && minutesAgo !== undefined ? `(${minutesAgo} min${minutesAgo !== 1 ? 's' : ''} ago)` : 'just now'}
                  </>
                ) : isAlert ? (
                  `Button pressed (${minutesAgo !== null && minutesAgo !== undefined ? `${minutesAgo} min${minutesAgo !== 1 ? 's' : ''} ago` : 'just now'})`
                ) : (
                  'Waiting for device...'
                )}
              </Typography>
            </Box>
        </Box>
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardEmergencyCard;
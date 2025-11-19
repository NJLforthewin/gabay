import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import LoadingValue from '../../utils/LoadingValue';
import { useTheme } from '@mui/material/styles';
import { Paper, Stack, Typography } from '@mui/material';
import TimelineIcon from '@mui/icons-material/Timeline'; 
import { fetchWithAuth } from '../../../utils/fetchWithAuth';

const fetchActivity = async () => {
  const res = await fetchWithAuth('/api/dashboard/activity');
  return await res.json();
};

const DashboardActivityCard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const theme = useTheme();

  useEffect(() => {
    let mounted = true;
    let lastData: any = null;
    const fetchAndUpdate = () => {
      setLoading(true);
      setError(null);
      fetchActivity().then(res => {
        if (mounted) {
          if (res && Object.keys(res).length > 0) {
            setData(res);
            lastData = res;
          } else if (lastData) {
            setData(lastData);
          }
          setLoading(false);
        }
      }).catch((err) => {
        if (mounted) {
          setError('Failed to fetch activity data. Check network/API.');
          console.error('[DashboardActivityCard] Fetch error:', err);
          if (lastData) {
            setData(lastData);
          }
          setLoading(false);
        }
      });
    };
    fetchAndUpdate();
    const interval = setInterval(fetchAndUpdate, 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  const act = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const activity =
    !loading && act && (act.event_type || act.last_activity || act.activity_type || act.activity)
      ? act.event_type ?? act.last_activity ?? act.activity_type ?? act.activity
      : loading
        ? ''
        : 'Missing';
  const steps =
    !loading && act && act.payload && typeof act.payload.steps !== 'undefined' && act.payload.steps !== null && String(act.payload.steps).trim()
      ? act.payload.steps
      : loading
        ? ''
        : 'Missing';

  const cardContent = (
    <>
      <Stack spacing={0.5}>
        <Typography variant="caption" color="text.secondary">
          Status
        </Typography>
                <Typography variant="h6" fontWeight="600" noWrap title={activity} component="span" sx={{ height: '1.6em', display: 'inline-block' }}>
          <LoadingValue loading={loading} value={activity} height="1.52em" />
        </Typography>
      </Stack>
      <Stack spacing={0.5} sx={{ mt: 1 }}>
        <Typography variant="caption" color="text.secondary">
          Steps
        </Typography>
        <Typography variant="body2" noWrap title={steps ? `${steps} steps today` : ''} component="span">
          <LoadingValue loading={loading} value={steps ? `${steps} steps today` : ''} height="1.48em" />
        </Typography>
      </Stack>
    </>
  );

  return (
    <DashboardCardBoundary>
      {error && (
        <Typography color="error" sx={{ mb: 1, fontWeight: 'bold' }}>{error}</Typography>
      )}
      <Paper 
        elevation={2} 
        sx={{ 
          p: 2, 
          borderRadius: 3, 
          height: '100%', 
          display: 'flex', 
          flexDirection: 'column', 
          justifyContent: 'space-between' 
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 2 }}>
          <Typography variant="body2" fontWeight="600" color="text.secondary">
            ACTIVITY
          </Typography>
          <TimelineIcon sx={{ color: theme.palette.primary.main, fontSize: '2rem' }} />
        </Stack>
        {cardContent}
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardActivityCard;


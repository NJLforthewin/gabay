import React, { useState, useEffect } from 'react';
import DashboardCardBoundary from './DashboardCardBoundary';
import { Paper, Stack, Typography } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning'; // Icon for emergency
import { fetchWithAuth } from '../../../utils/fetchWithAuth';
import LoadingValue from '../../utils/LoadingValue';
import { useTheme } from '@mui/material/styles';

const fetchEmergency = async () => {
  const res = await fetchWithAuth('/api/dashboard/emergency');
  return await res.json();
};

const DashboardEmergencyCard: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const theme = useTheme();

  useEffect(() => {
    let mounted = true;
    let lastData: any = null;
    const fetchAndUpdate = () => {
      setLoading(true);
      fetchEmergency().then(res => {
        if (mounted) {
          if (res && Object.keys(res).length > 0) {
            setData(res);
            lastData = res;
          } else if (lastData) {
            setData(lastData);
          }
          setLoading(false);
        }
      }).catch(() => {
        if (mounted && lastData) {
          setData(lastData);
          setLoading(false);
        }
      });
    };
    fetchAndUpdate();
    const interval = setInterval(fetchAndUpdate, 5000);
    return () => { mounted = false; clearInterval(interval); };
  }, []);

  // Accept both object and array response, map correct backend fields
  const emer = Array.isArray(data?.data) ? data.data[0] : Array.isArray(data) ? data[0] : data;
  const status = !loading && emer && (emer.alert_type || emer.status) && String(emer.alert_type ?? emer.status).trim()
    ? emer.alert_type ?? emer.status
    : '';
  // default trigger type value as requested
  const triggerType = !loading && emer && emer.trigger_type && String(emer.trigger_type).trim()
    ? emer.trigger_type
    : '';
  return (
    <DashboardCardBoundary>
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
            EMERGENCY
          </Typography>
          <WarningIcon sx={{ color: theme.palette.error.main, fontSize: '2rem' }} />
        </Stack>
        <Stack spacing={0.5}>
          <Typography variant="caption" color="text.secondary">
            Status
          </Typography>
          <Typography variant="h6" fontWeight="600" noWrap title={String(status)} component="span">
            <LoadingValue loading={loading} value={status} height="1.55em" />
          </Typography>
        </Stack>
        <Stack spacing={0.5} sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Trigger
          </Typography>
          <Typography variant="body2" noWrap title={String(triggerType)} component="span">
            <LoadingValue loading={loading} value={triggerType} height="1.48em" />
          </Typography>
        </Stack>
      </Paper>
    </DashboardCardBoundary>
  );
};

export default DashboardEmergencyCard;

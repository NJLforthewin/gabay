import React, { useState, useEffect } from 'react';
import { Box, Switch, Typography, Tooltip, CircularProgress, useTheme } from '@mui/material';
import WarningIcon from '@mui/icons-material/Warning';
import { fetchWithAuth } from '../utils/fetchWithAuth';

interface PowerSwitchToggleProps {
  deviceId?: number;
  initialStatus?: 'ON' | 'OFF';
  isOnline?: boolean;
  onToggle?: (newStatus: 'ON' | 'OFF') => void;
  size?: 'small' | 'medium';
  showLabel?: boolean;
}

export const PowerSwitchToggle: React.FC<PowerSwitchToggleProps> = ({
  deviceId,
  initialStatus = 'ON',
  isOnline = false,
  onToggle,
  size = 'medium',
  showLabel = true
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  
  const [status, setStatus] = useState<'ON' | 'OFF'>(initialStatus);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setStatus(initialStatus);
  }, [initialStatus]);

  const handleToggle = async () => {
    if (!deviceId || !isOnline) return;

    setLoading(true);
    setError(null);
    const newStatus = status === 'ON' ? 'OFF' : 'ON';

    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
      const res = await fetchWithAuth(
        `${backendUrl}/api/device/power/toggle/${deviceId}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: newStatus })
        }
      );

      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }

      const data = await res.json();
      if (data.success) {
        setStatus(newStatus);
        onToggle?.(newStatus);
      } else {
        setError(data.message || 'Toggle failed');
      }
    } catch (err) {
      console.error('Power toggle failed:', err);
      setError(err instanceof Error ? err.message : 'Toggle failed');
    } finally {
      setLoading(false);
    }
  };

  const isDisabled = !isOnline || loading;
  
  const switchColor = status === 'ON' ? 'success' : 'error';

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: size === 'small' ? 0.5 : 1,
        opacity: isDisabled ? 0.6 : 1,
        transition: 'all 0.2s ease'
      }}
    >
      {/* Loading Spinner */}
      {loading && (
        <CircularProgress
          size={size === 'small' ? 16 : 24}
          sx={{ color: theme.palette[switchColor].main }}
        />
      )}

      {/* Power Switch */}
      <Tooltip 
        title={
          !isOnline 
            ? 'Device is offline - switch disabled'
            : loading 
            ? 'Updating...'
            : error
            ? error
            : `Click to turn ${status === 'ON' ? 'OFF' : 'ON'}`
        }
      >
        <Box sx={{ display: 'flex', alignItems: 'center' }}>
          <Switch
            checked={status === 'ON'}
            onChange={handleToggle}
            disabled={isDisabled}
            color={switchColor}
            size={size === 'small' ? 'small' : 'medium'}
            sx={{
              opacity: isDisabled ? 0.6 : 1,
              cursor: isDisabled ? 'not-allowed' : 'pointer'
            }}
          />
        </Box>
      </Tooltip>

      {/* Status Label */}
      {showLabel && (
        <Typography 
          variant={size === 'small' ? 'caption' : 'body2'}
          fontWeight={600}
          sx={{
            color: status === 'ON' 
              ? (isDark ? '#34C759' : '#34C759')
              : (isDark ? '#FF3B30' : '#FF3B30'),
            textTransform: 'uppercase',
            fontSize: size === 'small' ? '0.7rem' : '0.9rem',
            letterSpacing: '0.5px'
          }}
        >
          {status}
        </Typography>
      )}

      {/* Offline Warning */}
      {!isOnline && (
        <Tooltip title="Device is offline">
          <WarningIcon 
            sx={{ 
              fontSize: size === 'small' ? 14 : 18,
              color: '#FF3B30',
              opacity: 0.7
            }} 
          />
        </Tooltip>
      )}

      {/* Error Indicator */}
      {error && (
        <Tooltip title={error}>
          <WarningIcon 
            sx={{ 
              fontSize: size === 'small' ? 14 : 18,
              color: theme.palette.warning.main,
              animation: 'pulse 1.5s infinite'
            }} 
          />
        </Tooltip>
      )}
    </Box>
  );
};

export default PowerSwitchToggle;

import React from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Stack,
  Typography,
  Chip,
  IconButton,
  Box,
  Link,
  Divider
} from '@mui/material';

// Import MUI Icons
import CloseIcon from '@mui/icons-material/Close';
import SensorsIcon from '@mui/icons-material/Sensors';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import SignpostIcon from '@mui/icons-material/Signpost';
import PlaceIcon from '@mui/icons-material/Place';
import BatteryStdIcon from '@mui/icons-material/BatteryStd';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import AccessTimeIcon from '@mui/icons-material/AccessTime';

export interface DeviceInfo {
  latitude: number | null;
  longitude: number | null;
  timestamp: string | null;
  battery_level?: number | null;
  signal_strength?: number | null;
  speed?: number | null;
  altitude?: number | null;
  accuracy?: number | null;
  isOnline?: boolean;
  street_name?: string | null;
  city_name?: string | null;
  place_name?: string | null;
  context_tag?: string | null;
  poi_name?: string | null;
  poi_type?: string | null;
  poi_lat?: number | null;
  poi_lon?: number | null;
  poi_distance_km?: number | null;
  poi_distance_m?: number | null;
}

interface DeviceInfoModalProps {
  open: boolean;
  onClose: () => void;
  info: DeviceInfo | null;
}

// Helper to format values or show 'N/A'
const formatValue = (value: string | number | null | undefined, unit: string = ''): string => {
  if (value === null || typeof value === 'undefined' || String(value).trim() === '') {
    return 'N/A';
  }
  if (typeof value === 'number') {
    if (unit === ' km' && value % 1 !== 0) {
      return `${value.toFixed(2)}${unit}`;
    }
    if (unit === '%') {
      return `${Math.round(value)}${unit}`;
    }
  }
  return `${value}${unit}`;
};

// Format timestamp with relative time
const formatTimestamp = (timestamp: string | null | undefined): string => {
  if (!timestamp) return 'N/A';
  try {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    
    return date.toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return 'N/A';
  }
};

const DeviceInfoModal: React.FC<DeviceInfoModalProps> = ({ open, onClose, info }) => {
  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', pb: 1 }}>
        <Stack direction="row" spacing={1} alignItems="center">
          <SensorsIcon color="primary" />
          <Typography variant="h6" sx={{ fontWeight: 700 }}>Device Location</Typography>
        </Stack>
        <IconButton onClick={onClose} aria-label="Close" size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ pt: 2 }}>
        {info ? (
          <Stack spacing={2}>
            {/* Online Status Badge - Prominent */}
            <Box>
              <Chip
                icon={<FiberManualRecordIcon fontSize="small" />}
                label={info.isOnline ? 'Online' : 'Offline'}
                color={info.isOnline ? 'success' : 'error'}
                size="medium"
                variant="outlined"
                sx={{
                  fontWeight: 700,
                  fontSize: '0.95rem',
                  padding: '6px 12px',
                  alignSelf: 'flex-start',
                }}
              />
            </Box>

            {/* Location Section */}
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#666', mb: 1.5 }}>
                📍 Location
              </Typography>
              <Stack spacing={1} sx={{ pl: 1 }}>
                {info.street_name && (
                  <InfoItem
                    icon={<SignpostIcon />}
                    label="Street"
                    value={formatValue(info.street_name)}
                  />
                )}
                {info.place_name && (
                  <InfoItem
                    icon={<PlaceIcon />}
                    label="Place"
                    value={formatValue(info.place_name)}
                  />
                )}
                {info.city_name && (
                  <InfoItem
                    icon={<PlaceIcon />}
                    label="City"
                    value={formatValue(info.city_name)}
                  />
                )}
              </Stack>
            </Box>

            {/* POI Section */}
            {(info.poi_name || typeof info.poi_distance_m === 'number' || typeof info.poi_distance_km === 'number') && (
              <>
                <Divider />
                <Box>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#666', mb: 1.5 }}>
                    🏪 Nearby POI
                  </Typography>
                  <Stack spacing={1} sx={{ pl: 1 }}>
                    {info.poi_name && (
                      <Box>
                        <Typography variant="body2" sx={{ fontWeight: 600 }}>
                          {info.poi_name}
                          {info.poi_type && (
                            <Typography
                              component="span"
                              variant="caption"
                              sx={{ color: '#999', ml: 1 }}
                            >
                              ({info.poi_type})
                            </Typography>
                          )}
                        </Typography>
                      </Box>
                    )}
                    {(typeof info.poi_distance_m === 'number' || typeof info.poi_distance_km === 'number') && (
                      <Typography variant="caption" sx={{ color: '#888' }}>
                        {typeof info.poi_distance_m === 'number' && info.poi_distance_m < 1000
                          ? `${Math.round(info.poi_distance_m)}m away`
                          : typeof info.poi_distance_km === 'number'
                            ? `${(info.poi_distance_km).toFixed(1)}km away`
                            : 'N/A'}
                      </Typography>
                    )}
                    {info.poi_lat && info.poi_lon && (
                      <Link
                        href={`${process.env.REACT_APP_OSM_BASE_URL || 'https://www.openstreetmap.org'}/?mlat=${info.poi_lat}&mlon=${info.poi_lon}#map=19/${info.poi_lat}/${info.poi_lon}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        variant="caption"
                        sx={{ mt: 0.5 }}
                      >
                        View on OpenStreetMap →
                      </Link>
                    )}
                  </Stack>
                </Box>
              </>
            )}

            {/* Device Stats Section */}
            <Divider />
            <Box>
              <Typography variant="subtitle2" sx={{ fontWeight: 700, color: '#666', mb: 1.5 }}>
                📊 Device Status
              </Typography>
              <Stack spacing={1.5} sx={{ pl: 1 }}>
                <InfoItem
                  icon={<BatteryStdIcon />}
                  label="Battery"
                  value={formatValue(info.battery_level, '%')}
                />
                <InfoItem
                  icon={<SignalCellularAltIcon />}
                  label="Signal"
                  value={formatValue(info.signal_strength)}
                />
              </Stack>
            </Box>

            {/* Timestamp Section */}
            <Divider />
            <InfoItem
              icon={<AccessTimeIcon />}
              label="Last Update"
              value={formatTimestamp(info.timestamp)}
            />
          </Stack>
        ) : (
          <Typography color="text.secondary" textAlign="center" sx={{ py: 3 }}>
            No device information available.
          </Typography>
        )}
      </DialogContent>

      <DialogActions sx={{ pt: 1 }}>
        <Button onClick={onClose} variant="contained">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
};

// Helper component for consistent info display
const InfoItem: React.FC<{ icon: React.ReactNode; label: string; value: string }> = ({
  icon,
  label,
  value,
}) => (
  <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5 }}>
    <Box sx={{ color: '#007AFF', mt: 0.25, flexShrink: 0 }}>{icon}</Box>
    <Box sx={{ flexGrow: 1 }}>
      <Typography variant="caption" sx={{ color: '#999', fontWeight: 500, display: 'block' }}>
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{ color: '#1a1a1a', fontWeight: 600, mt: 0.25, wordBreak: 'break-word' }}
      >
        {value}
      </Typography>
    </Box>
  </Box>
);

export default DeviceInfoModal;


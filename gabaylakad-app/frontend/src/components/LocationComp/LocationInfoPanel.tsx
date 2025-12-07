import React from 'react';
import {
  Box,
  Paper,
  Stack,
  Typography,
  IconButton,
  Skeleton,
  Divider,
  Button,
  useTheme,
  alpha,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import MapIcon from '@mui/icons-material/Map'; // New Action
import ShareIcon from '@mui/icons-material/IosShare'; // iOS specific share icon
import FlagIcon from '@mui/icons-material/Flag';
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled';
import WifiIcon from '@mui/icons-material/Wifi';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import WarningIcon from '@mui/icons-material/Warning'; // Obstacle warning
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import { keyframes } from '@emotion/react';

// --- Animations ---
const slideInFromRight = keyframes`
  from { transform: translateX(100%); opacity: 0; }
  to { transform: translateX(0); opacity: 1; }
`;

const slideInFromBottom = keyframes`
  from { transform: translateY(100%); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
`;

// --- Types ---
export interface LocationInfoPanelData {
  device_name?: string | null;
  street_name?: string | null;
  city_name?: string | null;
  place_name?: string | null;
  poi_name?: string | null;
  poi_type?: string | null;
  poi_distance_km?: number | null;
  poi_distance_m?: number | null;
  isOnline?: boolean;
  timestamp?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  // Obstacle detection data
  obstacle_distance?: number | null;
  obstacle_severity?: string | null;
  obstacle_history?: Array<{
    id: number;
    distance: number;
    direction?: string | null;
    timestamp: string;
  }> | null;
}

interface LocationInfoPanelProps {
  data: LocationInfoPanelData | null;
  onClose?: () => void;
  isLoading?: boolean;
}

// --- iOS Design Constants ---
const IOS_BLUE = '#007AFF';
const IOS_GREEN = '#34C759';
const IOS_RED = '#FF3B30';
const IOS_BG_GRAY = '#F2F2F7';
const IOS_FONT = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif';

const LocationInfoPanel: React.FC<LocationInfoPanelProps> = ({ data, onClose, isLoading = false }) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  if (!data) return null;

  // --- Logic ---
  const locationTitle = data.place_name || data.street_name || 'Unknown Location';
  const locationSubtitle = data.city_name || 'City not available';
  
  const formatTime = (ts: string | null | undefined) => {
    if (!ts) return 'N/A';
    return new Date(ts).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  // New "Something Else" Action: Open in Google Maps
  const handleOpenMaps = () => {
    if (data.latitude && data.longitude) {
      const mapsBaseUrl = process.env.REACT_APP_GOOGLE_MAPS_BASE_URL || 'https://www.google.com/maps';
      window.open(`${mapsBaseUrl}/search/?api=1&query=${data.latitude},${data.longitude}`, '_blank');
    }
  };

  // Share Handler
  const handleShare = async () => {
    const mapsBaseUrl = process.env.REACT_APP_GOOGLE_MAPS_BASE_URL || 'https://www.google.com/maps';
    const shareData = {
      title: data.device_name || 'Device Location',
      text: `Current location: ${locationTitle}`,
      url: `${mapsBaseUrl}/search/?api=1&query=${data.latitude},${data.longitude}`
    };
    try {
      if (navigator.share) {
        await navigator.share(shareData);
      } else {
        alert('Share not supported on this browser');
      }
    } catch (err) {
      console.log('Error sharing:', err);
    }
  };

  // --- Reusable Row ---
  const InfoRow = ({ icon, label, value, valueColor = isDark ? '#FFF' : '#000', isLast = false }: any) => (
    <Stack direction="row" alignItems="center" sx={{ p: 1.5, minHeight: 48 }}>
      <Box sx={{ 
        color: IOS_BLUE, 
        display: 'flex', 
        alignItems: 'center', 
        justifyContent: 'center',
        mr: 1.5,
        width: 28,
        height: 28,
        bgcolor: isDark ? alpha('#007AFF', 0.1) : 'white',
        borderRadius: '8px',
        boxShadow: isDark ? 'none' : '0 1px 3px rgba(0,0,0,0.05)',
        flexShrink: 0
      }}
      >
        {icon}
      </Box>
      <Box sx={{ flex: 1 }}>
        <Typography variant="caption" sx={{ color: isDark ? 'rgba(255,255,255,0.6)' : '#8E8E93', fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase', display: 'block', mb: 0.3, height: '0.7rem' }}>
          {label}
        </Typography>
        <Box sx={{ minHeight: 22 }}>
          {isLoading ? <Skeleton width="70%" height={22} /> : (
             <Typography variant="body2" sx={{ color: valueColor, fontWeight: 500, fontFamily: IOS_FONT, fontSize: '0.95rem' }}>
               {value}
             </Typography>
          )}
        </Box>
      </Box>
      {!isLast && <Divider sx={{ position: 'absolute', bottom: 0, right: 0, left: 56, borderColor: isDark ? 'rgba(255,255,255,0.1)' : '#E5E5EA' }} />}
    </Stack>
  );

  const PanelContent = () => (
    <Box sx={{ fontFamily: IOS_FONT, display: 'flex', flexDirection: 'column' }}>
      
      {/* Mobile Handle */}
      <Box sx={{ display: { xs: 'flex', lg: 'none' }, justifyContent: 'center', pt: 1, pb: 2.5, flexShrink: 0 }}>
        <Box sx={{ width: 36, height: 5, borderRadius: 4, bgcolor: isDark ? 'rgba(255,255,255,0.3)' : '#C7C7CC' }} />
      </Box>

      {/* Header */}
      <Stack direction="row" justifyContent="space-between" alignItems="flex-start" sx={{ mb: 3, minHeight: 60 }}>
        <Box sx={{ flex: 1, pr: 1.5, overflow: 'hidden' }}>
          <Box sx={{ minHeight: 32, mb: 0.5 }}>
            <Typography variant="h4" sx={{ 
              fontWeight: 700, 
              color: isDark ? '#FFF' : '#000', 
              fontSize: { xs: '1.5rem', lg: '1.75rem' }, 
              letterSpacing: '-0.5px',
              lineHeight: 1.1,
              fontFamily: IOS_FONT,
              wordBreak: 'break-word'
            }}>
              {isLoading ? <Skeleton variant="text" sx={{ width: '100%', height: 32 }} /> : locationTitle}
            </Typography>
          </Box>
          <Box sx={{ minHeight: 20 }}>
            <Typography variant="body1" sx={{ color: isDark ? 'rgba(255,255,255,0.6)' : '#8E8E93', fontFamily: IOS_FONT, wordBreak: 'break-word' }}>
              {isLoading ? <Skeleton variant="text" sx={{ width: '100%', height: 20 }} /> : locationSubtitle}
            </Typography>
          </Box>
        </Box>

        {onClose && (
          <Box sx={{ flexShrink: 0, width: 30, height: 30, ml: 1 }}>
            <IconButton 
              onClick={onClose}
              sx={{ 
                bgcolor: isDark ? alpha('#FFF', 0.1) : '#EEF0F4', 
                color: isDark ? '#FFF' : '#8E8E93',
                width: 30,
                height: 30,
                padding: 0,
                '&:hover': { bgcolor: isDark ? alpha('#FFF', 0.2) : '#E5E5EA', color: isDark ? '#FFF' : '#000' }
              }}
            >
              <CloseIcon sx={{ fontSize: 18, fontWeight: 700 }} />
            </IconButton>
          </Box>
        )}
      </Stack>

      {/* Action Buttons Row */}
      <Stack direction="row" spacing={1.5} sx={{ mb: 3 }}>
        {/* Main Action: Open In Maps */}
        <Button 
          variant="contained" 
          onClick={handleOpenMaps}
          startIcon={<MapIcon />}
          disableElevation
          sx={{ 
            flex: 1,
            bgcolor: IOS_BLUE, 
            borderRadius: '12px', 
            textTransform: 'none', 
            fontWeight: 600,
            fontSize: '1rem',
            py: 1.2,
            fontFamily: IOS_FONT,
            '&:hover': { bgcolor: '#0062CC' }
          }}
        >
          Open in Google Maps
        </Button>

        {/* Secondary Action: Share */}
        <Button 
          variant="contained" 
          onClick={handleShare}
          disableElevation
          sx={{ 
            minWidth: 54,
            px: 0,
            bgcolor: isDark ? alpha('#FFF', 0.1) : '#EEF0F4', 
            color: IOS_BLUE,
            borderRadius: '12px', 
            '&:hover': { bgcolor: isDark ? alpha('#FFF', 0.2) : '#E5E5EA' }
          }}
        >
          <ShareIcon sx={{ fontSize: 22 }} />
        </Button>
      </Stack>

      {/* Data List (Order: Landmark -> Time -> Status) */}
      <Box sx={{ 
        bgcolor: isDark ? '#1C1C1E' : IOS_BG_GRAY, 
        borderRadius: '12px', 
        overflow: 'hidden',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.04)',
        display: 'flex',
        flexDirection: 'column'
      }}>
        
        {/* Obstacle Detection Section */}
        {(data.obstacle_distance !== null && data.obstacle_distance !== undefined) && (
          <>
            <Box sx={{ position: 'relative', minHeight: 64 }}>
              <InfoRow 
                icon={<WarningIcon fontSize="small" sx={{ 
                  color: data.obstacle_severity === 'critical' ? '#FF3B30' : 
                         data.obstacle_severity === 'high' ? '#FF9500' : 
                         data.obstacle_severity === 'medium' ? '#FFCC00' : '#34C759'
                }} />}
                label="Obstacle Detection"
                value={`${data.obstacle_distance} cm (${data.obstacle_severity})`}
                valueColor={data.obstacle_severity === 'critical' ? IOS_RED : 
                           data.obstacle_severity === 'high' ? '#FF9500' :
                           data.obstacle_severity === 'medium' ? '#FFCC00' : IOS_GREEN}
              />
            </Box>
            {data.obstacle_history && data.obstacle_history.length > 0 && (
              <Box sx={{ px: 1.5, py: 1, borderTop: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid #E5E5EA', bgcolor: isDark ? alpha('#000', 0.2) : alpha('#000', 0.02) }}>
                <Typography variant="caption" sx={{ color: isDark ? 'rgba(255,255,255,0.5)' : '#8E8E93', fontWeight: 600, fontSize: '0.7rem', textTransform: 'uppercase', display: 'block', mb: 1 }}>
                  Recent Events
                </Typography>
                <Stack spacing={0.5}>
                  {data.obstacle_history.slice(0, 3).map((event, idx) => (
                    <Typography key={idx} variant="caption" sx={{ color: isDark ? 'rgba(255,255,255,0.7)' : '#555', fontSize: '0.8rem' }}>
                      • {event.distance}cm {event.direction ? `(${event.direction})` : ''} - {new Date(event.timestamp).toLocaleTimeString()}
                    </Typography>
                  ))}
                </Stack>
              </Box>
            )}
          </>
        )}
        
        {/* 1. Landmark */}
        <Box sx={{ position: 'relative', minHeight: 64 }}>
           <InfoRow 
             icon={<FlagIcon fontSize="small" sx={{ color: IOS_BLUE }} />}
             label="Nearest Landmark"
             value={data.poi_name || 'Searching for landmarks...'}
           />
        </Box>

        {/* 2. Time */}
        <Box sx={{ position: 'relative', minHeight: 64 }}>
           <InfoRow 
             icon={<AccessTimeFilledIcon fontSize="small" sx={{ color: IOS_BLUE }} />}
             label="Last Updated"
             value={formatTime(data.timestamp)}
           />
        </Box>

        {/* 3. Status */}
        <Box sx={{ position: 'relative', minHeight: 64 }}>
          <InfoRow 
             icon={data.isOnline ? <WifiIcon fontSize="small" sx={{ color: IOS_GREEN }} /> : <WifiOffIcon fontSize="small" sx={{ color: IOS_RED }} />}
             label="Connection Status"
             value={data.isOnline ? 'Device Online' : 'Device Offline'}
             valueColor={data.isOnline ? IOS_GREEN : IOS_RED}
             isLast
           />
        </Box>

      </Box>

    </Box>
  );

  return (
    <>
      {/* Mobile */}
      <Paper
        elevation={0}
        sx={{
          display: { xs: 'flex', lg: 'none' },
          flexDirection: 'column',
          position: 'fixed',
          bottom: 0,
          left: 0,
          right: 0,
          zIndex: 1050,
          borderRadius: '24px 24px 0 0',
          maxHeight: '90vh',
          overflow: 'auto',
          scrollbarGutter: 'stable',
          padding: { xs: '16px 16px 24px', sm: '20px 20px 24px' },
          backgroundColor: isDark ? 'rgba(28, 28, 30, 0.95)' : 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(20px)',
          webkitBackdropFilter: 'blur(20px)',
          boxShadow: isDark ? '0 -10px 40px rgba(0, 0, 0, 0.5)' : '0 -10px 40px rgba(0, 0, 0, 0.1)',
          animation: `${slideInFromBottom} 0.4s cubic-bezier(0.32, 0.72, 0, 1)`,
        }}
      >
        <PanelContent />
      </Paper>

      {/* Desktop */}
      <Paper
        elevation={0}
        sx={{
          display: { xs: 'none', lg: 'flex' },
          flexDirection: 'column',
          position: 'fixed',
          right: 0,
          top: 80,
          bottom: 24,
          zIndex: 1050,
          width: '380px',
          borderRadius: '16px 0 0 16px',
          overflow: 'auto',
          scrollbarGutter: 'stable',
          padding: '28px',
          backgroundColor: isDark ? 'rgba(28, 28, 30, 0.95)' : 'rgba(255, 255, 255, 0.9)',
          backdropFilter: 'blur(20px)',
          webkitBackdropFilter: 'blur(20px)',
          boxShadow: isDark ? '-10px 0 40px rgba(0, 0, 0, 0.5)' : '-10px 0 40px rgba(0, 0, 0, 0.1)',
          borderLeft: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
          animation: `${slideInFromRight} 0.5s cubic-bezier(0.32, 0.72, 0, 1)`,
          '&::-webkit-scrollbar': { width: '0px' },
        }}
      >
        <PanelContent />
      </Paper>
    </>
  );
};

export default LocationInfoPanel;
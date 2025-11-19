import React from 'react';
import {
  Box,
  Paper,
  Stack,
  Typography,
  Chip,
  Divider,
  IconButton,
  Skeleton,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import PlaceIcon from '@mui/icons-material/Place';
import StorefrontIcon from '@mui/icons-material/Storefront';
import AccessTimeIcon from '@mui/icons-material/AccessTime';
import { keyframes } from '@emotion/react';

// Define animations
const slideInFromRight = keyframes`
  from {
    transform: translateX(100%);
    opacity: 0;
  }
  to {
    transform: translateX(0);
    opacity: 1;
  }
`;

const slideInFromBottom = keyframes`
  from {
    transform: translateY(100%);
    opacity: 0;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
`;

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
}

interface LocationInfoPanelProps {
  data: LocationInfoPanelData | null;
  onClose?: () => void;
  isLoading?: boolean;
}

/**
 * LocationInfoPanel Component with Enhanced Animations
 * 
 * Responsive panel that displays location information:
 * - Mobile: Fixed bottom panel with slide-up animation
 * - Desktop (lg+): Right sidebar with slide-in animation
 */
const LocationInfoPanel: React.FC<LocationInfoPanelProps> = ({ data, onClose, isLoading = false }) => {
  if (!data) return null;

  // Format timestamp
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

  // Format location name from components
  const getLocationName = (): string => {
    const parts = [];
    if (data.place_name) parts.push(data.place_name);
    if (data.street_name) parts.push(data.street_name);
    if (data.city_name) parts.push(data.city_name);
    return parts.length > 0 ? parts.join(', ') : 'Unknown Location';
  };

  // Format POI info
  const getPOIInfo = (): string => {
    if (!data.poi_name) return '';
    let info = data.poi_name;
    if (data.poi_type) info += ` (${data.poi_type})`;
    return info;
  };

  const poiDistance = data.poi_distance_m
    ? data.poi_distance_m < 1000
      ? `${Math.round(data.poi_distance_m)}m away`
      : `${(data.poi_distance_m / 1000).toFixed(1)}km away`
    : data.poi_distance_km
      ? `${data.poi_distance_km.toFixed(1)}km away`
      : '';

  return (
    <>
      {/* Mobile: Bottom Panel with Slide-up Animation */}
      <Paper
        elevation={8}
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
          padding: { xs: '16px 16px 20px', sm: '20px 18px 20px' },
          backgroundColor: '#ffffff',
          backgroundImage: 'linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)',
          boxShadow: '0 -4px 20px rgba(0, 0, 0, 0.12)',
          animation: `${slideInFromBottom} 0.4s cubic-bezier(0.34, 1.56, 0.64, 1)`,
          borderTop: '4px solid #007AFF',
        }}
      >
        <LocationPanelContent
          data={data}
          getLocationName={getLocationName}
          getPOIInfo={getPOIInfo}
          poiDistance={poiDistance}
          formatTimestamp={formatTimestamp}
          onClose={onClose}
          isLoading={isLoading}
        />
      </Paper>

      {/* Desktop: Right Sidebar with Slide-in Animation */}
      <Paper
        elevation={12}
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
          padding: '28px',
          backgroundColor: '#ffffff',
          backgroundImage: 'linear-gradient(135deg, #ffffff 0%, #f8fbff 100%)',
          boxShadow: '-8px 4px 32px rgba(0, 0, 0, 0.15)',
          animation: `${slideInFromRight} 0.5s cubic-bezier(0.34, 1.56, 0.64, 1)`,
          borderLeft: '4px solid #007AFF',
          '&::-webkit-scrollbar': {
            width: '6px',
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: '#f1f1f1',
            borderRadius: '10px',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#007AFF',
            borderRadius: '10px',
            '&:hover': {
              backgroundColor: '#005BBF',
            },
          },
        }}
      >
        <LocationPanelContent
          data={data}
          getLocationName={getLocationName}
          getPOIInfo={getPOIInfo}
          poiDistance={poiDistance}
          formatTimestamp={formatTimestamp}
          onClose={onClose}
          isLoading={isLoading}
        />
      </Paper>
    </>
  );
};

/**
 * Reusable content component for both mobile and desktop layouts
 */
interface LocationPanelContentProps {
  data: LocationInfoPanelData;
  getLocationName: () => string;
  getPOIInfo: () => string;
  poiDistance: string;
  formatTimestamp: (ts: string | null | undefined) => string;
  onClose?: () => void;
  isLoading?: boolean;
}

const LocationPanelContent: React.FC<LocationPanelContentProps> = ({
  data,
  getLocationName,
  getPOIInfo,
  poiDistance,
  formatTimestamp,
  onClose,
  isLoading = false,
}) => {
  return (
    <>
      {/* Header with Close Button - ALWAYS VISIBLE */}
      <Stack direction="row" justifyContent="space-between" alignItems="center" sx={{ mb: { xs: 1.5, lg: 3 } }}>
        <Typography
          variant="h6"
          sx={{
            fontWeight: 800,
            color: '#1a1a1a',
            fontSize: { xs: '1.1rem', lg: '1.25rem' },
            letterSpacing: '-0.5px',
          }}
        >
          📍 Location Info
        </Typography>
        {onClose && (
          <IconButton
            size="small"
            onClick={onClose}
            sx={{
              color: '#999',
              transition: 'all 0.2s ease',
              '&:hover': {
                color: '#007AFF',
                backgroundColor: '#f0f8ff',
                transform: 'rotate(90deg)',
              },
            }}
          >
            <CloseIcon />
          </IconButton>
        )}
      </Stack>

      {/* Content - Shows skeleton or actual content */}
      {isLoading ? (
        <SkeletonLoadingContent data={data} />
      ) : (
        <>
      {/* Online Status Badge - No animation delays to prevent blinking */}
      <Box sx={{ mb: { xs: 1.5, lg: 3 } }}>
        <Chip
          icon={<FiberManualRecordIcon fontSize="small" />}
          label={data.isOnline ? 'Online' : 'Offline'}
          color={data.isOnline ? 'success' : 'error'}
          size="medium"
          variant="outlined"
          sx={{
            fontWeight: 700,
            fontSize: '0.95rem',
            padding: '6px 12px',
            border: data.isOnline ? '2px solid #4caf50' : '2px solid #f44336',
            backgroundColor: data.isOnline ? 'rgba(76, 175, 80, 0.08)' : 'rgba(244, 67, 54, 0.08)',
          }}
        />
      </Box>

      {/* Main Location */}
      <Stack spacing={{ xs: 1.2, lg: 2.5 }}>
        {/* Location Name - No animation delays to prevent blinking */}
        <InfoSection
          icon={<PlaceIcon sx={{ fontSize: '28px' }} />}
          title="Current Location"
          content={getLocationName()}
          delay={0}
        />

        {/* POI Information - Conditional */}
        {getPOIInfo() && (
          <>
            <Divider sx={{ my: { xs: 0.3, lg: 0.5 }, opacity: 0.3 }} />
            <InfoSection
              icon={<StorefrontIcon sx={{ fontSize: '28px' }} />}
              title="Nearby POI"
              content={getPOIInfo()}
              subContent={poiDistance}
              delay={0}
            />
          </>
        )}

        {/* Last Update */}
        <Divider sx={{ my: { xs: 0.3, lg: 0.5 }, opacity: 0.3 }} />
        <InfoSection
          icon={<AccessTimeIcon sx={{ fontSize: '28px' }} />}
          title="Last Update"
          content={formatTimestamp(data.timestamp)}
          delay={0}
        />

        {/* Coordinates */}
        {data.latitude && data.longitude && (
          <>
            <Divider sx={{ my: { xs: 0.3, lg: 0.5 }, opacity: 0.3 }} />
            <Box
              sx={{
                padding: { xs: '10px 12px', lg: '12px 16px' },
                backgroundColor: 'rgba(0, 122, 255, 0.05)',
                borderRadius: '12px',
                borderLeft: '4px solid #007AFF',
              }}
            >
              <Typography variant="caption" sx={{ color: '#999', fontWeight: 600, display: 'block', mb: 0.3, fontSize: { xs: '0.65rem', lg: '0.7rem' } }}>
                📌 Coordinates
              </Typography>
              <Typography
                variant="caption"
                sx={{
                  color: '#007AFF',
                  fontFamily: 'monospace',
                  fontWeight: 600,
                  fontSize: { xs: '0.7rem', lg: '0.8rem' },
                  letterSpacing: '0.5px',
                }}
              >
                {data.latitude.toFixed(6)}, {data.longitude.toFixed(6)}
              </Typography>
            </Box>
          </>
        )}
      </Stack>
        </>
      )}
    </>
  );
};

/**
 * Animated Info Section Component
 */
interface InfoSectionProps {
  icon: React.ReactNode;
  title: string;
  content: string;
  subContent?: string;
  delay?: number;
}

const InfoSection: React.FC<InfoSectionProps> = ({ icon, title, content, subContent, delay = 0 }) => {
  return (
    <Box
      sx={{
        padding: { xs: '10px 12px', lg: '14px 16px' },
        backgroundColor: 'rgba(0, 122, 255, 0.04)',
        borderRadius: '12px',
        border: '1px solid rgba(0, 122, 255, 0.1)',
        transition: 'all 0.3s cubic-bezier(0.34, 1.56, 0.64, 1)',
        '&:hover': {
          backgroundColor: 'rgba(0, 122, 255, 0.08)',
          borderColor: 'rgba(0, 122, 255, 0.2)',
          transform: 'translateX(4px)',
          boxShadow: '0 4px 12px rgba(0, 122, 255, 0.15)',
        },
      }}
    >
      <Stack direction="row" spacing={1} alignItems="flex-start">
        <Box
          sx={{
            color: '#007AFF',
            mt: 0.3,
            flexShrink: 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            '& svg': {
              fontSize: { xs: '20px', lg: '28px' },
            },
          }}
        >
          {icon}
        </Box>
        <Box sx={{ flex: 1 }}>
          <Typography
            variant="caption"
            sx={{
              color: '#999',
              fontWeight: 700,
              display: 'block',
              mb: 0.3,
              textTransform: 'uppercase',
              letterSpacing: '0.8px',
              fontSize: { xs: '0.65rem', lg: '0.7rem' },
            }}
          >
            {title}
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: '#1a1a1a',
              fontWeight: 700,
              lineHeight: 1.4,
              wordBreak: 'break-word',
              fontSize: { xs: '0.85rem', lg: '0.95rem' },
            }}
          >
            {content}
          </Typography>
          {subContent && (
            <Typography
              variant="caption"
              sx={{
                color: '#007AFF',
                display: 'block',
                mt: 0.3,
                fontWeight: 600,
                fontSize: { xs: '0.7rem', lg: '0.8rem' },
              }}
            >
              {subContent}
            </Typography>
          )}
        </Box>
      </Stack>
    </Box>
  );
};

/**
 * Skeleton Loading Component with Shimmer Effect
 * Matches exact layout of actual content - no layout shift
 */
const SkeletonLoadingContent: React.FC<{ data: LocationInfoPanelData }> = ({ data }) => {
  return (
    <>
      {/* Online Status Badge - NO SHIMMER, always shows current status */}
      <Box sx={{ mb: { xs: 1.5, lg: 3 } }}>
        <Chip
          icon={<FiberManualRecordIcon fontSize="small" />}
          label={data.isOnline ? 'Online' : 'Offline'}
          color={data.isOnline ? 'success' : 'error'}
          size="medium"
          variant="outlined"
          sx={{
            fontWeight: 700,
            fontSize: '0.95rem',
            padding: '6px 12px',
            border: data.isOnline ? '2px solid #4caf50' : '2px solid #f44336',
            backgroundColor: data.isOnline ? 'rgba(76, 175, 80, 0.08)' : 'rgba(244, 67, 54, 0.08)',
          }}
        />
      </Box>

      {/* Content Skeleton - Only content affected, labels NOT affected */}
      <Stack spacing={{ xs: 1.2, lg: 2.5 }}>
        {/* Section 1 - Current Location */}
        <Box
          sx={{
            padding: { xs: '10px 12px', lg: '14px 16px' },
            backgroundColor: '#f5f5f5',
            borderRadius: '12px',
            border: '1px solid rgba(0, 122, 255, 0.1)',
          }}
        >
          <Stack direction="row" spacing={1} alignItems="flex-start">
            {/* Icon - Static, not shimmer */}
            <PlaceIcon sx={{ color: '#007AFF', mt: 0.3, flexShrink: 0, fontSize: '20px' }} />
            <Box sx={{ flex: 1, width: '100%' }}>
              {/* Label - NOT affected */}
              <Typography
                variant="caption"
                sx={{
                  color: '#999',
                  fontWeight: 700,
                  display: 'block',
                  mb: 0.5,
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  fontSize: { xs: '0.65rem', lg: '0.7rem' },
                }}
              >
                CURRENT LOCATION
              </Typography>
              {/* Content - AFFECTED by skeleton */}
              <Skeleton variant="text" width="100%" height="16px" />
            </Box>
          </Stack>
        </Box>

        {/* Divider */}
        <Divider sx={{ my: { xs: 0.3, lg: 0.5 }, backgroundColor: '#e0e0e0' }} />

        {/* Section 2 - Nearby POI */}
        <Box
          sx={{
            padding: { xs: '10px 12px', lg: '14px 16px' },
            backgroundColor: '#f5f5f5',
            borderRadius: '12px',
            border: '1px solid rgba(0, 122, 255, 0.1)',
          }}
        >
          <Stack direction="row" spacing={1} alignItems="flex-start">
            {/* Icon - Static, not shimmer */}
            <StorefrontIcon sx={{ color: '#007AFF', mt: 0.3, flexShrink: 0, fontSize: '20px' }} />
            <Box sx={{ flex: 1, width: '100%' }}>
              {/* Label - NOT affected */}
              <Typography
                variant="caption"
                sx={{
                  color: '#999',
                  fontWeight: 700,
                  display: 'block',
                  mb: 0.5,
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  fontSize: { xs: '0.65rem', lg: '0.7rem' },
                }}
              >
                NEARBY POI
              </Typography>
              {/* Content - AFFECTED by skeleton */}
              <Skeleton variant="text" width="100%" height="16px" sx={{ mb: 0.3 }} />
              {/* Sub-content (distance) - AFFECTED by skeleton */}
              <Skeleton variant="text" width="35%" height="11px" />
            </Box>
          </Stack>
        </Box>

        {/* Divider */}
        <Divider sx={{ my: { xs: 0.3, lg: 0.5 }, backgroundColor: '#e0e0e0' }} />

        {/* Section 3 - Last Update */}
        <Box
          sx={{
            padding: { xs: '10px 12px', lg: '14px 16px' },
            backgroundColor: '#f5f5f5',
            borderRadius: '12px',
            border: '1px solid rgba(0, 122, 255, 0.1)',
          }}
        >
          <Stack direction="row" spacing={1} alignItems="flex-start">
            {/* Icon - Static, not shimmer */}
            <AccessTimeIcon sx={{ color: '#007AFF', mt: 0.3, flexShrink: 0, fontSize: '20px' }} />
            <Box sx={{ flex: 1, width: '100%' }}>
              {/* Label - NOT affected */}
              <Typography
                variant="caption"
                sx={{
                  color: '#999',
                  fontWeight: 700,
                  display: 'block',
                  mb: 0.5,
                  textTransform: 'uppercase',
                  letterSpacing: '0.8px',
                  fontSize: { xs: '0.65rem', lg: '0.7rem' },
                }}
              >
                LAST UPDATE
              </Typography>
              {/* Content - AFFECTED by skeleton */}
              <Skeleton variant="text" width="100%" height="16px" />
            </Box>
          </Stack>
        </Box>

        {/* Divider */}
        <Divider sx={{ my: { xs: 0.3, lg: 0.5 }, backgroundColor: '#e0e0e0' }} />

        {/* Section 4 - Coordinates */}
        <Box
          sx={{
            padding: { xs: '10px 12px', lg: '12px 16px' },
            backgroundColor: 'rgba(0, 122, 255, 0.05)',
            borderRadius: '12px',
            borderLeft: '4px solid #007AFF',
          }}
        >
          {/* Label - NOT affected */}
          <Typography
            variant="caption"
            sx={{
              color: '#999',
              fontWeight: 700,
              display: 'block',
              mb: 0.5,
              letterSpacing: '0.8px',
              fontSize: { xs: '0.65rem', lg: '0.7rem' },
            }}
          >
            📌 Coordinates
          </Typography>
          {/* Coordinates - AFFECTED by skeleton */}
          <Skeleton variant="text" width="100%" height="14px" />
        </Box>
      </Stack>
    </>
  );
};

export default LocationInfoPanel;

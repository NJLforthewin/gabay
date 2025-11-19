import React from 'react';
import { useRef } from 'react';
import { useHeaderTour } from '../../HeaderComp/HeaderTourContext';
import { Paper, Avatar, Stack, Typography, Chip, useTheme } from '@mui/material';
import VisibilityIcon from '@mui/icons-material/Visibility';
import SensorsIcon from '@mui/icons-material/Sensors';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';

interface DashboardHeaderCardProps {
  initials: string;
  blindFullName: string;
  impairmentLevel: string;
  serial: string;
  isOnline: boolean;
  lastSync: string;
  onStartTour?: () => void;
}

const DashboardHeaderCard: React.FC<DashboardHeaderCardProps> = ({
  initials,
  blindFullName,
  impairmentLevel,
  serial,
  isOnline,
  lastSync,
  onStartTour
}) => {
  const theme = useTheme();
  const headerRef = useRef<HTMLDivElement>(null);
  const { registerTourCallback } = useHeaderTour();
  React.useEffect(() => {
    // Always register callback with latest ref
    registerTourCallback(() => {
      if (onStartTour) onStartTour();
    });
    // Cleanup: unregister on unmount
    return () => registerTourCallback(() => {});
  }, [registerTourCallback, onStartTour]);

  return (
    <>
      <Paper
        ref={headerRef}
        variant="outlined"
        sx={{
          p: { xs: 2, md: 3 },
          borderRadius: 4,
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'center',
          gap: 3,
          bgcolor: 'background.paper',
          color: 'text.primary',
          boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.05)',
          border: '1px solid',
          borderColor: 'divider',
          mb: 3,
          maxHeight: '100%',
          overflow: 'clip',
        }}
      >
        <Avatar
          sx={{
            width: { xs: 80, md: 100 },
            height: { xs: 80, md: 100 },
            fontSize: { xs: '2rem', md: '2.5rem' },
            bgcolor: 'primary.main',
            color: 'primary.contrastText',
            fontWeight: 700,
            border: `2px solid ${theme.palette.background.default}`,
            boxShadow: 3,
          }}
        >
          {initials}
        </Avatar>
        <Stack spacing={1.5} sx={{ flexGrow: 1, alignItems: { xs: 'center', md: 'flex-start' } }}>
          <Stack 
            direction={{ xs: 'column', sm: 'row' }} 
            spacing={{ xs: 1, sm: 1.5 }} 
            alignItems="center" 
            flexWrap="wrap"
          >
            <Typography 
              variant="h4" 
              fontWeight={700} 
              noWrap 
              sx={{ textAlign: { xs: 'center', md: 'left' } }}
            >
              {blindFullName}
            </Typography>
            <Chip
              icon={<VisibilityIcon fontSize="small" />}
              label={impairmentLevel}
              size="small"
              sx={{ 
                bgcolor: theme.palette.mode === 'dark' ? 'grey.700' : 'grey.200',
                color: 'text.secondary', 
                fontWeight: 600,
              }}
            />
          </Stack>
          <Chip
            icon={<SensorsIcon sx={{ fontSize: '1.1rem' }} />}
            label={`Smart Stick #${serial}`}
            color="primary"
            variant="outlined"
            sx={{ 
              fontWeight: 600, 
              fontSize: '0.9rem', 
              borderRadius: '16px', 
              maxWidth: 'fit-content' 
            }}
          />
        </Stack>
        <Stack 
          alignItems={{ xs: 'center', md: 'flex-end' }} 
          spacing={1} 
          sx={{ ml: { md: 3 }, mt: { xs: 2, md: 0 }, minWidth: '120px' }}
        >
          <Chip
            icon={<FiberManualRecordIcon 
              sx={{ 
                fontSize: '0.8rem', 
                color: isOnline ? theme.palette.success.contrastText : theme.palette.error.contrastText 
              }} 
            />}
            label={isOnline ? 'Online' : 'Offline'}
            color={isOnline ? 'success' : 'error'}
            size="small"
            sx={{
              fontWeight: 700,
              borderRadius: '8px',
              width: '100px',
              color: isOnline ? theme.palette.success.contrastText : theme.palette.error.contrastText,
              '.MuiChip-icon': {
                color: 'inherit'
              }
            }}
          />
          <Typography variant="caption" sx={{ color: 'text.secondary' }}>
            Last sync: {lastSync}
          </Typography>
        </Stack>
      </Paper>
      {/* Tour popper is now controlled globally in Dashboard.tsx */}
    </>
  );
};

export default DashboardHeaderCard;
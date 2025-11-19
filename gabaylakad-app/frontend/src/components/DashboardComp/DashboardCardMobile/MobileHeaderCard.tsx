import React from 'react';
import { Paper, Avatar, Chip, Stack, useTheme } from '@mui/material';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import SensorsIcon from '@mui/icons-material/Sensors';

interface MobileHeaderCardProps {
  initials: string;
  isOnline: boolean;
  serial: string;
}

const MobileHeaderCard: React.FC<MobileHeaderCardProps> = ({ initials, isOnline, serial }) => {
  const theme = useTheme();

  return (
    <Paper
      // Use a subtle outlined variant for a cleaner look
      variant="outlined"
      sx={{
        p: 2,
        // Increase border radius for a softer, more modern feel
        borderRadius: 4,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 1.5,
        bgcolor: 'background.paper',
        color: 'text.primary',
        // Use a softer, more modern shadow
        boxShadow: '0px 8px 24px rgba(0, 0, 0, 0.05)',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Avatar
        sx={{
          width: 80,
          height: 80,
          fontSize: '2.5rem',
          // Use primary color for a stronger visual anchor
          bgcolor: 'primary.main',
          color: 'primary.contrastText',
          fontWeight: 700,
          // Add a subtle border
          border: `2px solid ${theme.palette.background.default}`,
          boxShadow: 3,
        }}
      >
        {initials}
      </Avatar>

      {/* Use Stack for consistent spacing */}
      <Stack spacing={1} alignItems="center">
        <Chip
          icon={<FiberManualRecordIcon
            sx={{
              fontSize: '0.8rem',
              // Ensure icon color contrasts well
              color: isOnline ? theme.palette.success.contrastText : theme.palette.error.contrastText
            }}
          />}
          label={isOnline ? 'Online' : 'Offline'}
          // Use solid colors for high-contrast status
          color={isOnline ? 'success' : 'error'}
          size="small"
          sx={{
            fontWeight: 700,
            borderRadius: '8px', // Slightly softer radius
            width: '100px',
            // Ensure text and icon are bright
            color: isOnline ? theme.palette.success.contrastText : theme.palette.error.contrastText,
            '.MuiChip-icon': {
              color: 'inherit'
            }
          }}
        />
        <Chip
          icon={<SensorsIcon sx={{ fontSize: '1.1rem' }} />}
          label={`Smart Stick #${serial}`}
          color="primary"
          variant="outlined"
          // Use a pill shape for the border radius
          sx={{
            fontWeight: 600,
            fontSize: '0.9rem',
            borderRadius: '16px',
            maxWidth: 'fit-content'
          }}
        />
      </Stack>
    </Paper>
  );
};

export default MobileHeaderCard;
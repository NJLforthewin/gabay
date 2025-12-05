import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  TextField,
  Alert,
} from '@mui/material';
import BadgeIcon from '@mui/icons-material/Badge'; // Better icon for Patient Info

interface Profile {
  blind_full_name?: string;
  blind_phone_number?: string;
  blind_age?: number | string;
  impairment_level?: string;
  serial_number?: string | null;
  deviceSerial?: string | null;
  [key: string]: any;  // Allow any other properties
}

const PatientInformationPanel: React.FC<{ profile: Profile }> = ({ profile }) => {
  return (
    <Box sx={{
      width: '100%',
      maxWidth: 800,
      mx: 'auto',
      p: { xs: 2, md: 3 }
    }}>
      
      <Stack spacing={1} sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" fontWeight="700" sx={{ letterSpacing: '-0.5px' }}>
          Patient Information
        </Typography>
        <Typography variant="body1" color="text.secondary">
          View the registered patient details associated with this account.
        </Typography>
      </Stack>

      <Stack spacing={4}>
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <BadgeIcon color="action" />
              <Typography variant="h6" component="h2" fontWeight="600">
                Patient Record
              </Typography>
            </Stack>

            <Alert severity="info" sx={{ borderRadius: 2 }}>
              This information is managed by your administrator. Please contact support to request changes.
            </Alert>

            <Stack spacing={3}>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <TextField
                  label="Full Name"
                  value={profile.blind_full_name || 'Not available'}
                  InputProps={{ readOnly: true, sx: { bgcolor: 'action.hover' } }}
                  variant="filled"
                  fullWidth
                />
                <TextField
                  label="Contact Number"
                  value={profile.blind_phone_number || 'Not available'}
                  InputProps={{ readOnly: true, sx: { bgcolor: 'action.hover' } }}
                  variant="filled"
                  fullWidth
                />
              </Stack>

              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={3}>
                <TextField
                  label="Age"
                  value={profile.blind_age || 'Not available'}
                  InputProps={{ readOnly: true, sx: { bgcolor: 'action.hover' } }}
                  variant="filled"
                  fullWidth
                />
                <TextField
                  label="Impairment Level"
                  value={profile.impairment_level || 'Not available'}
                  InputProps={{ readOnly: true, sx: { bgcolor: 'action.hover' } }}
                  variant="filled"
                  fullWidth
                />
              </Stack>
            </Stack>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
};

export default PatientInformationPanel;
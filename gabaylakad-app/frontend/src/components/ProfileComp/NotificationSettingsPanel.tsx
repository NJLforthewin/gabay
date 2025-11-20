import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  FormGroup,
  FormControlLabel,
  Checkbox,
  Switch,
  TextField,
  Divider,
} from '@mui/material';
import NotificationsActiveIcon from '@mui/icons-material/NotificationsActive'; // "Forum" -> Notifications
import SettingsIcon from '@mui/icons-material/Settings'; // "Checklist" -> Settings
import DoNotDisturbOnIcon from '@mui/icons-material/DoNotDisturbOn'; // "NotificationsOff" -> DND

const NotificationSettingsPanel: React.FC = () => {
  const [channels, setChannels] = React.useState({
    email: true,
    sms: false,
    push: true,
  });
  const [accountSecurity, setAccountSecurity] = React.useState({
    passwordChange: true,
    newDevice: false,
  });
  const [marketingActivity, setMarketingActivity] = React.useState({
    newFeatures: true,
    promoOffers: false,
  });
  const [mute, setMute] = React.useState(false);
  const [dndStart, setDndStart] = React.useState('22:00');
  const [dndEnd, setDndEnd] = React.useState('07:00');

  const handleChannelChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setChannels(c => ({ ...c, [event.target.name]: event.target.checked }));
  };

  const handleAccountChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setAccountSecurity(a => ({ ...a, [event.target.name]: event.target.checked }));
  };

  const handleMarketingChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setMarketingActivity(m => ({ ...m, [event.target.name]: event.target.checked }));
  };

  return (
    <Box sx={{
      width: '100%',
      maxWidth: 800,
      mx: 'auto',
      p: { xs: 2, md: 3 }
    }}>
      
      <Stack spacing={1} sx={{ mb: 4 }}>
        <Typography variant="h4" component="h1" fontWeight="700" sx={{ letterSpacing: '-0.5px' }}>
          Notification Settings
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Control how and when we communicate with you.
        </Typography>
      </Stack>

      <Stack spacing={4}>

        {/* SECTION: Channels */}
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
              <NotificationsActiveIcon color="action" />
              <Typography variant="h6" component="h2" fontWeight="600">
                Delivery Channels
              </Typography>
            </Stack>
            
            <FormGroup>
              <FormControlLabel control={<Checkbox checked={channels.email} onChange={handleChannelChange} name="email" />} label="Email Alerts" />
              <FormControlLabel control={<Checkbox checked={channels.sms} onChange={handleChannelChange} name="sms" />} label="SMS Messages" />
              <FormControlLabel control={<Checkbox checked={channels.push} onChange={handleChannelChange} name="push" />} label="Push Notifications" />
            </FormGroup>
          </Stack>
        </Paper>

        {/* SECTION: Notification Types */}
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={3}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <SettingsIcon color="action" />
              <Typography variant="h6" component="h2" fontWeight="600">
                Notification Preferences
              </Typography>
            </Stack>

            <Stack spacing={2} divider={<Divider flexItem />}>
              <Box>
                <Typography variant="subtitle2" fontWeight="700" gutterBottom color="text.primary">
                  Security & Account
                </Typography>
                <FormGroup>
                  <FormControlLabel control={<Checkbox checked={accountSecurity.passwordChange} onChange={handleAccountChange} name="passwordChange" />} label="Password Changes" />
                  <FormControlLabel control={<Checkbox checked={accountSecurity.newDevice} onChange={handleAccountChange} name="newDevice" />} label="New Device Sign-ins" />
                </FormGroup>
              </Box>

              <Box>
                <Typography variant="subtitle2" fontWeight="700" gutterBottom color="text.primary">
                  Product Updates
                </Typography>
                <FormGroup>
                  <FormControlLabel control={<Checkbox checked={marketingActivity.newFeatures} onChange={handleMarketingChange} name="newFeatures" />} label="Feature Announcements" />
                  <FormControlLabel control={<Checkbox checked={marketingActivity.promoOffers} onChange={handleMarketingChange} name="promoOffers" />} label="Marketing Offers" />
                </FormGroup>
              </Box>
            </Stack>
          </Stack>
        </Paper>

        {/* SECTION: Do Not Disturb */}
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.5} alignItems="center">
              <DoNotDisturbOnIcon color="action" />
              <Typography variant="h6" component="h2" fontWeight="600">
                Do Not Disturb
              </Typography>
            </Stack>

            <FormControlLabel
              control={<Switch checked={mute} onChange={e => setMute(e.target.checked)} />}
              label={<Typography fontWeight="500">Pause notifications during quiet hours</Typography>}
            />

            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={3} 
              sx={{ 
                opacity: mute ? 1 : 0.5, 
                transition: 'opacity 0.2s',
                pointerEvents: mute ? 'auto' : 'none',
                pt: 1
              }}
            >
              <TextField
                label="Start Time"
                type="time"
                value={dndStart}
                onChange={e => setDndStart(e.target.value)}
                InputLabelProps={{ shrink: true }}
                inputProps={{ step: 300 }}
                fullWidth
                size="small"
              />
              <TextField
                label="End Time"
                type="time"
                value={dndEnd}
                onChange={e => setDndEnd(e.target.value)}
                InputLabelProps={{ shrink: true }}
                inputProps={{ step: 300 }}
                fullWidth
                size="small"
              />
            </Stack>
          </Stack>
        </Paper>

      </Stack>
    </Box> 
  );
};

export default NotificationSettingsPanel;
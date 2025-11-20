import React from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  SelectChangeEvent,
} from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language';

const LanguagePreferencePanel: React.FC = () => {
  const [language, setLanguage] = React.useState('en');

  const handleChange = (event: SelectChangeEvent) => {
    setLanguage(event.target.value as string);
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
          Language & Region
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Manage your language and regional format preferences.
        </Typography>
      </Stack>

      <Stack spacing={4}>
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
              <LanguageIcon color="action" />
              <Typography variant="h6" component="h2" fontWeight="600">
                Interface Language
              </Typography>
            </Stack>

            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Select the primary language for the application interface.
            </Typography>

            <FormControl fullWidth sx={{ maxWidth: 320 }}>
              <InputLabel id="language-select-label">Language</InputLabel>
              <Select
                labelId="language-select-label"
                id="language-select"
                value={language}
                label="Language"
                onChange={handleChange}
                sx={{ borderRadius: 2 }}
              >
                <MenuItem value="en">English (US)</MenuItem>
                <MenuItem value="fil">Filipino (Tagalog)</MenuItem>
                <MenuItem value="ceb">Cebuano (Bisaya)</MenuItem>
              </Select>
            </FormControl>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
};

export default LanguagePreferencePanel;
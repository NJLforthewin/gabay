import React, { useContext } from 'react';
import {
  Box,
  Typography,
  Paper,
  Stack,
  Switch,
  FormControlLabel,
} from '@mui/material';
import DarkModeIcon from '@mui/icons-material/DarkMode'; // More standard icon
import { ThemeContext } from '../../context/ThemeContext';

const DarkModePanel: React.FC = () => {
  const { toggleTheme } = useContext(ThemeContext);
  // In a real app, you'd likely read the current theme state here
  const [isDarkMode, setIsDarkMode] = React.useState(false);

  const handleThemeChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setIsDarkMode(event.target.checked);
    toggleTheme();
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
          Appearance
        </Typography>
        <Typography variant="body1" color="text.secondary">
          Customize the look and feel of your interface.
        </Typography>
      </Stack>

      <Stack spacing={4}>
        <Paper variant="outlined" sx={{ p: { xs: 2, md: 3 }, borderRadius: 3 }}>
          <Stack spacing={2}>
            <Stack direction="row" spacing={1.5} alignItems="center" sx={{ mb: 1 }}>
              <DarkModeIcon color="action" />
              <Typography variant="h6" component="h2" fontWeight="600">
                Theme Preference
              </Typography>
            </Stack>

            <Typography variant="body2" color="text.secondary">
              Switch between light and dark modes to reduce eye strain or match your system settings.
            </Typography>

            <Box sx={{ pt: 1 }}>
              <FormControlLabel
                control={
                  <Switch 
                    checked={isDarkMode} 
                    onChange={handleThemeChange} 
                    color="primary"
                  />
                }
                label={
                  <Typography fontWeight="500">
                    {isDarkMode ? "Dark Mode Enabled" : "Light Mode Enabled"}
                  </Typography>
                }
              />
            </Box>
          </Stack>
        </Paper>
      </Stack>
    </Box>
  );
};

export default DarkModePanel;
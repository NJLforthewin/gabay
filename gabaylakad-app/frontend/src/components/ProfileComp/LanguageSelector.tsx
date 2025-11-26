import React from 'react';
import {
    Select,
    MenuItem,
    FormControl,
    InputLabel,
    SelectChangeEvent,
    Box
} from '@mui/material';
import LanguageIcon from '@mui/icons-material/Language';
import { useLanguage } from '../../context/LanguageContext';

const languages = [
  { code: 'en', name: 'English' },
  { code: 'fil', name: 'Filipino (Tagalog)' },
];

const LanguageSelector: React.FC = () => {
  const { language, setLanguage } = useLanguage();

  const handleChange = (event: SelectChangeEvent<string>) => {
    setLanguage(event.target.value as 'en' | 'fil');
  };

  return (
    // Use FormControl for proper label behavior and styling
    <FormControl fullWidth variant="outlined" sx={{ my: 1 }}>
       {/* Use InputLabel for accessibility and floating label effect */}
      <InputLabel id="language-select-label">
           <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
               <LanguageIcon fontSize='small' /> Language
           </Box>
      </InputLabel>
      <Select
        labelId="language-select-label"
        id="language-select"
        value={language}
        onChange={handleChange}
        // Add label prop matching InputLabel for correct layout
        label={
           <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
               <LanguageIcon fontSize='small' /> Language
           </Box>
        }
        // Customize appearance if needed
        sx={{
            '.MuiSelect-select': {
                display: 'flex',
                alignItems: 'center',
            }
        }}
        // MenuProps can style the dropdown menu itself
         MenuProps={{
           PaperProps: {
             sx: {
               maxHeight: 300, // Limit dropdown height
             },
           },
         }}
      >
        {languages.map(lang => (
          <MenuItem key={lang.code} value={lang.code}>
            {lang.name}
          </MenuItem>
        ))}
      </Select>
    </FormControl>
  );
};

export default LanguageSelector;

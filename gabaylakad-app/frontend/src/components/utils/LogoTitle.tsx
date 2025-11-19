import React from 'react';
import { Box } from '@mui/material';

const LogoTitle: React.FC = () => {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 0 }}>
      <img src="/Logo192.png" alt="Logo" style={{ height: 60, width: 'auto'}} />
      
    </Box>
  );
};

export default LogoTitle;
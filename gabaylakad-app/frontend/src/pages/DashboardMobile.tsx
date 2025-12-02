import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Stack,
  Divider,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import MobileHeaderCard from '../components/DashboardComp/DashboardCardMobile/MobileHeaderCard';
import DashboardLocationCard from '../components/DashboardComp/DashboardCard/DashboardLocationCard';
import DashboardBatteryCard from '../components/DashboardComp/DashboardCard/DashboardBatteryCard';
import DashboardActivityCard from '../components/DashboardComp/DashboardCard/DashboardActivityCard';
import DashboardEmergencyCard from '../components/DashboardComp/DashboardCard/DashboardEmergencyCard';
import DashboardNightReflectorCard from '../components/DashboardComp/DashboardCard/DashboardNightReflectorCard';
import DashboardActivityLogCard from '../components/DashboardComp/DashboardCard/DashboardActivityLogCard';

interface DashboardMobileProps {
  user: any;
  data: any;
}

const DashboardMobile: React.FC<DashboardMobileProps> = ({ user, data }) => {
  const safeUser = user || {};
  
  // Construct display name from available fields
  const displayName = safeUser?.blind_full_name 
    ? safeUser.blind_full_name 
    : (safeUser?.first_name || '') + (safeUser?.last_name ? ` ${safeUser.last_name}` : '');
  
  const [lastSerial, setLastSerial] = useState<string>(() => sessionStorage.getItem('lastSerial') || '');
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  useEffect(() => {
    // Try to get serial from user data first, then from storage
    const userSerial = safeUser?.serial_number;
    const storedDeviceSerial = sessionStorage.getItem('deviceSerial') || localStorage.getItem('deviceSerial') || '';
    const storedLastSerial = sessionStorage.getItem('lastSerial') || '';
    
    if (userSerial) {
      setLastSerial(userSerial);
      sessionStorage.setItem('lastSerial', userSerial);
    } else if (storedDeviceSerial && !lastSerial) {
      setLastSerial(storedDeviceSerial);
    } else if (storedLastSerial && !lastSerial) {
      setLastSerial(storedLastSerial);
    }
  }, [safeUser?.serial_number, lastSerial]);
  const isOnline = safeUser?.isOnline;
  const initials = (displayName || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
  <Box sx={{ 
    display: 'flex', 
    flexDirection: 'column', 
    height: '100%', 
    overflow: 'hidden', 
    p: 1.5, 
    bgcolor: isDark ? '#000000' : '#F2F2F7',
    gap: 1.5
  }}>
    <main style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <MobileHeaderCard
        initials={initials}
        isOnline={isOnline}
        serial={safeUser?.serial_number 
          || lastSerial 
          || sessionStorage.getItem('deviceSerial')
          || localStorage.getItem('deviceSerial')
          || sessionStorage.getItem('lastSerial') 
          || '--'}
      />

        <Divider sx={{ my: 1 }} />

        {/* Cards Container - 2-Column Grid */}
        <Box sx={{ 
          display: 'grid',
          gridTemplateColumns: 'repeat(2, 1fr)',
          gap: 1.5,
          flex: '1 1 auto',
          minHeight: 0,
          overflowY: 'auto',
          overflowX: 'hidden',
          pr: 0.5,
          alignContent: 'start'
        }}>
          {/* Card 1: Location */}
          <Box sx={{ minWidth: 0, height: 'auto' }}>
            <Paper elevation={2} sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', minHeight: '140px' }}>
              <DashboardLocationCard serialNumber={safeUser?.serial_number 
                || lastSerial 
                || sessionStorage.getItem('deviceSerial')
                || localStorage.getItem('deviceSerial')
                || sessionStorage.getItem('lastSerial')
                || ''} />
            </Paper>
          </Box>

          {/* Card 2: Battery */}
          <Box sx={{ minWidth: 0, height: 'auto' }}>
            <Paper elevation={2} sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', minHeight: '140px' }}>
              <DashboardBatteryCard />
            </Paper>
          </Box>

          {/* Card 3: Activity */}
          <Box sx={{ minWidth: 0, height: 'auto' }}>
            <Paper elevation={2} sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', minHeight: '140px' }}>
              <DashboardActivityCard />
            </Paper>
          </Box>

          {/* Card 4: Emergency */}
          <Box sx={{ minWidth: 0, height: 'auto' }}>
            <Paper elevation={2} sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', minHeight: '140px' }}>
              <DashboardEmergencyCard />
            </Paper>
          </Box>

          {/* Card 5: Night Reflector (Full Width) */}
          <Box sx={{ minWidth: 0, gridColumn: '1 / -1', height: 'auto' }}>
            <Paper elevation={2} sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', minHeight: '140px' }}>
              <DashboardNightReflectorCard />
            </Paper>
          </Box>

          {/* Card 6: Activity Log (Full Width) */}
          <Box sx={{ minWidth: 0, gridColumn: '1 / -1', height: 'auto' }}>
            <Paper elevation={2} sx={{ borderRadius: 3, display: 'flex', flexDirection: 'column', minHeight: '180px' }}>
              <DashboardActivityLogCard />
            </Paper>
          </Box>
        </Box>
      </main>
    </Box>
  );
};

export default DashboardMobile;
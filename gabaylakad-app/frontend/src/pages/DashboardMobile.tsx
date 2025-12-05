import React, { useEffect } from 'react';
import {
  Box,
  Divider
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
  
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  // Set document title
  useEffect(() => {
    document.title = 'Dashboard | GabayLakad';
  }, []);

  useEffect(() => {
    // CRITICAL: Serial number MUST be available from user profile
    const userSerial = safeUser?.serial_number;
    const storedDeviceSerial = sessionStorage.getItem('deviceSerial') || localStorage.getItem('deviceSerial');
    
    if (userSerial) {
      // Logic to persist serial, state variable removed to fix lint warning
      sessionStorage.setItem('lastSerial', userSerial);
      console.log('[DashboardMobile] Serial from user profile:', userSerial);
    } else if (storedDeviceSerial) {
      console.log('[DashboardMobile] Serial from storage (profile missing):', storedDeviceSerial);
    } else {
      // CRITICAL ERROR: No serial available
      console.error('[DashboardMobile] ❌ CRITICAL: No serial number available!');
    }
  }, [safeUser?.serial_number]);

  const isOnline = safeUser?.isOnline;
  const initials = (displayName || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
  
  // Format serial with GL prefix for display (e.g., "005" -> "GL005")
  const displaySerial = (safeUser?.serial_number 
    || sessionStorage.getItem('deviceSerial')
    || localStorage.getItem('deviceSerial')
    || '--');
  const formattedSerial = displaySerial && displaySerial !== '--' 
    ? `GL${displaySerial}` 
    : displaySerial;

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
        serial={formattedSerial}
        blindFullName={displayName}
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
          <Box sx={{ minWidth: 0, height: '100%' }}>
              <DashboardLocationCard serialNumber={formattedSerial} />
          </Box>

          {/* Card 2: Battery */}
          <Box sx={{ minWidth: 0, height: '100%' }}>
              <DashboardBatteryCard />
          </Box>

          {/* Card 3: Activity */}
          <Box sx={{ minWidth: 0, height: '100%' }}>
              <DashboardActivityCard />
          </Box>

          {/* Card 4: Emergency */}
          <Box sx={{ minWidth: 0, height: '100%' }}>
              <DashboardEmergencyCard />
          </Box>

          {/* Card 5: Night Reflector (Full Width) */}
          <Box sx={{ minWidth: 0, gridColumn: '1 / -1', height: 'auto' }}>
              <DashboardNightReflectorCard />
          </Box>

          {/* Card 6: Activity Log (Full Width) */}
          <Box sx={{ minWidth: 0, gridColumn: '1 / -1', height: 'auto'}}>
              <DashboardActivityLogCard />
          </Box>
        </Box>
      </main>
    </Box>
  );
};

export default DashboardMobile;
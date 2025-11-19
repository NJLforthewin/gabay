import React, { useState, useEffect } from 'react';
import {
  Box,
  Paper,
  Stack,
  Divider,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import MobileHeaderCard from '../components/DashboardComp/DashboardCardMobile/MobileHeaderCard';
import ExportButtons from '../components/DashboardComp/ExportButtons';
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
  const [lastSerial, setLastSerial] = useState<string>(() => sessionStorage.getItem('lastSerial') || '');
  const theme = useTheme();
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
  const initials = (safeUser?.blind_full_name || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();

  return (
  <Box sx={{ flex: 1, overflowY: 'auto', p: 2, bgcolor: theme.palette.background.default }}>
    <main>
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

        <Divider sx={{ my: 3 }} />

        {/* ----- FIX: Replaced Grid with Stack ----- */}
        {/* Cards Stack - 2 columns */}
        <Stack spacing={2}>
          {/* Row 1 */}
          <Stack direction="row" spacing={2} sx={{ width: '100%' }}>
            <Box sx={{ width: '50%', minWidth: 0 }}>
              <Paper elevation={2} sx={{ height: 180, minHeight: 180, maxHeight: 180, overflow: 'hidden', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
                {/* Removed deviceId prop, only use serialNumber */}
                  <DashboardLocationCard serialNumber={safeUser?.serial_number 
                    || lastSerial 
                    || sessionStorage.getItem('deviceSerial')
                    || localStorage.getItem('deviceSerial')
                    || sessionStorage.getItem('lastSerial')
                    || ''} />
              </Paper>
            </Box>
            <Box sx={{ width: '50%', minWidth: 0 }}>
              <Paper elevation={2} sx={{ height: 180, minHeight: 180, maxHeight: 180, overflow: 'hidden', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
                <DashboardBatteryCard />
              </Paper>
            </Box>
          </Stack>
          {/* Row 2 */}
          <Stack direction="row" spacing={2} sx={{ width: '100%' }}>
            <Box sx={{ width: '50%', minWidth: 0 }}>
              <Paper elevation={2} sx={{ height: 180, minHeight: 180, maxHeight: 180, overflow: 'hidden', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
                <DashboardActivityCard />
              </Paper>
            </Box>
            <Box sx={{ width: '50%', minWidth: 0 }}>
              <Paper elevation={2} sx={{ height: 180, minHeight: 180, maxHeight: 180, overflow: 'hidden', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
                <DashboardEmergencyCard />
              </Paper>
            </Box>
          </Stack>
          {/* Row 3 (Full width) */}
          <Box sx={{ width: '100%', minWidth: 0 }}>
            <Paper elevation={2} sx={{ height: 180, minHeight: 180, maxHeight: 180, overflow: 'hidden', borderRadius: 3, display: 'flex', flexDirection: 'column' }}>
              <DashboardNightReflectorCard />
            </Paper>
          </Box>
        </Stack>
        {/* ----- END FIX ----- */}

        {/* Export Buttons */}
        <Stack 
          direction="row" 
          spacing={2} 
          justifyContent="center" 
          sx={{ my: 3 }}
        >
          <ExportButtons activityLog={data?.activityLog || []} />
        </Stack>

        {/* Activity Log */}
        <Box>
          <DashboardActivityLogCard />
        </Box>
      </main>
    </Box>
  );
};

export default DashboardMobile;
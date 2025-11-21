
import React, { useState, useEffect, useContext, useRef } from 'react';
import DashboardMobile from './DashboardMobile';
import DashboardLocationCard from '../components/DashboardComp/DashboardCard/DashboardLocationCard';
import DesktopHeaderTour from '../components/TourComp/DesktopHeaderTour';
import DashboardBatteryCard from '../components/DashboardComp/DashboardCard/DashboardBatteryCard';
import DashboardActivityCard from '../components/DashboardComp/DashboardCard/DashboardActivityCard';
import DashboardEmergencyCard from '../components/DashboardComp/DashboardCard/DashboardEmergencyCard';
import DashboardNightReflectorCard from '../components/DashboardComp/DashboardCard/DashboardNightReflectorCard';
import DashboardActivityLogCard from '../components/DashboardComp/DashboardCard/DashboardActivityLogCard';
import DashboardSensorCard from '../components/DashboardComp/DashboardCard/DashboardSensorCard';
import DashboardHeaderCard from '../components/DashboardComp/DashboardCard/DashboardHeaderCard';
import { fetchDashboardData } from '../utils/fetchDashboardData';
import { usePolling } from '../hooks/usePolling';
import { UserContext } from './Profile';
import {
  Box,
  CircularProgress,
  Typography,
  Stack,
  Divider,
} from '@mui/material';
interface DashboardProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (expanded: boolean) => void;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 600);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 600);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}
const Dashboard: React.FC<DashboardProps> = ({ sidebarExpanded, setSidebarExpanded }) => {
  const headerRef = useRef<HTMLDivElement>(null);
  const locationCardRef = useRef<HTMLDivElement>(null);
    const [tourStep, setTourStep] = useState<'none' | 'header' | 'location'>('none');

  const isMobile = useIsMobile();
  useEffect(() => {
    if (!isMobile) {
      document.body.style.overflow = 'clip';
      document.documentElement.style.overflow = 'clip';
      return () => {
        document.body.style.overflow = '';
        document.documentElement.style.overflow = '';
      };
    }
  }, [isMobile]);
  const [data, setData] = useState<any>(null);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const { user: contextUser, setUser: setContextUser } = useContext(UserContext);

  const fetchData = React.useCallback(() => {
    setLoadingError(null);
    fetchDashboardData()
      .then((result: any) => {
        if (!result) {
          setLoadingError('Received empty response from API');
          throw new Error("Received empty response from API");
        }
        // Only logout if we get explicit Unauthorized - fetchWithAuth handles token refresh
        if (result?.error === 'Unauthorized') {
          console.log('[Dashboard] Explicit Unauthorized error, user logged out by server');
          sessionStorage.removeItem('accessToken');
          sessionStorage.removeItem('refreshToken');
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        } else if (result?.error) {
          // Other errors - show to user but don't logout
          setLoadingError(result.error || 'Unable to load dashboard. Please try again.');
        } else {
          setData(result);
          if (result.user) {
            setContextUser(result.user);
          }
        }
      })
      .catch((err: any) => {
        // Network/catch errors - don't logout, just show error
        console.error('[Dashboard] Fetch error:', err);
        setLoadingError('Unable to load dashboard. Please check your connection and try again.');
      });
  }, [setContextUser]);
  useEffect(() => {
    const token = sessionStorage.getItem('accessToken') || localStorage.getItem('accessToken');
    if (!token) {
      window.location.href = '/login';
      return;
    }
    fetchData();
  }, [fetchData]);

  usePolling(fetchData, 5000);

  const renderLoadingOrError = (message: string, isError: boolean = false) => (
    <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '80vh', textAlign: 'center', p: 2, bgcolor: 'background.default' }}>
      {!isError && <CircularProgress sx={{ mb: 3 }} size={60} />}
      <Typography variant="h6" color={isError ? 'error' : 'text.primary'} fontWeight={600}>
        {message}
      </Typography>
    </Box>
  );
  const [lastSerial, setLastSerial] = useState<string>('');
  const user = contextUser || data?.user || {};
  useEffect(() => {
    // Try to get serial from user data first, then from storage
    const userSerial = user?.serial_number;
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
  }, [user?.serial_number, lastSerial]);

  if (!data || data === 'INACTIVE_DEEP_LOADING') {
    return renderLoadingOrError('Loading dashboard...');
  }
  if (data === 'INACTIVE_LOGOUT' || (data?.error?.name === 'TokenExpiredError')) {
      return renderLoadingOrError('Session expired due to inactivity. Logging out...', true);
  }
   if (loadingError) {
     return renderLoadingOrError(loadingError, true);
   }
   if (data.error && typeof data.error === 'string') {
        return renderLoadingOrError(data.error, true);
   }
   if (!data.user && !contextUser) {
        return renderLoadingOrError('Loading user data...');
   }

  if (isMobile) {
    return <DashboardMobile user={user} data={data} />;
  }
  const initials = (user?.blind_full_name || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
  const isOnline = user?.device_active;

  // Get serial from multiple sources with priority
  const serialToShow = user?.serial_number 
    || lastSerial 
    || sessionStorage.getItem('deviceSerial') 
    || localStorage.getItem('deviceSerial')
    || sessionStorage.getItem('lastSerial') 
    || '--';

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', bgcolor: 'background.default', height: '100vh', overflow: 'clip' }}>
      <Box component="main" sx={{ flexGrow: 1, p: 3, pt: { xs: 2, sm: 3 }, overflow: 'clip', maxHeight: '100%' }}>
        <div ref={headerRef} id="dashboard-header-card">
          <DashboardHeaderCard
            initials={initials}
            blindFullName={user?.blind_full_name || 'Name pending'}
            impairmentLevel={user?.impairment_level || '-'}
            serial={serialToShow}
            isOnline={isOnline}
            lastSync={data?.locationUpdate || 'N/A'}
            onStartTour={() => setTourStep('header')}
          />
        </div>
        <Divider sx={{ my: 3 }} />
        <Stack direction="row" spacing={3} sx={{ mt: 3 }}>
          <Box sx={{ flex: 1 }}>
            <div ref={locationCardRef}>
              <DashboardLocationCard serialNumber={user?.serial_number 
                || lastSerial 
                || sessionStorage.getItem('deviceSerial')
                || localStorage.getItem('deviceSerial')
                || sessionStorage.getItem('lastSerial')
                || ''} />
            </div>
          </Box>
          <Box sx={{ flex: 1 }}>
            <DashboardBatteryCard />
          </Box>
          <Box sx={{ flex: 1 }}>
            <DashboardActivityCard />
          </Box>
          <Box sx={{ flex: 1 }}>
            <DashboardEmergencyCard />
          </Box>
          <Box sx={{ flex: 1 }}>
            <DashboardNightReflectorCard />
          </Box>
        </Stack>
        <Stack direction="row" spacing={3} sx={{ mt: 3 }}>
          <Box sx={{ flex: 1, height: 420 }}>
            <DashboardActivityLogCard />
          </Box>
          <Box sx={{ flex: 1, height: 420 }}>
            <DashboardSensorCard />
          </Box>
        </Stack>
        <DesktopHeaderTour
          open={tourStep === 'header'}
          anchorEl={headerRef.current}
          onClose={() => setTourStep('none')}
          onNext={() => setTourStep('location')}
        />
      </Box>
    </Box>
  );
}



export default Dashboard;

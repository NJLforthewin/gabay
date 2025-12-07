import React, { useState, useEffect, useContext, useRef, useMemo } from 'react';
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
  Stack,
  Divider,
  useTheme
} from '@mui/material';

interface DashboardProps {
  sidebarExpanded: boolean;
  setSidebarExpanded: (expanded: boolean) => void;
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    // Immediate check
    setIsMobile(window.innerWidth <= 600);
    const handleResize = () => setIsMobile(window.innerWidth <= 600);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}

function useResponsiveLayout() {
  const [layout, setLayout] = useState('desktop-full');

  useEffect(() => {
    const determineLayout = () => {
      const width = window.innerWidth;
      if (width < 700) setLayout('mobile');
      else if (width < 1400) setLayout('tablet-mobile');
      else setLayout('desktop-full');
    };
    // Run immediately, no timeout
    determineLayout();
    window.addEventListener('resize', determineLayout);
    return () => window.removeEventListener('resize', determineLayout);
  }, []);

  return layout;
}

const Dashboard: React.FC<DashboardProps> = ({ sidebarExpanded, setSidebarExpanded }) => {
  const headerRef = useRef<HTMLDivElement>(null);
  const locationCardRef = useRef<HTMLDivElement>(null);
  const [tourStep, setTourStep] = useState<'none' | 'header' | 'location'>('none');
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const isMobile = useIsMobile();
  const responsiveLayout = useResponsiveLayout();

  useEffect(() => {
    document.title = 'Dashboard | GabayLakad';
  }, []);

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
  const [, setLoadingError] = useState<string | null>(null);
  const { user: contextUser, setUser: setContextUser } = useContext(UserContext);

  const fetchData = React.useCallback(() => {
    setLoadingError(null);
    fetchDashboardData()
      .then((result: any) => {
        if (!result) {
          setLoadingError('Received empty response from API');
          throw new Error("Received empty response from API");
        }
        if (result?.error === 'Unauthorized') {
          sessionStorage.removeItem('accessToken');
          sessionStorage.removeItem('refreshToken');
          localStorage.removeItem('accessToken');
          localStorage.removeItem('refreshToken');
          window.location.href = '/login';
        } else if (result?.error) {
          setLoadingError(result.error || 'Unable to load dashboard. Please try again.');
        } else {
          setData(result);
          if (result.user) setContextUser(result.user);
        }
      })
      .catch((err: any) => {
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

  usePolling(fetchData, 60000);
  
  const user = useMemo(() => contextUser || data?.user || {}, [contextUser, data?.user]);
  
  const displayName = user?.blind_full_name 
    ? user.blind_full_name 
    : (user?.first_name || '') + (user?.last_name ? ` ${user.last_name}` : '');
  
  useEffect(() => {
    const userSerial = user?.serial_number;
    const storedDeviceSerial = sessionStorage.getItem('deviceSerial') || localStorage.getItem('deviceSerial');
    
    if (userSerial) {
      sessionStorage.setItem('lastSerial', userSerial);
    } 
  }, [user?.serial_number]);

  if (responsiveLayout === 'mobile') {
    return <DashboardMobile user={user} data={data} />;
  }
  const initials = (displayName || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
  const isOnline = user?.device_active;

  const serialToShow = user?.serial_number 
    || sessionStorage.getItem('deviceSerial') 
    || localStorage.getItem('deviceSerial')
    || '--';
  
  const displaySerial = serialToShow && serialToShow !== '--' 
    ? `GL${serialToShow}` 
    : serialToShow;

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column', 
      bgcolor: isDark ? '#000000' : '#F2F2F7',
      // FIX: Use CSS Calc instead of JS height state. Instant and stable.
      height: 'calc(100vh - 70px)', 
      overflow: 'hidden',
      transition: 'background-color 0.2s ease'
    }}>
      <Box component="main" sx={{ p: 1.5, overflow: 'hidden', display: 'flex', flexDirection: 'column', flex: 1, gap: 1.5 }}>
        <div ref={headerRef} id="dashboard-header-card">
          <DashboardHeaderCard
            initials={initials}
            blindFullName={displayName || 'Name pending'}
            impairmentLevel={user?.impairment_level || '-'}
            serial={displaySerial}
            isOnline={isOnline}
            lastSync={data?.locationUpdate || 'N/A'}
            onStartTour={() => setTourStep('header')}
          />
        </div>
        <Divider sx={{ my: 0.5 }} />
        
        {responsiveLayout === 'desktop-full' ? (
          // Desktop ≥ 1400px
          <Stack 
            direction="row" 
            spacing={1.5} 
            sx={{ 
              mt: 1.5,
              flexWrap: 'nowrap',
              gap: 1.5,
              overflow: 'visible',
              flex: '0 0 auto',
              width: '100%',
              display: 'flex',
              alignItems: 'stretch' 
            }}
          >
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div ref={locationCardRef} style={{ height: '100%' }}>
                <DashboardLocationCard serialNumber={displaySerial} />
              </div>
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardBatteryCard />
              </div>
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardActivityCard />
              </div>
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardEmergencyCard />
              </div>
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardNightReflectorCard />
              </div>
            </Box>
          </Stack>
        ) : responsiveLayout === 'tablet-mobile' ? (
          // Tablet Mode
          <Box 
            sx={{ 
              mt: 1.5,
              flex: '1 1 auto',
              width: '100%',
              display: 'flex',
              flexDirection: 'column',
              gap: 1.5,
              overflow: 'hidden',
              minHeight: 0
            }}
          >
            {/* Top Grid */}
            <Box 
              sx={{ 
                width: '100%',
                display: 'grid',
                gridTemplateColumns: 'repeat(3, 1fr)',
                gap: 1.5,
                flex: '0 0 auto',
                alignItems: 'stretch'
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <div ref={locationCardRef} style={{ height: '100%' }}>
                  <DashboardLocationCard serialNumber={displaySerial} />
                </div>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <div style={{ height: '100%' }}>
                  <DashboardBatteryCard />
                </div>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <div style={{ height: '100%' }}>
                  <DashboardActivityCard />
                </div>
              </Box>
            </Box>

            {/* Middle Grid */}
            <Box 
              sx={{ 
                width: '100%',
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 1.5,
                flex: '0 0 auto',
                alignItems: 'stretch'
              }}
            >
              <Box sx={{ minWidth: 0 }}>
                <div style={{ height: '100%' }}>
                  <DashboardEmergencyCard />
                </div>
              </Box>
              <Box sx={{ minWidth: 0 }}>
                <div style={{ height: '100%' }}>
                  <DashboardNightReflectorCard />
                </div>
              </Box>
            </Box>

            {/* Bottom Grid */}
            <Box 
              sx={{ 
                width: '100%',
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gridTemplateRows: '1fr', 
                gap: 1.5,
                flex: '1 1 auto',
                minHeight: 0,
                overflow: 'hidden'
              }}
            >
              <Box sx={{ minWidth: 0, height: '100%', overflow: 'hidden' }}>
                <DashboardActivityLogCard />
              </Box>
              <Box sx={{ minWidth: 0, height: '100%', overflow: 'hidden' }}>
                <DashboardSensorCard />
              </Box>
            </Box>
          </Box>
        ) : (
          // Mobile Mode (Fallback if responsiveLayout logic slips)
          <Box/>
        )}

        {/* Desktop-Full Bottom Section */}
        {responsiveLayout === 'desktop-full' && (
          <Stack 
            direction="row" 
            spacing={1.5} 
            sx={{ 
              mt: 1.5,
              flex: 1,
              minHeight: 0,
              gap: 1.5,
              overflow: 'hidden',
              flexWrap: 'nowrap'
            }}
          >
            <Box sx={{ flex: 1, minWidth: 0, height: '100%', overflow: 'hidden' }}>
              <DashboardActivityLogCard />
            </Box>
            <Box sx={{ flex: 1, minWidth: 0, height: '100%', overflow: 'hidden' }}>
              <DashboardSensorCard />
            </Box>
          </Stack>
        )}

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
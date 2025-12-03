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
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 600);
  useEffect(() => {
    const handleResize = () => setIsMobile(window.innerWidth <= 600);
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);
  return isMobile;
}

function useResponsiveLayout() {
  const [layout, setLayout] = useState(() => {
    if (typeof window !== 'undefined') {
      const width = window.innerWidth;
      if (width < 700) return 'mobile';
      if (width < 1400) return 'tablet-mobile';
      return 'desktop-full';
    }
    return 'desktop-full';
  });

  useEffect(() => {
    const determineLayout = () => {
      const width = window.innerWidth;
      if (width < 700) setLayout('mobile');
      else if (width < 1400) setLayout('tablet-mobile');
      else setLayout('desktop-full');
    };

    setTimeout(determineLayout, 0);
    window.addEventListener('resize', determineLayout);
    return () => window.removeEventListener('resize', determineLayout);
  }, []);

  return layout;
}

const Dashboard: React.FC<DashboardProps> = ({ sidebarExpanded, setSidebarExpanded }) => {
  const headerRef = useRef<HTMLDivElement>(null);
  const locationCardRef = useRef<HTMLDivElement>(null);
  const [tourStep, setTourStep] = useState<'none' | 'header' | 'location'>('none');
  const [dashboardHeight, setDashboardHeight] = useState<string>('100%');
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';

  const isMobile = useIsMobile();
  const responsiveLayout = useResponsiveLayout();

  useEffect(() => {
    const calculateHeight = () => {
      const screenHeight = window.innerHeight;
      const headerElement = document.querySelector('[role="banner"]') || document.getElementById('app-header');
      const actualHeaderHeight = headerElement ? headerElement.clientHeight : 60;
      const availableHeight = screenHeight - actualHeaderHeight;
      setDashboardHeight(`${availableHeight}px`);
    };

    setTimeout(calculateHeight, 100);
    window.addEventListener('resize', calculateHeight);
    return () => window.removeEventListener('resize', calculateHeight);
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

  const [lastSerial, setLastSerial] = useState<string>('');
  
  const user = useMemo(() => contextUser || data?.user || {}, [contextUser, data?.user]);
  
  const displayName = user?.blind_full_name 
    ? user.blind_full_name 
    : (user?.first_name || '') + (user?.last_name ? ` ${user.last_name}` : '');
  
  useEffect(() => {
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

  if (responsiveLayout === 'mobile') {
    return <DashboardMobile user={user} data={data} />;
  }
  const initials = (displayName || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
  const isOnline = user?.device_active;

  const serialToShow = user?.serial_number 
    || lastSerial 
    || sessionStorage.getItem('deviceSerial') 
    || localStorage.getItem('deviceSerial')
    || sessionStorage.getItem('lastSerial') 
    || '--';

  return (
    <Box sx={{ 
      display: 'flex', 
      flexDirection: 'column', 
      bgcolor: isDark ? '#000000' : '#F2F2F7',
      height: dashboardHeight, 
      overflow: 'hidden',
      transition: 'background-color 0.2s ease'
    }}>
      <Box component="main" sx={{ p: 1.5, overflow: 'hidden', display: 'flex', flexDirection: 'column', flex: 1, gap: 1.5 }}>
        <div ref={headerRef} id="dashboard-header-card">
          <DashboardHeaderCard
            initials={initials}
            blindFullName={displayName || 'Name pending'}
            impairmentLevel={user?.impairment_level || '-'}
            serial={serialToShow}
            isOnline={isOnline}
            lastSync={data?.locationUpdate || 'N/A'}
            onStartTour={() => setTourStep('header')}
          />
        </div>
        <Divider sx={{ my: 0.5 }} />
        
        {/* === LAYOUT LOGIC START === */}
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
              alignItems: 'stretch' // FORCE EQUAL HEIGHT
            }}
          >
            {/* 1. Location (Wrapped with height 100%) */}
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div ref={locationCardRef} style={{ height: '100%' }}>
                <DashboardLocationCard serialNumber={serialToShow} />
              </div>
            </Box>
            
            {/* 2. Battery (Wrapped with height 100%) */}
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardBatteryCard />
              </div>
            </Box>

            {/* 3. Activity (Wrapped with height 100%) */}
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardActivityCard />
              </div>
            </Box>

            {/* 4. Emergency (Wrapped with height 100%) */}
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardEmergencyCard />
              </div>
            </Box>

            {/* 5. Lights (Wrapped with height 100%) */}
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
              {/* Row 1 Wrappers */}
              <Box sx={{ minWidth: 0 }}>
                <div ref={locationCardRef} style={{ height: '100%' }}>
                  <DashboardLocationCard serialNumber={serialToShow} />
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
              {/* Row 2 Wrappers */}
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

            {/* Row 3 - Logs */}
            <Box 
              sx={{ 
                width: '100%',
                display: 'grid',
                gridTemplateColumns: 'repeat(2, 1fr)',
                gap: 1.5,
                flex: '1 1 auto',
                minHeight: 0,
                overflow: 'hidden'
              }}
            >
              {/* FIX: Ensure these boxes have height: 100% so ResizeObserver works */}
              <Box sx={{ minWidth: 0, height: '100%', overflow: 'hidden' }}>
                <DashboardActivityLogCard />
              </Box>
              <Box sx={{ minWidth: 0, height: '100%', overflow: 'hidden' }}>
                <DashboardSensorCard />
              </Box>
            </Box>
          </Box>
        ) : (
          // Mobile Mode
          <Box 
            sx={{ 
              mt: 1.5,
              flex: '0 0 auto',
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(2, 1fr)',
              gap: 1.5,
              overflow: 'visible'
            }}
          >
            {/* Mobile Wrappers */}
            <Box sx={{ minWidth: 0 }}>
              <div ref={locationCardRef} style={{ height: '100%' }}>
                <DashboardLocationCard serialNumber={serialToShow} />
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
            <Box sx={{ minWidth: 0 }}>
              <div style={{ height: '100%' }}>
                <DashboardEmergencyCard />
              </div>
            </Box>
            <Box sx={{ minWidth: 0, gridColumn: '1 / -1' }}>
              <div style={{ height: '100%' }}>
                <DashboardNightReflectorCard />
              </div>
            </Box>
          </Box>
        )}
        {/* === LAYOUT LOGIC END === */}

        {/* This block is only for Desktop-Full (the flex 1 auto section at bottom) */}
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
            {/* FIX: Ensure height 100% is passed down */}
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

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

// Hook to determine responsive layout based on screen size AND browser zoom
function useResponsiveLayout() {
  const [layout, setLayout] = useState(() => {
    // Initialize based on actual window size immediately
    if (typeof window !== 'undefined') {
      const width = window.innerWidth;
      const devicePixelRatio = window.devicePixelRatio || 1;
      const effectiveWidth = width / devicePixelRatio;
      console.log('[useResponsiveLayout] Zoom level:', (devicePixelRatio * 100).toFixed(0) + '%', 'Effective width:', effectiveWidth.toFixed(0) + 'px');
      
      if (width <= 600) return 'mobile'; // Mobile screens <= 600px
      if (devicePixelRatio <= 1.25 && width >= 1000) return 'desktop-full'; // ≤125% zoom AND ≥1000px: 5 cards + sensor
      return 'responsive'; // Otherwise: cards wrap, no sensor
    }
    return 'desktop-full';
  });

  useEffect(() => {
    // Determine layout based on current screen size and zoom
    const determineLayout = () => {
      const width = window.innerWidth;
      const devicePixelRatio = window.devicePixelRatio || 1;
      const effectiveWidth = width / devicePixelRatio;
      console.log('[useResponsiveLayout] Zoom level:', (devicePixelRatio * 100).toFixed(0) + '%', 'Effective width:', effectiveWidth.toFixed(0) + 'px');
      
      if (width <= 600) {
        setLayout('mobile'); // Mobile screens <= 600px
      } else if (devicePixelRatio <= 1.25 && width >= 1000) {
        setLayout('desktop-full'); // ≤125% zoom AND ≥1000px: 5 cards + sensor
      } else {
        setLayout('responsive'); // Otherwise: cards wrap, no sensor
      }
    };

    // Set on mount after a small delay to ensure DOM is ready
    setTimeout(determineLayout, 0);

    // Listen for resize events
    window.addEventListener('resize', determineLayout);
    // Listen for zoom changes (some browsers fire resize on zoom, but this ensures detection)
    document.addEventListener('fullscreenchange', determineLayout);
    return () => {
      window.removeEventListener('resize', determineLayout);
      document.removeEventListener('fullscreenchange', determineLayout);
    };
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

  // Calculate dashboard height based on screen size
  useEffect(() => {
    const calculateHeight = () => {
      const screenHeight = window.innerHeight;
      // Get actual header height by measuring the element
      const headerElement = document.querySelector('[role="banner"]') || document.getElementById('app-header');
      const actualHeaderHeight = headerElement ? headerElement.clientHeight : 60;
      const availableHeight = screenHeight - actualHeaderHeight;
      setDashboardHeight(`${availableHeight}px`);
      console.log('[Dashboard] Screen height:', screenHeight, 'Header height:', actualHeaderHeight, 'Available height:', availableHeight);
    };

    // Calculate after a small delay to ensure DOM is ready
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

  // Poll every 60 seconds instead of 5 seconds to reduce server load
  usePolling(fetchData, 60000);

  const [lastSerial, setLastSerial] = useState<string>('');
  
  // Memoize user to prevent unnecessary re-renders and fix ESLint warning
  const user = useMemo(() => contextUser || data?.user || {}, [contextUser, data?.user]);
  
  // Debug logging
  useEffect(() => {
    console.log('[Dashboard] User data:', {
      contextUser: contextUser?.first_name,
      dataUser: data?.user?.first_name,
      finalUser: user?.first_name,
      blindFullName: user?.blind_full_name,
      serialNumber: user?.serial_number
    });
  }, [user, contextUser, data]);
  
  // Construct display name from available fields
  const displayName = user?.blind_full_name 
    ? user.blind_full_name 
    : (user?.first_name || '') + (user?.last_name ? ` ${user.last_name}` : '');
  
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

  if (responsiveLayout === 'mobile') {
    return <DashboardMobile user={user} data={data} />;
  }
  const initials = (displayName || '').split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase();
  const isOnline = user?.device_active;

  // Get serial from multiple sources with priority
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
      overflow: 'auto',
      transition: 'background-color 0.2s ease' // Smooth transition when theme changes
    }}>
      <Box component="main" sx={{ p: 2, overflow: 'visible', display: 'flex', flexDirection: 'column', flex: responsiveLayout === 'responsive' ? 'auto' : 1 }}>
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
        <Divider sx={{ my: 2 }} />
        
        {/* First row of cards - Responsive layout */}
        {/* First row of cards - Responsive wrapping layout */}
        {responsiveLayout === 'desktop-full' ? (
          // Desktop ≤125% zoom: 5 cards in 1 row (no wrap)
          <Stack 
            direction="row" 
            spacing={2} 
            sx={{ 
              mt: 2,
              flexWrap: 'nowrap',
              gap: 2,
              overflow: 'visible',
              flex: '0 0 auto',
              width: '100%',
              display: 'flex'
            }}
          >
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <div ref={locationCardRef}>
                <DashboardLocationCard serialNumber={user?.serial_number 
                  || lastSerial 
                  || sessionStorage.getItem('deviceSerial')
                  || localStorage.getItem('deviceSerial')
                  || sessionStorage.getItem('lastSerial')
                  || ''} />
              </div>
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <DashboardBatteryCard />
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <DashboardActivityCard />
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <DashboardEmergencyCard />
            </Box>
            <Box sx={{ flex: '1 1 20%', minWidth: 0 }}>
              <DashboardNightReflectorCard />
            </Box>
          </Stack>
        ) : (
          // Responsive mode: cards in proper grid with consistent alignment
          <Box 
            sx={{ 
              mt: 2,
              flex: '0 0 auto',
              width: '100%',
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
              gap: 2,
              overflow: 'visible'
            }}
          >
            <Box sx={{ minWidth: 0 }}>
              <div ref={locationCardRef}>
                <DashboardLocationCard serialNumber={user?.serial_number 
                  || lastSerial 
                  || sessionStorage.getItem('deviceSerial')
                  || localStorage.getItem('deviceSerial')
                  || sessionStorage.getItem('lastSerial')
                  || ''} />
              </div>
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <DashboardBatteryCard />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <DashboardActivityCard />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <DashboardEmergencyCard />
            </Box>
            <Box sx={{ minWidth: 0, gridColumn: '1 / -1' }}>
              <DashboardNightReflectorCard />
            </Box>
          </Box>
        )}


        {/* Second row - Activity Log (always shown) and Sensor (only on desktop-full) */}
        <Stack 
          direction="row" 
          spacing={2} 
          sx={{ 
            mt: 2,
            flex: 1,
            minHeight: 0,
            gap: 2,
            overflow: 'hidden'
          }}
        >
          <Box sx={{ flex: (responsiveLayout === 'desktop-full') ? 1 : '1 1 100%', minWidth: 0 }}>
            <DashboardActivityLogCard />
          </Box>
          {responsiveLayout === 'desktop-full' && (
            <Box sx={{ flex: 1, minWidth: 0 }}>
              <DashboardSensorCard />
            </Box>
          )}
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

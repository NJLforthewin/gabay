import React from "react";
import { Paper, Typography, Divider, Stack, Box, useTheme, useMediaQuery } from "@mui/material";
import AccessTimeFilledIcon from '@mui/icons-material/AccessTimeFilled';
import TimelineIcon from '@mui/icons-material/Timeline';
import PlaceIcon from '@mui/icons-material/Place';
import StraightenIcon from '@mui/icons-material/Straighten';
import { HistoryStatsResponse } from "../../utils/historyStatsFormatters";

type HistorySidebarProps = { summary: HistoryStatsResponse | null; loading: boolean; error: string; };

const HistorySidebar: React.FC<HistorySidebarProps> = ({ summary, loading }) => {
  const theme = useTheme();
  // FIX: Match the 1000px breakpoint from HistoryPage
  const isTabletOrMobile = useMediaQuery('(max-width:1000px)');
  const isDark = theme.palette.mode === 'dark';

  const IconBox = ({ color1, color2, icon: Icon }: any) => (
    <Box sx={{ 
      width: { xs: 32, md: 40, lg: 44 },
      height: { xs: 32, md: 40, lg: 44 },
      borderRadius: '10px', 
      background: `linear-gradient(135deg, ${color1} 0%, ${color2} 100%)`, 
      color: 'white', 
      display: 'flex', alignItems: 'center', justifyContent: 'center', 
      boxShadow: `0 4px 10px ${color2}40`, flexShrink: 0 
    }}>
      <Icon sx={{ fontSize: { xs: 18, lg: 20 } }} />
    </Box>
  );

  const DataItem = ({ iconColor1, iconColor2, Icon, label, value }: any) => {
    // LAYOUT 1: Mobile/Tablet Grid Item (<1000px)
    if (isTabletOrMobile) {
      return (
        <Stack alignItems="center" spacing={1} sx={{ textAlign: 'center', width: '100%' }}>
           <IconBox color1={iconColor1} color2={iconColor2} icon={Icon} />
           <Box>
             <Typography variant="caption" color="#8E8E93" fontWeight={700} textTransform="uppercase" fontSize="0.65rem" display="block">{label}</Typography>
             {loading ? <Box sx={{ width: 40, height: 16, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', borderRadius: 1, mt: 0.5, mx: 'auto' }} /> : 
               <Typography variant="body2" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ lineHeight: 1.2, mt: 0.5, fontSize: { xs: '0.8rem', md: '0.9rem' } }}>{value || '-'}</Typography>
             }
           </Box>
        </Stack>
      );
    }
    // LAYOUT 2: Desktop Row Item (>1000px)
    return (
      <Stack direction="row" alignItems="center" spacing={1.5} sx={{ py: 1, minHeight: 0 }}>
        <IconBox color1={iconColor1} color2={iconColor2} icon={Icon} />
        <Box sx={{ flex: 1 }}>
          <Typography variant="caption" color="#8E8E93" fontWeight={600} textTransform="uppercase" letterSpacing={0.5} display="block" sx={{ lineHeight: 1.2, fontSize: '0.7rem' }}>{label}</Typography>
          {loading ? <Box sx={{ width: '60%', height: 20, mt: 0.5, borderRadius: 1, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7' }} /> : 
            <Typography variant="body1" fontWeight={700} color={isDark ? '#FFF' : '#1C1C1E'} sx={{ lineHeight: 1.2, fontSize: '1rem' }}>{value || '-'}</Typography>
          }
        </Box>
      </Stack>
    );
  };

  return (
    <Paper 
      elevation={0} 
      sx={{ 
        p: { xs: 2, lg: 2 }, 
        borderRadius: '16px', 
        background: isDark ? '#1C1C1E' : '#FFFFFF', 
        boxShadow: isDark ? 'none' : '0 2px 8px rgba(0,0,0,0.04)', 
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none', 
        height: { xs: 'auto', lg: 'auto' }, 
        display: 'flex', 
        flexDirection: 'column'
      }}
    >
      {!isTabletOrMobile && <Typography variant="h6" fontWeight={800} sx={{ mb: 1.5, letterSpacing: '-0.02em', color: isDark ? '#FFF' : '#1C1C1E', fontSize: '1rem' }}>Overview</Typography>}
      
      {isTabletOrMobile ? (
        <Box display="grid" gridTemplateColumns="repeat(4, 1fr)" gap={1} alignItems="start">
           <DataItem iconColor1="#FF9500" iconColor2="rgba(255,149,0,0.6)" Icon={AccessTimeFilledIcon} label="Peak" value={summary?.peakActivityTime?.label} />
           <DataItem iconColor1="#34C759" iconColor2="rgba(52,199,89,0.6)" Icon={StraightenIcon} label="Dist" value={summary?.avgDailyDistance?.totalDistance ? `${summary.avgDailyDistance.totalDistance} km` : '-'} />
           <DataItem iconColor1="#007AFF" iconColor2="rgba(0,122,255,0.6)" Icon={PlaceIcon} label="Spot" value={summary?.mostFrequentLocation?.name} />
           <DataItem iconColor1="#AF52DE" iconColor2="rgba(175,82,222,0.6)" Icon={TimelineIcon} label="Uptime" value={summary?.deviceUptime?.display} />
        </Box>
      ) : (
        <Stack spacing={0} divider={<Divider sx={{ my: 0.5, borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.04)' }} />}>
           <DataItem iconColor1="#FF9500" iconColor2="rgba(255,149,0,0.6)" Icon={AccessTimeFilledIcon} label="Peak Time" value={summary?.peakActivityTime?.label} />
           <DataItem iconColor1="#34C759" iconColor2="rgba(52,199,89,0.6)" Icon={StraightenIcon} label="Distance" value={summary?.avgDailyDistance?.totalDistance ? `${summary.avgDailyDistance.totalDistance} km` : '-'} />
           <DataItem iconColor1="#007AFF" iconColor2="rgba(0,122,255,0.6)" Icon={PlaceIcon} label="Top Spot" value={summary?.mostFrequentLocation?.name} />
           <DataItem iconColor1="#AF52DE" iconColor2="rgba(175,82,222,0.6)" Icon={TimelineIcon} label="Uptime" value={summary?.deviceUptime?.display} />
        </Stack>
      )}
    </Paper>
  );
};
export default HistorySidebar;
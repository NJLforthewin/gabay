import React, { useMemo } from "react";
import { Box, Typography, useTheme, useMediaQuery, IconButton, keyframes } from "@mui/material";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

const fadeIn = keyframes`from { opacity: 0; } to { opacity: 1; }`;
const pulse = keyframes`0%, 100% { height: 20%; } 50% { height: 60%; }`;

type ActivityTimelineTabProps = { data: any[]; loading: boolean; error: string; };

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <Box sx={{ backgroundColor: "rgba(255, 255, 255, 0.8)", backdropFilter: "blur(12px)", borderRadius: "12px", boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12)", border: "1px solid rgba(255, 255, 255, 0.4)", p: 1.5, textAlign: "center", minWidth: 100, animation: `${fadeIn} 0.2s ease-out` }}>
        <Typography variant="caption" sx={{ color: "#8E8E93", fontWeight: 600, textTransform: 'uppercase', fontSize: 10 }}>{label}</Typography>
        <Typography variant="h6" sx={{ color: "#000", fontWeight: 700, lineHeight: 1.2 }}>{payload[0].value}</Typography>
        <Typography variant="caption" sx={{ color: "#007AFF", fontWeight: 500 }}>Events</Typography>
      </Box>
    );
  }
  return null;
};

const LoadingSkeleton = () => (
  <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1.5, height: '100%', width: '100%', px: 2, pb: 2 }}>
    {Array.from({ length: 7 }).map((_, i) => (<Box key={i} sx={{ flex: 1, backgroundColor: "#F2F2F7", borderRadius: "8px", animation: `${pulse} 1.5s ease-in-out infinite`, animationDelay: `${i * 0.1}s` }} />))}
  </Box>
);

const ActivityTimelineTab: React.FC<ActivityTimelineTabProps> = ({ data, loading }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('lg')); 
  const isDark = theme.palette.mode === 'dark';

  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach((item) => { const label = item.activity || 'Other'; counts[label] = (counts[label] || 0) + 1; });
    return Object.entries(counts).map(([activity, count]) => ({ activity, count }));
  }, [data]);

  const totalEvents = chartData.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <Box sx={{ 
        width: '100%', 
        height: '100%', 
        // FIX: Ensure minimum height on mobile so it doesn't collapse
        minHeight: { xs: '400px', lg: 0 }, 
        backgroundColor: isDark ? "#1C1C1E" : "#ffffff", 
        borderRadius: "16px", 
        boxShadow: isDark ? 'none' : '0 2px 8px rgba(0,0,0,0.04)', 
        display: 'flex', flexDirection: 'column', overflow: 'hidden', position: 'relative', 
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)' 
    }}>
      <Box sx={{ p: 3, borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#007AFF' }}><Box sx={{ width: 24, height: 24, background: '#FFFFFF', borderRadius: '3px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: '#FF3B30', fontWeight: 'bold' }}>∆</Box></Box>
          <Box><Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.15rem', color: isDark ? '#FFF' : '#1C1C1E', lineHeight: 1.2 }}>Activity History</Typography><Typography variant="caption" sx={{ color: isDark ? 'rgba(255,255,255,0.5)' : '#8E8E93', fontWeight: 500 }}>Total Events: {totalEvents}</Typography></Box>
        </Box>
        <IconButton size="small" sx={{ color: "#C7C7CC" }}><MoreHorizIcon /></IconButton>
      </Box>

      <Box sx={{ flex: 1, width: '100%', position: 'relative', minHeight: 0 }}>
        {loading ? <Box sx={{ height: '100%', width: '100%', position: 'absolute' }}><LoadingSkeleton /></Box> 
        : chartData.length === 0 ? <Box sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Typography sx={{ color: "#8E8E93" }}>No data available</Typography></Box> 
        : (
          <Box sx={{ width: '100%', height: '100%', pt: 2, animation: `${fadeIn} 0.5s ease-in` }}>
            {/* FIX: width 99% prevents random flex/chart resize jitters */}
            <ResponsiveContainer width="99%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 10, bottom: 10 }}>
                <defs><linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#007AFF" stopOpacity={1} /><stop offset="100%" stopColor="#5AC8FA" stopOpacity={1} /></linearGradient></defs>
                <CartesianGrid strokeDasharray="3 5" vertical={false} stroke={isDark ? 'rgba(255,255,255,0.1)' : "#E5E5EA"} />
                <XAxis dataKey="activity" axisLine={false} tickLine={false} tick={{ fill: isDark ? 'rgba(255,255,255,0.6)' : '#8E8E93', fontSize: 11, fontWeight: 600 }} dy={10} interval="preserveStartEnd" />
                <YAxis hide />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: isDark ? '#2C2C2E' : '#F2F2F7', radius: 8 }} />
                <Bar dataKey="count" fill="url(#barGradient)" radius={[6, 6, 6, 6]} barSize={isMobile ? 18 : 32} />
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
      </Box>
    </Box>
  );
};
export default ActivityTimelineTab;
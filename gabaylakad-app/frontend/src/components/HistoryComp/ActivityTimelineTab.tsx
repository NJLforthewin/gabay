import React, { useMemo } from "react";
import { Box, Typography, useTheme, useMediaQuery, IconButton, keyframes } from "@mui/material";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';

// Animation keyframes
const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const pulse = keyframes`
  0%, 100% { height: 20%; }
  50% { height: 60%; }
`;

// Types
type ActivityData = {
  activity: string;
  timestamp: string;
  count?: number;
};

type ActivityTimelineTabProps = {
  data: ActivityData[];
  loading: boolean;
  error: string;
};

type CustomTooltipProps = {
  active?: boolean;
  payload?: Array<{ value: number | string; name: string }>;
  label?: string | number;
};

// Custom iOS-style Tooltip: Glassmorphic floating pill
const CustomTooltip = ({ active, payload, label }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    return (
      <Box
        sx={{
          backgroundColor: "rgba(255, 255, 255, 0.8)",
          backdropFilter: "blur(12px)",
          borderRadius: "12px",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.12)",
          border: "1px solid rgba(255, 255, 255, 0.4)",
          padding: "8px 16px",
          textAlign: "center",
          minWidth: 100,
          animation: `${fadeIn} 0.2s ease-out`,
        }}
      >
        <Typography variant="caption" sx={{ color: "#8E8E93", fontWeight: 600, textTransform: 'uppercase', fontSize: 10 }}>
          {label}
        </Typography>
        <Typography variant="h6" sx={{ color: "#000", fontWeight: 700, lineHeight: 1.2 }}>
          {payload[0].value}
        </Typography>
        <Typography variant="caption" sx={{ color: "#007AFF", fontWeight: 500 }}>
          Events
        </Typography>
      </Box>
    );
  }
  return null;
};

// Loading Skeleton with Pulse Animation
const LoadingSkeleton = () => (
  <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 1.5, height: '100%', width: '100%', px: 2, pb: 2 }}>
    {Array.from({ length: 7 }).map((_, i) => (
      <Box
        key={i}
        sx={{
          flex: 1,
          backgroundColor: "#F2F2F7",
          borderRadius: "8px",
          animation: `${pulse} 1.5s ease-in-out infinite`,
          animationDelay: `${i * 0.1}s`,
        }}
      />
    ))}
  </Box>
);

// Main Component
const ActivityTimelineTab: React.FC<ActivityTimelineTabProps> = ({ data, loading, error }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const isDark = theme.palette.mode === 'dark';

  // Aggregation Logic
  const chartData = useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach((item) => {
      const label = item.activity || 'Other';
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts).map(([activity, count]) => ({ activity, count }));
  }, [data]);

  // FIX: Used the variable here to display in UI
  const totalEvents = chartData.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <Box
      sx={{
        width: '100%',
        height: { xs: '400px', sm: '450px', md: '610px' },
        minHeight: { xs: '400px', sm: '450px', md: '610px' },
        backgroundColor: isDark ? "#1C1C1E" : "#ffffff",
        borderRadius: "20px",
        boxShadow: isDark ? 'none' : '0 4px 20px rgba(0,0,0,0.05)',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)',
      }}
    >
      {/* Header Section - Always Visible */}
      <Box sx={{ p: 3, pb: 3, borderBottom: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 1.5, flexShrink: 0 }}>
        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
          <Box sx={{ p: 1, borderRadius: '8px', bgcolor: '#007AFF' }}>
            <Box sx={{ width: 24, height: 24, background: '#FFFFFF', borderRadius: '3px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', color: '#FF3B30', fontWeight: 'bold', lineHeight: 1 }}>
              ∆
            </Box>
          </Box>
          <Box>
            <Typography variant="h6" fontWeight={700} sx={{ fontSize: '1.15rem', letterSpacing: '-0.5px', color: isDark ? '#FFF' : '#1C1C1E', lineHeight: 1.2 }}>
              Activity History
            </Typography>
            {/* Added usage of totalEvents here to fix warning and improve UI */}
            <Typography variant="caption" sx={{ color: isDark ? 'rgba(255,255,255,0.5)' : '#8E8E93', fontWeight: 500 }}>
              Total Events: {totalEvents}
            </Typography>
          </Box>
        </Box>
        <IconButton size="small" sx={{ color: "#C7C7CC" }}>
          <MoreHorizIcon />
        </IconButton>
      </Box>
      {/* Content Area */}
      <Box sx={{ flex: 1, width: '100%', position: 'relative', minHeight: 0, minWidth: 0, overflow: 'hidden' }}>
        {loading ? (
          <Box sx={{ height: '100%', width: '100%', position: 'absolute' }}>
            <LoadingSkeleton />
          </Box>
        ) : chartData.length === 0 ? (
          <Box 
            sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Typography sx={{ color: "#8E8E93" }}>No data available</Typography>
          </Box>
        ) : (
          <Box 
            sx={{ 
              width: '100%', 
              height: '100%', 
              pt: 2,
              animation: `${fadeIn} 0.5s ease-in`,
            }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 10, right: 20, left: 20, bottom: 10 }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#007AFF" stopOpacity={1} />
                    <stop offset="100%" stopColor="#5AC8FA" stopOpacity={1} />
                  </linearGradient>
                </defs>
                <CartesianGrid 
                  strokeDasharray="3 5" 
                  vertical={false} 
                  stroke={isDark ? 'rgba(255,255,255,0.1)' : "#E5E5EA"} 
                />
                <XAxis 
                  dataKey="activity" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: isDark ? 'rgba(255,255,255,0.6)' : '#8E8E93', fontSize: 11, fontWeight: 600 }}
                  dy={10}
                  interval="preserveStartEnd"
                />
                {/* Hide Y Axis for cleaner look, values are in tooltip */}
                <YAxis hide />
                <Tooltip 
                  content={<CustomTooltip />} 
                  cursor={{ fill: isDark ? '#2C2C2E' : '#F2F2F7', radius: 8 }}
                />
                <Bar 
                  dataKey="count" 
                  fill="url(#barGradient)" 
                  radius={[6, 6, 6, 6]} // Fully rounded bars (capsule style)
                  barSize={isMobile ? 20 : 32}
                >
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </Box>
        )}
      </Box>
    </Box>
  );
};

export default ActivityTimelineTab;
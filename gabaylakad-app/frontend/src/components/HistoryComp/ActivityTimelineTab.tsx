import React, { useMemo } from "react";
import { Box, Typography, useTheme, useMediaQuery, IconButton, keyframes } from "@mui/material";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Cell } from 'recharts';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz'; // Optional: for the "menu" dots often seen in iOS

// Animation keyframes
const fadeInUp = keyframes`
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
`;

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

  const totalEvents = chartData.reduce((acc, curr) => acc + curr.count, 0);

  return (
    <Box
      sx={{
        width: '100%',
        height: { xs: '400px', sm: '450px', md: '550px' },
        minHeight: { xs: '400px', sm: '450px', md: '550px' },
        backgroundColor: isDark ? "#1C1C1E" : "#ffffff",
        borderRadius: "28px",
        boxShadow: isDark ? 'none' : "0 12px 40px -12px rgba(0,0,0,0.08)",
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        position: 'relative',
        border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.03)',
        animation: `${fadeInUp} 0.5s ease-out`,
      }}
    >
      {/* Header Section */}
      <Box sx={{ p: 3, pb: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 0.5 }}>
            {/* Small Icon resembling iOS settings or activity icon */}
            <Box sx={{ width: 24, height: 24, borderRadius: '6px', background: 'linear-gradient(135deg, #007AFF 0%, #5AC8FA 100%)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 20V10" /><path d="M18 20V4" /><path d="M6 20v-4" />
              </svg>
            </Box>
            <Typography variant="subtitle2" sx={{ color: "#8E8E93", fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px', fontSize: '0.75rem' }}>
              Activity History
            </Typography>
          </Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: isDark ? "#FFF" : "#1C1C1E", letterSpacing: '-0.5px' }}>
            {loading ? "..." : totalEvents}
          </Typography>
          <Typography variant="body2" sx={{ color: "#8E8E93", mt: 0.5 }}>
            Total events recorded
          </Typography>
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
        ) : error ? (
          <Box 
            sx={{ 
              height: '100%', 
              display: 'flex', 
              alignItems: 'center', 
              justifyContent: 'center', 
              px: 3, 
              textAlign: 'center',
              animation: `${fadeIn} 0.3s ease-in`,
            }}
          >
            <Typography color="error" variant="body2" fontWeight={600}>{error}</Typography>
          </Box>
        ) : chartData.length === 0 ? (
          <Box 
            sx={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            <Typography sx={{ color: "#8E8E93" }}>No Activity Data</Typography>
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
                  {/* Optional: Add individual animation delays to bars using Recharts animation props or custom components */}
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
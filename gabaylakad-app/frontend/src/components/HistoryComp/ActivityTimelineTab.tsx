
import React from "react";
import { Paper, Typography, Box, useTheme, useMediaQuery } from "@mui/material";
import { Skeleton, Alert } from "@mui/material";
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';

type ActivityTimelineTabProps = {
  data: Array<{ activity: string; timestamp: string; count?: number }>;
  loading: boolean;
  error: string;
};


const ActivityTimelineTab: React.FC<ActivityTimelineTabProps> = ({ data, loading, error }) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Aggregate activity counts per type (example: for bar chart)
  const activityCounts = React.useMemo(() => {
    const counts: Record<string, number> = {};
    data.forEach((item) => {
      const label = item.activity || '-';
      counts[label] = (counts[label] || 0) + 1;
    });
    return Object.entries(counts).map(([activity, count]) => ({ activity, count }));
  }, [data]);

  return (
    <Paper sx={{ p: { xs: 2, sm: 2 }, display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0, overflow: 'hidden' }}>
      <Typography variant="h6" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>Device Activity Timeline</Typography>
      <Typography variant="body2" color="text.secondary" mb={2} sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
        Shows the frequency of each activity type. (Powered by Recharts)
      </Typography>
      {loading ? (
        <Box sx={{ display: 'flex', alignItems: 'flex-end', height: { xs: 200, sm: 250 }, width: '100%', gap: 1, px: { xs: 1, sm: 2 } }}>
          {Array.from({ length: 12 }).map((_, i) => (
            <Skeleton
              key={i}
              variant="rectangular"
              width={isMobile ? 16 : 24}
              height={Math.floor(Math.random() * 120) + 60}
              animation="wave"
              sx={{ borderRadius: 1, bgcolor: 'grey.300' }}
            />
          ))}
        </Box>
      ) : error ? (
        <Alert severity="error">{error}</Alert>
      ) : data.length === 0 ? (
        <Typography variant="body2" color="text.secondary">No activity data found.</Typography>
      ) : (
        <Box sx={{ flex: 1, minHeight: 0, width: '100%' }}>
          <ResponsiveContainer width="100%" height={isMobile ? 200 : 250}>
            <BarChart 
              data={activityCounts} 
              margin={{ top: 16, right: isMobile ? 8 : 16, left: isMobile ? 0 : 0, bottom: 16 }}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis 
                dataKey="activity" 
                label={{ value: 'Activity', position: 'insideBottom', offset: -5 }}
                tick={{ fontSize: isMobile ? 10 : 12 }}
                interval={isMobile ? 1 : 0}
                angle={isMobile ? -45 : 0}
              />
              <YAxis 
                allowDecimals={false} 
                label={{ value: 'Count', angle: -90, position: 'insideLeft' }}
                tick={{ fontSize: isMobile ? 10 : 12 }}
              />
              <Tooltip formatter={(value: any, name: any) => [value, 'Count']} contentStyle={{ fontSize: isMobile ? 10 : 12 }} />
              <Bar dataKey="count" fill="#1976d2" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Box>
      )}
    </Paper>
  );
};

export default ActivityTimelineTab;

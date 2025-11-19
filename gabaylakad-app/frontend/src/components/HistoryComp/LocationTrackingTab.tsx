import React from 'react';
import {
  Paper,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Alert,
  TableContainer,
  Skeleton,
  Box,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import LocationOnIcon from '@mui/icons-material/LocationOn'; // Icon for Location title

// --- MOCK DATA AND TYPES ---

type LocationEvent = {
  id: string; // Added a key for mapping
  street: string;
  place: string;
  barangay: string;
  timestamp: string;
};

type LocationTrackingTabProps = {
  data: LocationEvent[];
  loading: boolean;
  error: string | null; // Matched type from other tabs
};

// --- LOADING SKELETON COMPONENT ---

const TableSkeleton = ({ rows = 7 }) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRow key={i}>
          <TableCell>
            <Skeleton variant="text" sx={{ fontSize: '1rem' }} />
          </TableCell>
          <TableCell>
            <Skeleton variant="text" sx={{ fontSize: '1rem' }} />
          </TableCell>
          <TableCell>
            <Skeleton variant="text" sx={{ fontSize: '1rem' }} />
          </TableCell>
          <TableCell>
            <Skeleton variant="text" sx={{ fontSize: '1rem' }} />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
};

// --- MAIN COMPONENT ---

const LocationTrackingTab: React.FC<LocationTrackingTabProps> = ({
  data,
  loading,
  error,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Calculate container height based on row count (8 rows max)
  const rowHeight = isMobile ? 32 : 48; // small: 32px, medium: 48px
  const containerHeight = `${10 * rowHeight}px`;

  return (
    <Paper
      elevation={3}
      sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, backgroundColor: 'background.paper', display: 'flex', flexDirection: 'column', minHeight: 'auto', overflow: 'visible' }}
    >
      {/* 1. Title (Consistent with other tabs) */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <LocationOnIcon color="primary" sx={{ mr: 1.5 }} />
        <Typography variant="h6" component="h2" fontWeight="600" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          Location Tracking
        </Typography>
      </Box>
      {/* 3. Error State */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* 4. Table Container (Responsive) - Fixed Header + Scrollable Body */}
      {/* Note: The height is reduced to account for the map placeholder */}
      {/* Header Table - Fixed */}
      <Table size={isMobile ? "small" : "medium"} sx={{ width: '100%', mb: 0 }}>
        {/* Table Head */}
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Street</TableCell>
            {!isMobile && (
              <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Place</TableCell>
            )}
            <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Area</TableCell>
            <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Timestamp</TableCell>
          </TableRow>
        </TableHead>
      </Table>

      {/* Body Table - Scrollable */}
      <TableContainer sx={{ overflowX: 'auto', overflowY: 'auto', minHeight: 0, width: '100%', maxHeight: containerHeight, '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { backgroundColor: '#f1f1f1', borderRadius: '10px' }, '&::-webkit-scrollbar-thumb': { backgroundColor: '#888', borderRadius: '10px' }, '&::-webkit-scrollbar-thumb:hover': { backgroundColor: '#555' } }}>
        <Table size={isMobile ? "small" : "medium"} sx={{ width: '100%' }}>
          {/* Table Body (Ternary logic consistent with other tabs) */}
          <TableBody>
            {loading ? (
              // Loading State
              <TableSkeleton rows={10} />
            ) : data.length === 0 ? (
              // Empty State
              <TableRow>
                <TableCell colSpan={isMobile ? 3 : 4} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    No location data found.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              // Data State
              data.map((row) => (
                <TableRow
                  key={row.id}
                  hover
                  sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                >
                  <TableCell component="th" scope="row" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }} noWrap>
                      {row.street}
                    </Typography>
                  </TableCell>
                  {!isMobile && (
                    <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }} noWrap>
                        {row.place}
                      </Typography>
                    </TableCell>
                  )}
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }} noWrap>
                      {row.barangay}
                    </Typography>
                  </TableCell>
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.65rem', sm: '0.875rem' } }} noWrap>
                      {row.timestamp}
                    </Typography>
                  </TableCell>
                </TableRow>
              ))
            )}
            </TableBody>
          </Table>
      </TableContainer>
    </Paper>
  );
};
export default LocationTrackingTab;
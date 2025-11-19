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
  Box,
  Chip,
  Skeleton,
  useTheme,
  useMediaQuery,
} from '@mui/material';
import { NotificationsActive as NotificationsActiveIcon } from '@mui/icons-material';

// --- MOCK DATA AND TYPES ---
// (Assuming 'LoadingValue' is not available, using MUI Skeleton instead)

type EmergencyStatus = 'Resolved' | 'Active' | 'Pending' | string;

type EmergencyHistoryRow = {
  id: string; // Added a key for mapping
  type: string;
  triggeredBy: string;
  status: EmergencyStatus;
  timestamp: string;
};

type EmergencyHistoryTabProps = {
  data: EmergencyHistoryRow[];
  loading: boolean;
  error: string | null; // Allow null for no error
};

// --- HELPER FUNCTION ---

// Helper to determine chip color based on status
const getStatusChipColor = (
  status: EmergencyStatus
): 'success' | 'error' | 'warning' | 'default' => {
  switch (status.toLowerCase()) {
    case 'resolved':
      return 'success';
    case 'active':
      return 'error';
    case 'pending':
      return 'warning';
    default:
      return 'default';
  }
};

// --- LOADING SKELETON COMPONENT ---

const TableSkeleton = ({ rows = 10 }) => {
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

const EmergencyHistoryTab: React.FC<EmergencyHistoryTabProps> = ({
  data,
  loading,
  error,
}) => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  
  // Calculate container height based on row count (10 rows max)
  const rowHeight = isMobile ? 32 : 48; // small: 32px, medium: 48px
  const containerHeight = `${10 * rowHeight}px`;

  return (
    <Paper
      elevation={3}
      sx={{ p: { xs: 2, sm: 3 }, borderRadius: 2, backgroundColor: 'background.paper', display: 'flex', flexDirection: 'column', minHeight: 'auto', overflow: 'visible' }}
    >
      {/* 1. Title */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <NotificationsActiveIcon color="primary" sx={{ mr: 1.5 }} />
        <Typography variant="h6" component="h2" fontWeight="600" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          Emergency History
        </Typography>
      </Box>

      {/* 2. Error State */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* 3. Table Container - Fixed Header + Scrollable Body */}
      {/* Header Table - Fixed */}
      <Table size={isMobile ? "small" : "medium"} sx={{ width: '100%', mb: 0 }}>
        {/* Table Head */}
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Type</TableCell>
            {!isMobile && (
              <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Triggered By</TableCell>
            )}
            <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Status</TableCell>
            <TableCell sx={{ fontWeight: 'bold', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>Timestamp</TableCell>
          </TableRow>
        </TableHead>
      </Table>

      {/* Body Table - Scrollable */}
      <TableContainer sx={{ overflowX: 'auto', overflowY: 'auto', minHeight: 0, width: '100%', maxHeight: containerHeight, '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { backgroundColor: '#f1f1f1', borderRadius: '10px' }, '&::-webkit-scrollbar-thumb': { backgroundColor: '#888', borderRadius: '10px' }, '&::-webkit-scrollbar-thumb:hover': { backgroundColor: '#555' } }}>
        <Table size={isMobile ? "small" : "medium"} sx={{ width: '100%', tableLayout: 'fixed' }}>
          {/* Table Body */}
          <TableBody>
            {loading ? (
              // Loading State
              <TableSkeleton rows={15} />
            ) : data.length === 0 ? (
              // Empty State
              <TableRow>
                <TableCell colSpan={isMobile ? 3 : 4} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    No emergency history found.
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
                    <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                      {row.type}
                    </Typography>
                  </TableCell>
                  {!isMobile && (
                    <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                        {row.triggeredBy}
                      </Typography>
                    </TableCell>
                  )}
                  <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                    <Chip
                      label={row.status}
                      color={getStatusChipColor(row.status)}
                      size="small"
                      sx={{
                        fontWeight: 500,
                        fontSize: { xs: '0.6rem', sm: '0.75rem' },
                        height: { xs: '20px', sm: '22px' },
                      }}
                    />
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

export default EmergencyHistoryTab;
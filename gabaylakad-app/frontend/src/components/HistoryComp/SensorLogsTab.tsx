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

// --- ICON IMPORTS ---
import SettingsInputComponentIcon from '@mui/icons-material/SettingsInputComponent';
import TouchAppIcon from '@mui/icons-material/TouchApp';
import PhonelinkRingIcon from '@mui/icons-material/PhonelinkRing';
import SignalCellularAltIcon from '@mui/icons-material/SignalCellularAlt';
import HelpOutlineIcon from '@mui/icons-material/HelpOutline';
import DnsIcon from '@mui/icons-material/Dns'; // Icon for Sensor Logs title

// --- MOCK DATA AND TYPES ---

type SensorEvent = {
  id: string; // Added a key for mapping
  eventType: string;
  details: string;
  timestamp: string;
};

type SensorLogsTabProps = {
  data: SensorEvent[];
  loading: boolean;
  error: string | null; // Matched type from EmergencyHistoryTab
};

// --- HELPER FUNCTION ---

// This helper is specific to this component and remains,
// as it's analogous to getStatusChipColor in the other component.
const getEventDetails = (eventType: string, theme: any) => {
  switch (eventType) {
    case 'obstacle':
      return {
        Icon: SettingsInputComponentIcon,
        color: theme.palette.warning.main,
      };
    case 'button_press':
      return {
        Icon: TouchAppIcon,
        color: theme.palette.secondary.main,
      };
    case 'vibration':
      return {
        Icon: PhonelinkRingIcon,
        color: theme.palette.text.secondary,
      };
    case 'gsm_status':
      return {
        Icon: SignalCellularAltIcon,
        color: theme.palette.info.main,
      };
    default:
      return {
        Icon: HelpOutlineIcon,
        color: theme.palette.action.disabled,
      };
  }
};

// --- LOADING SKELETON COMPONENT ---

const TableSkeleton = ({ rows = 10 }) => {
  return (
    <>
      {Array.from({ length: rows }).map((_, i) => (
        <TableRow key={i}>
          <TableCell sx={{ width: '30%' }}>
            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
              <Skeleton
                animation="wave"
                variant="circular"
                width={20}
                height={20}
              />
              <Skeleton
                animation="wave"
                variant="text"
                sx={{ fontSize: '1rem', width: '70%' }}
              />
            </Box>
          </TableCell>
          <TableCell sx={{ width: '45%' }}>
            <Skeleton
              animation="wave"
              variant="text"
              sx={{ fontSize: '1rem' }}
            />
          </TableCell>
          <TableCell sx={{ width: '25%' }}>
            <Skeleton
              animation="wave"
              variant="text"
              sx={{ fontSize: '1rem' }}
            />
          </TableCell>
        </TableRow>
      ))}
    </>
  );
};

// --- MAIN COMPONENT ---

const SensorLogsTab: React.FC<SensorLogsTabProps> = ({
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
      {/* 1. Title (Consistent with EmergencyHistoryTab) */}
      <Box sx={{ display: 'flex', alignItems: 'center', mb: 2 }}>
        <DnsIcon color="primary" sx={{ mr: 1.5 }} />
        <Typography variant="h6" component="h2" fontWeight="600" sx={{ fontSize: { xs: '1rem', sm: '1.25rem' } }}>
          Sensor Logs
        </Typography>
      </Box>

      {/* 2. Error State */}
      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* 3 & 4. Table with Header (not scrollable) and Body (scrollable) */}
      {/* Header Table - Fixed */}
      <Table size={isMobile ? "small" : "medium"} sx={{ tableLayout: 'fixed', width: '100%', mb: 0 }}>
        <TableHead>
          <TableRow>
            <TableCell sx={{ fontWeight: 'bold', width: { xs: '35%', sm: '30%' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
              Event Type
            </TableCell>
            {!isMobile && (
              <TableCell sx={{ fontWeight: 'bold', width: '45%', fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                Details
              </TableCell>
            )}
            <TableCell sx={{ fontWeight: 'bold', width: { xs: '65%', sm: '25%' }, fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
              {isMobile ? 'Time & Details' : 'Timestamp'}
            </TableCell>
          </TableRow>
        </TableHead>
      </Table>

      {/* Body Table - Scrollable */}
      <TableContainer sx={{ overflowX: 'auto', overflowY: 'auto', minHeight: 0, width: '100%', maxHeight: containerHeight, '&::-webkit-scrollbar': { width: '8px' }, '&::-webkit-scrollbar-track': { backgroundColor: '#f1f1f1', borderRadius: '10px' }, '&::-webkit-scrollbar-thumb': { backgroundColor: '#888', borderRadius: '10px' }, '&::-webkit-scrollbar-thumb:hover': { backgroundColor: '#555' } }}>
        <Table size={isMobile ? "small" : "medium"} sx={{ tableLayout: 'fixed', width: '100%' }}>
          <TableBody>
            {loading ? (
              // Loading State
              <TableSkeleton rows={15} />
            ) : data.length === 0 ? (
              // Empty State
              <TableRow>
                <TableCell colSpan={isMobile ? 2 : 3} align="center" sx={{ py: 5 }}>
                  <Typography variant="body2" color="text.secondary">
                    No sensor logs found.
                  </Typography>
                </TableCell>
              </TableRow>
            ) : (
              // Data State
              data.map((row) => {
                const { Icon, color } = getEventDetails(row.eventType, theme);
                return (
                  <TableRow
                    key={row.id}
                    hover
                    sx={{ '&:last-child td, &:last-child th': { border: 0 } }}
                  >
                    <TableCell component="th" scope="row" sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      <Box
                        sx={{ display: 'flex', alignItems: 'center', gap: 1 }}
                      >
                        <Icon sx={{ color, fontSize: { xs: '1rem', sm: '1.25rem' } }} />
                        <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                          {row.eventType}
                        </Typography>
                      </Box>
                    </TableCell>
                    {!isMobile && (
                      <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                        <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                          {row.details}
                        </Typography>
                      </TableCell>
                    )}
                    <TableCell sx={{ fontSize: { xs: '0.75rem', sm: '0.875rem' } }}>
                      {isMobile ? (
                        <Box>
                          <Typography variant="caption" sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' } }} display="block">
                            {row.timestamp}
                          </Typography>
                          <Typography variant="caption" color="text.secondary" sx={{ fontSize: { xs: '0.65rem', sm: '0.75rem' } }} display="block" noWrap>
                            {row.details}
                          </Typography>
                        </Box>
                      ) : (
                        <Typography variant="body2" sx={{ fontSize: { xs: '0.7rem', sm: '0.875rem' } }}>
                          {row.timestamp}
                        </Typography>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </TableContainer>
    </Paper>
  );
};

export default SensorLogsTab;
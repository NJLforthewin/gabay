import React, { useState, useEffect } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  Box,
  LinearProgress
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

interface SessionExpiringDialogProps {
  open: boolean;
  onExtend: () => void;
  onLogout: () => void;
  timeRemaining: {
    minutes: number;
    seconds: number;
    total: number;
  };
}

const SessionExpiringDialog: React.FC<SessionExpiringDialogProps> = ({
  open,
  onExtend,
  onLogout,
  timeRemaining
}) => {
  const [displayTime, setDisplayTime] = useState('5:00');

  useEffect(() => {
    const minutes = timeRemaining.minutes;
    const seconds = String(timeRemaining.seconds).padStart(2, '0');
    setDisplayTime(`${minutes}:${seconds}`);
  }, [timeRemaining]);

  // Calculate progress (5 minutes = 300 seconds)
  const totalSeconds = 5 * 60;
  const remainingSeconds = timeRemaining.total / 1000;
  const progress = (remainingSeconds / totalSeconds) * 100;

  return (
    <Dialog open={open} onClose={onExtend} maxWidth="sm" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', gap: 1.5, pb: 1 }}>
        <WarningAmberIcon sx={{ color: '#FF9500', fontSize: 28 }} />
        <Typography variant="h6" fontWeight={700}>
          Session Expiring Soon
        </Typography>
      </DialogTitle>

      <DialogContent sx={{ pt: 2 }}>
        <Box sx={{ mb: 3 }}>
          <Typography variant="body1" color="text.secondary" sx={{ mb: 2 }}>
            Your session will expire due to inactivity.
          </Typography>
          
          <Box sx={{
            p: 2,
            bgcolor: 'background.paper',
            border: '1px solid',
            borderColor: 'warning.light',
            borderRadius: '12px',
            textAlign: 'center',
            mb: 2
          }}>
            <Typography variant="body2" color="text.secondary" sx={{ mb: 1 }}>
              Time Remaining
            </Typography>
            <Typography variant="h4" fontWeight={800} sx={{ color: '#FF9500', fontFamily: 'monospace', mb: 2 }}>
              {displayTime}
            </Typography>
            <LinearProgress
              variant="determinate"
              value={Math.max(0, Math.min(100, progress))}
              sx={{
                height: 6,
                borderRadius: '3px',
                backgroundColor: 'rgba(255, 149, 0, 0.2)',
                '& .MuiLinearProgress-bar': {
                  backgroundColor: '#FF9500'
                }
              }}
            />
          </Box>

          <Typography variant="body2" color="text.secondary">
            Click "Continue Session" to stay logged in, or you'll be automatically logged out.
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ p: 2, gap: 1 }}>
        <Button
          onClick={onLogout}
          variant="outlined"
          sx={{ textTransform: 'none', fontWeight: 600 }}
        >
          Logout Now
        </Button>
        <Button
          onClick={onExtend}
          variant="contained"
          sx={{ textTransform: 'none', fontWeight: 600 }}
          autoFocus
        >
          Continue Session
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default SessionExpiringDialog;

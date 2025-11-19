import React from 'react';
import {
  Paper,
  Box,
  Button,
  Popper,
  Fade,
  Typography
} from '@mui/material';

interface TourStepContentProps {
  stepText: string;
  onNext: () => void;
}

const TourStepContent: React.FC<TourStepContentProps> = ({ stepText, onNext }) => {
  return (
    <Paper
      elevation={6} 
      sx={{
        p: 2,
        borderRadius: 3, 
        maxWidth: 320,
        backgroundColor: 'background.paper',
        mt: '12px !important',
        border: (theme) => `1px solid ${theme.palette.divider}`,
      }}
    >
      <Box
        sx={(theme) => ({
          position: 'absolute',
          top: -7, 
          left: 'calc(50% - 8px)',
          width: 0,
          height: 0,
          borderLeft: '8px solid transparent',
          borderRight: '8px solid transparent',
          borderBottom: `8px solid ${theme.palette.background.paper}`,
          filter: `drop-shadow(0 -1px 1px ${theme.palette.divider})`,
        })}
      />
      <Typography variant="body2" color="text.primary" gutterBottom>
        {stepText}
      </Typography>
      <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 2 }}>
        <Button
          variant="contained"
          size="small"
          onClick={onNext} 
        >
          Next
        </Button>
      </Box>
    </Paper>
  );
};

interface DesktopActivityCardTourProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onNext: () => void; 
  onClose: () => void; 
}

const DesktopActivityCardTour: React.FC<DesktopActivityCardTourProps> = ({ open, anchorEl, onNext, onClose }) => {
  const stepText = "This card shows the user's last detected activity status and the total steps taken today.";

  return (
    <>
      <Popper
        open={open}
        anchorEl={anchorEl}
        placement="bottom"
        transition
        sx={{ zIndex: 1301 }} 
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={350}>
            <div>
              <TourStepContent
                stepText={stepText}
                onNext={onNext}
              />
            </div>
          </Fade>
        )}
      </Popper>

      {open && (
        <Box
          onClick={onNext} 
          sx={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0, 0, 0, 0.5)',
            zIndex: 1300, 
          }}
        />
      )}
    </>
  );
};

export default DesktopActivityCardTour;
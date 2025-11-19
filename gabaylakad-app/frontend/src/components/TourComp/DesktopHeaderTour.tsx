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
  onNext?: () => void;
  onClose: () => void;
}

const TourStepContent: React.FC<TourStepContentProps> = ({ stepText, onNext, onClose }) => {
  return (
    <Paper
      elevation={6} 
      sx={{
        p: 2,
        borderRadius: 3,
        maxWidth: 320,
        backgroundColor: 'background.paper',
        mt: '12px !important',
        border: 'none',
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
          onClick={onNext ? onNext : onClose}
        >
          Next
        </Button>
      </Box>
    </Paper>
  );
};


interface HeaderTourProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onNext?: () => void;
}

const HeaderTour: React.FC<HeaderTourProps> = ({ open, anchorEl, onClose, onNext }) => {
  const stepText = "This is your profile and device summary. Here you can see your name, impairment level, device serial, and online status.";
  const effectiveAnchorEl = anchorEl || document.body;
  console.log('DesktopHeaderTour: open', open, 'anchorEl', anchorEl);
  return (
    <>
      <Popper
        open={open}
        anchorEl={effectiveAnchorEl}
        placement="bottom"
        transition
    sx={{ zIndex: 9999}}
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={350}>
                <div style={{ border: 'none' }}>
              <TourStepContent
                stepText={stepText}
                onNext={onNext}
                onClose={onClose}
              />
            </div>
          </Fade>
        )}
      </Popper>
      {open && (
        <Box
          onClick={onClose}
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

export default HeaderTour;
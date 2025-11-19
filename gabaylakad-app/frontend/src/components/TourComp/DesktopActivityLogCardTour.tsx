import React from 'react';
import {
  Paper,
  Box,
  Button,
  Popper,
  Fade,
  Typography
} from '@mui/material';

// --- Custom MUI Tooltip Component ---
// This component renders the content *inside* the tour step.
// This is the FINAL step, so it only has an onClose prop.

interface TourStepContentProps {
  stepText: string;
  onClose: () => void; // This will be used to close the tour on the last step
}

const TourStepContent: React.FC<TourStepContentProps> = ({ stepText, onClose }) => {
  return (
    <Paper
      elevation={6} // MUI shadow
      sx={{
        p: 2,
        borderRadius: 3, // Rounded corners
        maxWidth: 320,
        backgroundColor: 'background.paper',
        // Add a margin to give shadow space
        mt: '12px !important',
        border: (theme) => `1px solid ${theme.palette.divider}`,
      }}
    >
      {/* This Box simulates the Shepherd arrow */}
      <Box
        sx={(theme) => ({
          position: 'absolute',
          top: -7, // Position arrow at the top of the Paper
          left: 'calc(50% - 8px)',
          width: 0,
          height: 0,
          borderLeft: '8px solid transparent',
          borderRight: '8px solid transparent',
          borderBottom: `8px solid ${theme.palette.background.paper}`,
          // Add a subtle border to the arrow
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
          onClick={onClose} // Use the onClose prop to end the tour
        >
          Finish
        </Button>
      </Box>
    </Paper>
  );
};


// --- Activity Log Card Tour Component ---
// This component encapsulates all the tour UI for the final step.

interface DesktopActivityLogCardTourProps {
  open: boolean;
  anchorEl: HTMLElement | null;
  onClose: () => void; // This prop will be called to close the tour
}

const DesktopActivityLogCardTour: React.FC<DesktopActivityLogCardTourProps> = ({ open, anchorEl, onClose }) => {
  // New text for the activity log card tour step
  const stepText = "This card shows a real-time log of the user's activities. You can click the expand icon to see a more detailed view.";

  return (
    <>
      {/* Use MUI's Popper to position the tooltip relative to the card. */}
      <Popper
        open={open}
        anchorEl={anchorEl}
        placement="bottom"
        transition
        // Ensure popper is above other content
        sx={{ zIndex: 1301 }} // Higher z-index, like a modal
      >
        {({ TransitionProps }) => (
          <Fade {...TransitionProps} timeout={350}>
            {/* The Popper contains our custom MUI tooltip component */}
            <div>
              <TourStepContent
                stepText={stepText}
                onClose={onClose}
              />
            </div>
          </Fade>
        )}
      </Popper>

      {/* Simple overlay to mimic Shepherd's modal overlay */}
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
            zIndex: 1300, // Just below the popper
          }}
        />
      )}
    </>
  );
};

export default DesktopActivityLogCardTour;
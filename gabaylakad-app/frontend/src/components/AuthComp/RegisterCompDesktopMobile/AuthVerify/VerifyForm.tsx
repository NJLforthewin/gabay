import React from 'react';
import {
    Container, Paper, Box, Typography, TextField, Button, 
    Stack, CircularProgress, Alert, useTheme, alpha, Collapse, Link
} from '@mui/material';
import MarkEmailReadRoundedIcon from '@mui/icons-material/MarkEmailReadRounded'; 
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';

export interface VerifyFormProps {
    email: string;
    code: string;
    message: string;
    isVerifying: boolean;
    isVerified: boolean;
    errorMsg: string;
    handleVerify: (e: React.FormEvent) => void;
    handleChangeEmail: () => void;
    setCode: (value: string) => void;
}

const VerifyForm: React.FC<VerifyFormProps> = (props) => {
    const { email, code, message, isVerifying, isVerified, errorMsg, handleVerify, handleChangeEmail, setCode } = props;
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    // iOS System Colors
    const IOS_BLUE = '#007AFF';
    const IOS_RED = '#FF3B30';
    const IOS_GREEN = '#34C759';

    const hasMessage = Boolean(message || errorMsg);
    const isError = Boolean(errorMsg);
    const activeColor = isVerified ? IOS_GREEN : isError ? IOS_RED : IOS_BLUE;

    return (
        <Box sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            py: 4,
            bgcolor: isDark ? '#000' : '#F2F2F7'
        }}>
            <Container maxWidth="sm">
                <Paper 
                    elevation={0}
                    sx={{ 
                        p: { xs: 3, sm: 5 }, 
                        borderRadius: '32px', 
                        textAlign: 'center',
                        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
                        boxShadow: isDark ? 'none' : '0 20px 40px rgba(0,0,0,0.05)',
                        border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none'
                    }}
                >
                    <Box sx={{ 
                        width: 80, height: 80, mx: 'auto', mb: 3, borderRadius: '50%',
                        bgcolor: isDark ? alpha(IOS_BLUE, 0.2) : alpha(IOS_BLUE, 0.1),
                        display: 'flex', alignItems: 'center', justifyContent: 'center'
                    }}>
                        <MarkEmailReadRoundedIcon sx={{ fontSize: 40, color: IOS_BLUE }} />
                    </Box>

                    <Typography component="h1" variant="h4" fontWeight={800} gutterBottom sx={{ letterSpacing: '-0.5px' }}>
                        Verify Account
                    </Typography>

                    {/* Email Display with Change Option */}
                    <Box sx={{ mb: 3, p: 2, bgcolor: isDark ? '#2C2C2E' : '#F9F9F9', borderRadius: '12px' }}>
                        <Stack direction="column" spacing={1.5}>
                            <Stack direction="row" spacing={1} sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
                                <Typography variant="body2" color="text.secondary">
                                    Email: <Typography component="span" fontWeight={600} sx={{ color: isDark ? '#FFFFFF' : '#1C1C1E' }}>
                                        {email}
                                    </Typography>
                                </Typography>
                                <Link 
                                    component="button" 
                                    type="button"
                                    onClick={handleChangeEmail}
                                    variant="body2" 
                                    fontWeight={600} 
                                    underline="hover" 
                                    sx={{ color: '#007AFF', cursor: 'pointer', whiteSpace: 'nowrap' }}
                                >
                                    Change email address
                                </Link>
                            </Stack>
                            {isVerified && (
                                <Typography variant="caption" color="success.main" sx={{ fontStyle: 'italic', fontSize: '0.85rem', lineHeight: 1.4, fontWeight: 500 }}>
                                    ✓ Account verified successfully! Redirecting to login...
                                </Typography>
                            )}
                        </Stack>
                    </Box>

                    {!isVerified && (
                        <Box component="form" onSubmit={handleVerify} noValidate>
                            <Stack spacing={3}>
                                <TextField
                                    fullWidth
                                    label="Verification Code"
                                    value={code}
                                    onChange={(e) => setCode(e.target.value)}
                                    disabled={isVerifying}
                                    placeholder="000000"
                                    inputProps={{
                                        maxLength: 6,
                                        style: { 
                                            textAlign: 'center', 
                                            fontSize: '1.5rem', 
                                            letterSpacing: '0.5em',
                                            fontWeight: 700,
                                            fontFamily: 'monospace'
                                        }
                                    }}
                                    InputProps={{ sx: { borderRadius: '16px' } }}
                                />

                                {/* SMOOTH ALERT AREA */}
                                <Collapse in={hasMessage}>
                                    <Alert 
                                        icon={
                                            isVerified ? <CheckCircleRoundedIcon fontSize="small" /> :
                                            isError ? <ErrorRoundedIcon fontSize="small" /> :
                                            <InfoRoundedIcon fontSize="small" />
                                        }
                                        sx={{ 
                                            borderRadius: '14px',
                                            bgcolor: isDark ? alpha(activeColor, 0.15) : alpha(activeColor, 0.08),
                                            color: isDark ? '#FFFFFF' : '#1C1C1E',
                                            border: `1px solid ${alpha(activeColor, 0.2)}`,
                                            backdropFilter: 'blur(10px)',
                                            fontWeight: 500,
                                            '& .MuiAlert-icon': { color: activeColor },
                                            boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                                        }}
                                    >
                                        {errorMsg || message}
                                    </Alert>
                                </Collapse>

                                <Button
                                    type="submit"
                                    fullWidth
                                    variant="contained"
                                    size="large"
                                    disabled={isVerifying}
                                    sx={{ 
                                        py: 1.8, 
                                        borderRadius: '16px', 
                                        textTransform: 'none', 
                                        fontSize: '1.05rem', 
                                        fontWeight: 700,
                                        bgcolor: IOS_BLUE,
                                        boxShadow: `0 4px 14px ${alpha(IOS_BLUE, 0.35)}`,
                                        '&:hover': { bgcolor: '#0062CC' }
                                    }}
                                    startIcon={isVerifying && <CircularProgress size={20} color="inherit" />}
                                >
                                    {isVerifying ? 'Verifying...' : 'Verify Code'}
                                </Button>
                            </Stack>
                        </Box>
                    )}
                </Paper>
            </Container>
        </Box>
    );
};

export default VerifyForm;
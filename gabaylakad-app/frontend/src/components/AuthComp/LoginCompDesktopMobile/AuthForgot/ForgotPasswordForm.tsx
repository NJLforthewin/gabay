import React from 'react';
import {
    Container, Paper, Box, Typography, TextField, Button, 
    Stack, Alert, Link, CircularProgress, Avatar, InputAdornment, 
    useTheme, alpha, Collapse
} from '@mui/material';

// Icons
import LockResetRoundedIcon from '@mui/icons-material/LockResetRounded';
import EmailIcon from '@mui/icons-material/Email';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';

export interface ForgotPasswordFormProps {
    email: string;
    successMsg: string;
    errorMsg: string;
    previewUrl: string;
    loading: boolean;
    handleSubmit: (e: React.FormEvent) => void;
    handleGoToLogin: () => void;
    setEmail: (val: string) => void;
}

const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({
    email, successMsg, errorMsg, previewUrl, loading,
    handleSubmit, handleGoToLogin, setEmail
}) => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';

    // iOS System Colors
    const IOS_BLUE = '#007AFF';
    const IOS_RED = '#FF3B30';
    const IOS_GREEN = '#34C759';

    const hasMessage = Boolean(successMsg || errorMsg);
    const isError = Boolean(errorMsg);
    const activeColor = isError ? IOS_RED : IOS_GREEN;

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
                    <Avatar sx={{ 
                        mx: 'auto', mb: 3, 
                        bgcolor: isDark ? alpha(IOS_BLUE, 0.2) : alpha(IOS_BLUE, 0.1), 
                        color: IOS_BLUE,
                        width: 64, height: 64 
                    }}>
                        <LockResetRoundedIcon fontSize="large" />
                    </Avatar>

                    <Typography component="h1" variant="h4" sx={{ mb: 1.5, fontWeight: 800, letterSpacing: '-0.5px' }}>
                        Forgot Password?
                    </Typography>

                    <Typography variant="body1" color="text.secondary" sx={{ mb: 4, px: 2 }}>
                        Enter your email address and we'll send you instructions to reset your password.
                    </Typography>

                    <Box component="form" onSubmit={handleSubmit} noValidate>
                        <Stack spacing={2.5}>
                            
                            <TextField
                                fullWidth
                                id="email"
                                label="Email Address"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                                InputProps={{
                                    startAdornment: (
                                        <InputAdornment position="start">
                                            <EmailIcon color="action" />
                                        </InputAdornment>
                                    ),
                                    sx: { borderRadius: '14px' }
                                }}
                            />

                            {/* iOS STYLE ALERT MESSAGE */}
                            <Collapse in={hasMessage}>
                                <Alert 
                                    severity={isError ? "error" : "success"} 
                                    icon={isError ? <ErrorRoundedIcon fontSize="small" /> : <CheckCircleRoundedIcon fontSize="small" />}
                                    sx={{ 
                                        mt: 1,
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
                                    {successMsg || errorMsg}
                                </Alert>
                            </Collapse>

                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                size="large"
                                disabled={loading}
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
                                startIcon={loading && <CircularProgress size={20} color="inherit" />}
                            >
                                {loading ? 'Sending Link...' : 'Send Reset Link'}
                            </Button>

                            {previewUrl && (
                                <Link href={previewUrl} target="_blank" rel="noopener" underline="hover" sx={{ fontSize: '0.9rem', color: IOS_BLUE }}>
                                    View Test Email (Dev)
                                </Link>
                            )}

                            <Button 
                                onClick={handleGoToLogin} 
                                startIcon={<ArrowBackIcon />} 
                                sx={{ 
                                    textTransform: 'none', 
                                    fontWeight: 600, 
                                    color: 'text.secondary',
                                    '&:hover': { color: 'text.primary', bgcolor: 'transparent' }
                                }}
                            >
                                Back to Login
                            </Button>
                        </Stack>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default ForgotPasswordForm;
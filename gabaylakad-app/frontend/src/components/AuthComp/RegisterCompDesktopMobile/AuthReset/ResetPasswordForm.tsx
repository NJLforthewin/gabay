import React from 'react';
import {
    Container, Paper, Box, Typography, TextField, Button, 
    Stack, CircularProgress, Alert, Link, Avatar, InputAdornment, IconButton,
    useTheme, alpha, Collapse
} from '@mui/material';

// Icons
import LockResetRoundedIcon from '@mui/icons-material/LockResetRounded'; // iOS style icon
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';

export interface ResetPasswordFormProps {
    password: string;
    confirmPassword: string;
    showPassword: boolean;
    showConfirmPassword: boolean;
    successMsg: string;
    errorMsg: string;
    loading: boolean;
    handleSubmit: (e: React.FormEvent) => void;
    handleGoToLogin: () => void;
    handleClickShowPassword: () => void;
    handleClickShowConfirmPassword: () => void;
    handleMouseDownPassword: (e: React.MouseEvent<HTMLButtonElement>) => void;
    setPassword: (val: string) => void;
    setConfirmPassword: (val: string) => void;
}

const ResetPasswordForm: React.FC<ResetPasswordFormProps> = (props) => {
    const {
        password, confirmPassword, showPassword, showConfirmPassword,
        successMsg, errorMsg, loading,
        handleSubmit, handleGoToLogin,
        handleClickShowPassword, handleClickShowConfirmPassword, handleMouseDownPassword,
        setPassword, setConfirmPassword
    } = props;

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
                        bgcolor: isDark ? alpha(IOS_GREEN, 0.2) : alpha(IOS_GREEN, 0.1), 
                        color: IOS_GREEN,
                        width: 64, height: 64 
                    }}>
                        <LockResetRoundedIcon fontSize="large" />
                    </Avatar>

                    <Typography component="h1" variant="h4" fontWeight={800} sx={{ mb: 3, letterSpacing: '-0.5px' }}>
                        Set New Password
                    </Typography>

                    <Box component="form" onSubmit={handleSubmit} noValidate>
                        <Stack spacing={2.5}>
                            
                            <TextField
                                fullWidth
                                label="New Password"
                                type={showPassword ? 'text' : 'password'}
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                disabled={loading}
                                InputProps={{
                                    sx: { borderRadius: '14px' },
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton onClick={handleClickShowPassword} onMouseDown={handleMouseDownPassword} edge="end">
                                                {showPassword ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    )
                                }}
                            />
                            <TextField
                                fullWidth
                                label="Confirm Password"
                                type={showConfirmPassword ? 'text' : 'password'}
                                value={confirmPassword}
                                onChange={(e) => setConfirmPassword(e.target.value)}
                                disabled={loading}
                                InputProps={{
                                    sx: { borderRadius: '14px' },
                                    endAdornment: (
                                        <InputAdornment position="end">
                                            <IconButton onClick={handleClickShowConfirmPassword} onMouseDown={handleMouseDownPassword} edge="end">
                                                {showConfirmPassword ? <VisibilityOff /> : <Visibility />}
                                            </IconButton>
                                        </InputAdornment>
                                    )
                                }}
                            />

                            {/* iOS STYLE ALERT MESSAGE */}
                            <Collapse in={hasMessage}>
                                <Alert 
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
                                disabled={loading || !!successMsg}
                                sx={{ 
                                    py: 1.8, 
                                    borderRadius: '16px', 
                                    textTransform: 'none', 
                                    fontSize: '1.05rem', 
                                    fontWeight: 700,
                                    bgcolor: IOS_GREEN,
                                    boxShadow: `0 4px 14px ${alpha(IOS_GREEN, 0.35)}`,
                                    '&:hover': { bgcolor: '#2DA94E' }
                                }}
                                startIcon={loading && <CircularProgress size={20} color="inherit" />}
                            >
                                {loading ? 'Resetting...' : 'Set Password'}
                            </Button>

                            <Link component="button" type="button" onClick={handleGoToLogin} sx={{ fontWeight: 600, color: 'text.secondary', textDecoration: 'none', '&:hover': { color: 'text.primary' } }}>
                                Back to Login
                            </Link>
                        </Stack>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default ResetPasswordForm;
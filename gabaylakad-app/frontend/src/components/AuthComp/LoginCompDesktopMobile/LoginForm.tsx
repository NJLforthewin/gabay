import React from 'react';
import {
    Container, Paper, Box, Typography, TextField, Button, 
    Checkbox, FormControlLabel, Stack, InputAdornment, IconButton, 
    Alert, Link, CircularProgress, Divider, useTheme, Collapse, alpha
} from '@mui/material';
import { useLanguage } from '../../../context/LanguageContext';
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import GoogleIcon from '@mui/icons-material/Google';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';

export interface LoginFormProps {
    email: string;
    password: string;
    showPassword: boolean;
    rememberMe: boolean;
    successMsg: string;
    errorMsg: string;
    loading: boolean;
    handleSubmit: (e: React.FormEvent) => void;
    handleGoogleSignIn: () => void;
    handleGoToRegister: () => void;
    handleGoToForgotPassword: () => void;
    handleClickShowPassword: () => void;
    handleMouseDownPassword: (e: React.MouseEvent<HTMLButtonElement>) => void;
    setEmail: (val: string) => void;
    setPassword: (val: string) => void;
    setRememberMe: (val: boolean) => void;
}

const LoginForm: React.FC<LoginFormProps> = (props) => {
    const {
        email, password, showPassword, rememberMe, successMsg, errorMsg, loading,
        handleSubmit, handleGoogleSignIn, handleGoToRegister, handleGoToForgotPassword,
        handleClickShowPassword, handleMouseDownPassword, setEmail, setPassword, setRememberMe
    } = props;

    const { t } = useLanguage();
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const IOS_RED = '#FF3B30';
    const IOS_GREEN = '#34C759';
    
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
                        bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
                        boxShadow: isDark ? 'none' : '0 20px 40px rgba(0,0,0,0.05)',
                        border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none'
                    }}
                >
                    <Box sx={{ textAlign: 'center', mb: 4 }}>
                        <Box
                            component="img"
                            src="/Logo.png"
                            alt="Logo"
                            sx={{ height: 100, width: 'auto', mb: 2, display: 'block', mx: 'auto' }}
                        />
                        <Typography variant="h4" fontWeight={800} sx={{ letterSpacing: '-0.5px' }}>
                            {t('auth.welcome', 'Welcome Back')}
                        </Typography>
                        <Typography variant="body1" color="text.secondary" sx={{ mt: 0.5 }}>
                            {t('auth.signInPrompt', 'Sign in to continue to GabayLakad')}
                        </Typography>
                    </Box>

                    {/* Form */}
                    <Box component="form" onSubmit={handleSubmit} noValidate>
                        <Stack spacing={2.5}>
                            
                            <TextField
                                fullWidth
                                label={t('auth.email')}
                                type="email"
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                                InputProps={{ sx: { borderRadius: '14px' } }}
                            />

                            <Box>
                                <TextField
                                    fullWidth
                                    label={t('auth.password')}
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
                                        ),
                                    }}
                                />
                                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mt: 1.5 }}>
                                    <FormControlLabel
                                        control={<Checkbox checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} size="small" sx={{ '&.Mui-checked': { color: '#007AFF' } }} />}
                                        label={<Typography variant="body2" fontWeight={500}>{t('auth.rememberMe', 'Remember me')}</Typography>}
                                    />
                                    <Link component="button" type="button" onClick={(e) => { e.preventDefault(); handleGoToForgotPassword(); }} variant="body2" fontWeight={600} underline="hover" sx={{ color: '#007AFF' }}>
                                        {t('auth.forgotPassword')}
                                    </Link>
                                </Box>
                            </Box>

                            {/* iOS STYLE ALERT MESSAGE */}
                            <Collapse in={Boolean(errorMsg || successMsg)}>
                                <Alert 
                                    icon={isError ? <ErrorRoundedIcon fontSize="small" /> : <CheckCircleRoundedIcon fontSize="small" />}
                                    sx={{ 
                                        mt: 1,
                                        mb: 0, 
                                        borderRadius: '14px',
                                        // Glassmorphism Logic
                                        bgcolor: isDark ? alpha(activeColor, 0.15) : alpha(activeColor, 0.08),
                                        color: isDark ? '#FFFFFF' : '#1C1C1E', 
                                        border: `1px solid ${alpha(activeColor, 0.2)}`,
                                        backdropFilter: 'blur(10px)',
                                        fontSize: '0.9rem',
                                        fontWeight: 500,
                                        alignItems: 'center',
                                        '& .MuiAlert-icon': {
                                            color: activeColor // Icon takes the intense color
                                        },
                                        boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                                    }}
                                >
                                    {errorMsg || successMsg}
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
                                    bgcolor: '#007AFF', // iOS Blue
                                    boxShadow: '0 4px 14px rgba(0,122,255,0.35)',
                                    '&:hover': { bgcolor: '#0062CC' }
                                }}
                                startIcon={loading && <CircularProgress size={20} color="inherit" />}
                            >
                                {loading ? t('errors.loading') : t('auth.signIn')}
                            </Button>

                            <Divider sx={{ color: 'text.secondary', fontSize: '0.85rem', fontWeight: 500 }}>{t('auth.or', 'OR')}</Divider>

                            <Button
                                fullWidth
                                variant="outlined"
                                onClick={handleGoogleSignIn}
                                disabled={loading}
                                startIcon={<GoogleIcon />}
                                sx={{ 
                                    py: 1.5, 
                                    borderRadius: '16px', 
                                    textTransform: 'none', 
                                    fontWeight: 600,
                                    borderColor: isDark ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.15)',
                                    color: 'text.primary',
                                    '&:hover': { borderColor: isDark ? '#FFF' : '#000', bgcolor: 'transparent' }
                                }}
                            >
                                {t('auth.continueWithGoogle', 'Continue with Google')}
                            </Button>
                        </Stack>
                    </Box>

                    <Box sx={{ mt: 4, textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary">
                            {t('auth.noAccount', "Don't have an account?")} {' '}
                            <Link component="button" onClick={handleGoToRegister} variant="body2" fontWeight={700} underline="hover" sx={{ color: '#007AFF' }}>
                                Sign Up
                            </Link>
                        </Typography>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default LoginForm;
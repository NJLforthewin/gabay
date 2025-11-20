import React from 'react';
import {
    Container,
    Paper,
    Box,
    Typography,
    TextField,
    Button,
    Checkbox,
    FormControlLabel,
    Stack,
    InputAdornment,
    IconButton,
    Alert,
    Link,
    CircularProgress,
    Divider,
} from '@mui/material';

// Import MUI Icons
import Visibility from '@mui/icons-material/Visibility';
import VisibilityOff from '@mui/icons-material/VisibilityOff';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import GoogleIcon from '@mui/icons-material/Google';

// Define the "contract" of props this component expects
export interface LoginFormProps {
    // State Values
    email: string;
    password: string;
    showPassword: boolean;
    rememberMe: boolean;
    successMsg: string;
    errorMsg: string;
    loading: boolean;

    // Event Handlers
    handleSubmit: (e: React.FormEvent) => void;
    handleGoogleSignIn: () => void;
    handleGoToRegister: () => void;
    handleGoToForgotPassword: () => void;
    handleClickShowPassword: () => void;
    handleMouseDownPassword: (e: React.MouseEvent<HTMLButtonElement>) => void;

    // State Setters
    setEmail: (val: string) => void;
    setPassword: (val: string) => void;
    setRememberMe: (val: boolean) => void;
}

const LoginForm: React.FC<LoginFormProps> = (props) => {
    // Destructure all props for easy use
    const {
        email, password, showPassword, rememberMe,
        successMsg, errorMsg, loading,
        handleSubmit, handleGoogleSignIn, handleGoToRegister, handleGoToForgotPassword,
        handleClickShowPassword, handleMouseDownPassword,
        setEmail, setPassword, setRememberMe
    } = props;

    return (
        <Box sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            py: 4,
            bgcolor: 'background.default'
        }}>
            <Container maxWidth="sm">
                <Paper 
                    elevation={3} 
                    sx={{ 
                        borderRadius: 2, 
                        p: { xs: 3, sm: 4 },
                        border: '1px solid',
                        borderColor: 'divider'
                    }}
                >
                    {/* Logo */}
                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                        <Box
                            component="img"
                            src="/Logo.png"
                            alt="GabayLakad Logo"
                            sx={{
                                height: { xs: 60, sm: 80 },
                                width: 'auto',
                                objectFit: 'contain'
                            }}
                        />
                    </Box>

                    {/* Header */}
                    <Box sx={{ textAlign: 'center', mb: 2.5 }}>
                        <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1 }}>
                            Welcome Back
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                            Please enter your details to sign in.
                        </Typography>
                    </Box>

                    {/* Form */}
                    <Box component="form" onSubmit={handleSubmit} noValidate>
                        <Stack spacing={2}>
                            {/* Alert Messages */}
                            <Box sx={{ minHeight: 50 }}>
                                {errorMsg && (
                                    <Alert severity="error" icon={<ErrorIcon fontSize="inherit" />}>
                                        {errorMsg}
                                    </Alert>
                                )}
                                {successMsg && (
                                    <Alert severity="success" icon={<CheckCircleIcon fontSize="inherit" />}>
                                        {successMsg}
                                    </Alert>
                                )}
                            </Box>

                            {/* Email Field */}
                            <TextField
                                fullWidth
                                id="email"
                                label="Email Address"
                                name="email"
                                type="email"
                                placeholder="Enter your email"
                                autoComplete="email"
                                autoFocus
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                disabled={loading}
                                required
                            />

                            {/* Password Field */}
                            <Box>
                                <TextField
                                    fullWidth
                                    name="password"
                                    label="Password"
                                    type={showPassword ? 'text' : 'password'}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    disabled={loading}
                                    required
                                    InputProps={{
                                        endAdornment: (
                                            <InputAdornment position="end">
                                                <IconButton
                                                    aria-label="toggle password visibility"
                                                    onClick={handleClickShowPassword}
                                                    onMouseDown={handleMouseDownPassword}
                                                    edge="end"
                                                    size="small"
                                                >
                                                    {showPassword ? <VisibilityOff /> : <Visibility />}
                                                </IconButton>
                                            </InputAdornment>
                                        ),
                                    }}
                                />
                                <Box sx={{ display: 'flex', justifyContent: 'flex-end', mt: 0.5 }}>
                                    <Link
                                        component="button"
                                        type="button"
                                        variant="body2"
                                        onClick={(e) => {
                                            e.preventDefault();
                                            handleGoToForgotPassword();
                                        }}
                                    >
                                        Forgot password?
                                    </Link>
                                </Box>
                            </Box>

                            {/* Remember Me */}
                            <FormControlLabel
                                control={
                                    <Checkbox
                                        color="primary"
                                        checked={rememberMe}
                                        onChange={(e) => setRememberMe(e.target.checked)}
                                        disabled={loading}
                                    />
                                }
                                label="Remember me"
                            />

                            {/* Sign In Button */}
                            <Button
                                type="submit"
                                fullWidth
                                variant="contained"
                                size="large"
                                disabled={loading}
                                sx={{ 
                                    py: 1.5, 
                                    textTransform: 'none', 
                                    fontSize: '1rem', 
                                    fontWeight: 600,
                                    mt: 2
                                }}
                                startIcon={loading ? <CircularProgress size={20} color="inherit" /> : null}
                            >
                                {loading ? 'Signing In...' : 'Sign In'}
                            </Button>

                            {/* Divider */}
                            <Divider sx={{ my: 1 }}>OR</Divider>

                            {/* Google Sign In */}
                            <Button
                                fullWidth
                                variant="outlined"
                                onClick={handleGoogleSignIn}
                                disabled={loading}
                                startIcon={<GoogleIcon />}
                                sx={{ textTransform: 'none', py: 1.2 }}
                            >
                                Continue with Google
                            </Button>
                        </Stack>
                    </Box>

                    {/* Footer */}
                    <Box sx={{ mt: 4, textAlign: 'center' }}>
                        <Typography variant="body2" color="text.secondary">
                            Don't have an account?{' '}
                            <Link
                                component="button"
                                type="button"
                                variant="body2"
                                onClick={(e) => {
                                    e.preventDefault();
                                    handleGoToRegister();
                                }}
                                sx={{ fontWeight: 600 }}
                            >
                                Sign up here
                            </Link>
                        </Typography>
                    </Box>
                </Paper>
            </Container>
        </Box>
    );
};

export default LoginForm;


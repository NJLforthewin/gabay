import React, { useState, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { UserContext } from './Profile';
import LoginForm, { LoginFormProps } from '../components/AuthComp/LoginCompDesktopMobile/LoginForm';
import { AUTH_MESSAGES } from '../constants/authMessages';
import { lightTheme } from '../theme';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { setUser } = useContext(UserContext);

  const handleClickShowPassword = () => setShowPassword((show) => !show);
  const handleMouseDownPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
  };
  const handleGoToRegister = () => navigate('/register');
  const handleGoToForgotPassword = () => navigate('/forgot-password');
  const handleGoogleSignIn = () => {
    setErrorMsg('Google sign-in is not implemented yet.');
    setSuccessMsg('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!email || !password) {
      setErrorMsg(AUTH_MESSAGES.LOGIN.VALIDATION_ERROR);
      return;
    }

    setLoading(true);
    try {
      const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
      const res = await fetch(`${backendUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      const contentType = res.headers.get('content-type');
      if (!contentType || !contentType.includes('application/json')) {
        throw new Error('Server sent an unexpected response. (Not JSON)');
      }

      const data = await res.json();

      if (res.ok && data.token && data.refreshToken) {
        // Store tokens securely - ALWAYS FETCH COMPLETE PROFILE FIRST
        try {
          const { fetchWithAuth } = await import('../utils/fetchWithAuth');
          const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
          const profileRes = await fetchWithAuth(`${backendUrl}/api/profile`);
          if (profileRes.ok) {
            const profileData = await profileRes.json();
            // Store serial_number for immediate use
            if (profileData.serial_number) {
              if (rememberMe) {
                localStorage.setItem('serialNumber', profileData.serial_number);
              } else {
                sessionStorage.setItem('serialNumber', profileData.serial_number);
              }
            }
            setUser(profileData);
          }
        } catch (profileErr) {
          console.error('[LOGIN] Profile fetch before navigation failed:', profileErr);
        }

        // Store tokens securely
        if (rememberMe) {
          localStorage.setItem('accessToken', data.token);
          localStorage.setItem('refreshToken', data.refreshToken);
          if (data.deviceSerial) localStorage.setItem('deviceSerial', data.deviceSerial);
          if (data.deviceId) localStorage.setItem('deviceId', data.deviceId);
          if (data.userId) localStorage.setItem('userId', data.userId);
        } else {
          sessionStorage.setItem('accessToken', data.token);
          sessionStorage.setItem('refreshToken', data.refreshToken);
          if (data.deviceSerial) sessionStorage.setItem('deviceSerial', data.deviceSerial);
          if (data.deviceId) sessionStorage.setItem('deviceId', data.deviceId);
          if (data.userId) sessionStorage.setItem('userId', data.userId);
        }

        // Show success message
        setSuccessMsg(AUTH_MESSAGES.LOGIN.SUCCESS);
        setErrorMsg('');

        // Fetch user profile (optional)
        try {
          const { fetchWithAuth } = await import('../utils/fetchWithAuth');
          const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
          const profileRes = await fetchWithAuth(`${backendUrl}/api/profile`);
          if (profileRes.ok) {
            const profileData = await profileRes.json();
            setUser(profileData);
          }
        } catch (profileErr) {
          console.error('[PROFILE FETCH] Exception:', profileErr);
        }

        // Redirect after short delay
        setTimeout(() => {
          navigate('/dashboard');
        }, 1200);
      } else {
        let message = data.message || AUTH_MESSAGES.LOGIN.DEFAULT_ERROR;
        if (res.status === 401) {
          message = AUTH_MESSAGES.LOGIN.INVALID_CREDENTIALS;
        } else if (res.status === 404) {
          message = 'User not found.';
        }
        setErrorMsg(message);
        setSuccessMsg('');
      }
    } catch (err: any) {
      setErrorMsg(err.message || AUTH_MESSAGES.LOGIN.NETWORK_ERROR);
      setSuccessMsg('');
    } finally {
      setLoading(false);
    }
  };

  const formProps: LoginFormProps = {
    email,
    password,
    showPassword,
    rememberMe,
    errorMsg,
    successMsg,
    loading,
    handleSubmit,
    handleGoogleSignIn,
    handleGoToRegister,
    handleGoToForgotPassword,
    handleClickShowPassword,
    handleMouseDownPassword,
    setEmail,
    setPassword,
    setRememberMe,
  };

  return (
    <ThemeProvider theme={lightTheme}>
      <LoginForm {...formProps} />
    </ThemeProvider>
  );
};

export default Login;

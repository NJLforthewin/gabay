import React, { useState, useContext, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import { UserContext } from './Profile';
import LoginForm, { LoginFormProps } from '../components/AuthComp/LoginCompDesktopMobile/LoginForm';
import { AUTH_MESSAGES } from '../constants/authMessages';
import { lightTheme } from '../theme';
import { 
  getCachedAuth, 
  verifyCachedToken, 
  clearCachedAuth, 
  migrateCachedAuthStorage,
  getCurrentStorageType 
} from '../utils/cacheLoginHelper';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(true); // Start as loading to check cache
  const navigate = useNavigate();
  const { setUser } = useContext(UserContext);

  // Set document title
  useEffect(() => {
    document.title = 'Login | GabayLakad';
  }, []);

  // Clear registration cache when entering login page
  useEffect(() => {
    sessionStorage.removeItem('registerFormCache');
  }, []);

  // Check for cached login on component mount
  useEffect(() => {
    const checkCachedLogin = async () => {
      console.log('[Login] 🔍 Checking for cached authentication...');
      console.log('[Login] localStorage accessToken:', !!localStorage.getItem('accessToken'));
      console.log('[Login] sessionStorage accessToken:', !!sessionStorage.getItem('accessToken'));
      
      try {
        const cachedAuth = getCachedAuth();
        
        if (cachedAuth) {
          console.log('[Login] ✓ Found cached auth data');
          console.log('[Login] Cached token (first 20 chars):', cachedAuth.accessToken.substring(0, 20) + '...');
          setLoading(true);
          
          // Verify if the cached token is still valid
          const isValid = await verifyCachedToken(cachedAuth.accessToken);
          
          if (isValid) {
            console.log('[Login] ✓ Cached token is valid - auto-logging in');
            setSuccessMsg('Auto-logging in with cached credentials...');
            
            try {
              const { fetchWithAuth } = await import('../utils/fetchWithAuth');
              const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
              const profileRes = await fetchWithAuth(`${backendUrl}/api/profile`);
              
              if (profileRes.ok) {
                const profileData = await profileRes.json();
                if (profileData.deviceSerial) {
                  const storageType = getCurrentStorageType();
                  if (storageType === 'localStorage') {
                    localStorage.setItem('deviceSerial', profileData.deviceSerial);
                  } else {
                    sessionStorage.setItem('deviceSerial', profileData.deviceSerial);
                  }
                }
                setUser(profileData);
              }
            } catch (profileErr) {
              console.error('[Login] Error fetching cached profile:', profileErr);
            }
            
            // Auto-redirect after short delay
            setTimeout(() => {
              navigate('/dashboard');
            }, 800);
            return;
          } else {
            console.log('[Login] ✗ Cached token is invalid or expired');
            // Clear invalid cache
            clearCachedAuth();
            setRememberMe(cachedAuth.cached); // Set Remember Me based on storage type
          }
        } else {
          console.log('[Login] ℹ No cached auth found - showing login form');
          // Check if Remember Me should be pre-checked based on localStorage presence
          const storageType = getCurrentStorageType();
          setRememberMe(storageType === 'localStorage');
        }
      } catch (error) {
        console.error('[Login] Error checking cached auth:', error);
      } finally {
        setLoading(false);
      }
    };
    
    checkCachedLogin();
  }, [navigate, setUser]);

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
        console.log('[Login] ✓ Authentication successful');
        
        // CRITICAL: Store deviceSerial from login response immediately
        if (data.deviceSerial) {
          if (rememberMe) {
            localStorage.setItem('deviceSerial', data.deviceSerial);
          } else {
            sessionStorage.setItem('deviceSerial', data.deviceSerial);
          }
          console.log('[Login] ✓ DeviceSerial stored from login response:', data.deviceSerial);
        }
        
        // Store tokens using the caching helper
        // This respects the "Remember Me" checkbox
        migrateCachedAuthStorage(
          rememberMe,
          data.token,
          data.refreshToken,
          data.userId,
          data.deviceSerial,
          data.deviceId
        );
        
        if (rememberMe) {
          console.log('[Login] ✓ Tokens cached persistently (Remember Me checked)');
        } else {
          console.log('[Login] ✓ Tokens stored in session only (Remember Me NOT checked)');
        }

        // NOW fetch complete profile with tokens available
        try {
          const { fetchWithAuth } = await import('../utils/fetchWithAuth');
          const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
          const profileRes = await fetchWithAuth(`${backendUrl}/api/profile`);
          if (profileRes.ok) {
            const profileData = await profileRes.json();
            // CRITICAL: Store deviceSerial from profile - re-validate and ensure persistence
            if (profileData.deviceSerial) {
              if (rememberMe) {
                localStorage.setItem('deviceSerial', profileData.deviceSerial);
              } else {
                sessionStorage.setItem('deviceSerial', profileData.deviceSerial);
              }
              console.log('[Login] ✓ DeviceSerial re-validated from profile:', profileData.deviceSerial);
            } else {
              // If profile doesn't have deviceSerial, warn but keep existing one
              console.warn('[Login] ⚠ Profile missing deviceSerial, keeping stored value');
            }
            setUser(profileData);
          }
        } catch (profileErr) {
          // Silent error handling
        }

        // Show success message
        setSuccessMsg(AUTH_MESSAGES.LOGIN.SUCCESS);
        setErrorMsg('');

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

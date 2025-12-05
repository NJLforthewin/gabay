import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import VerifyForm, { VerifyFormProps } from '../components/AuthComp/RegisterCompDesktopMobile/AuthVerify/VerifyForm';
import { lightTheme } from '../theme';

const Verify: React.FC = () => {
    const location = useLocation();
    const navigate = useNavigate();
    
    // State
    const [email, setEmail] = useState('');
    const [serialNumber, setSerialNumber] = useState('');
    const [code, setCode] = useState('');
    const [message, setMessage] = useState('Please enter the 6-digit code sent to your email.');
    const [errorMsg, setErrorMsg] = useState('');
    const [isVerifying, setIsVerifying] = useState(false);
    const [isVerified, setIsVerified] = useState(false);

    // Get email from URL and serial number from cache on component mount
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const emailParam = params.get('email') || '';
        setEmail(emailParam);

        if (!emailParam) {
            setErrorMsg("No email address found. Please start the registration process again.");
        }

        // Get serial number from form cache
        const cached = sessionStorage.getItem('registerFormCache');
        if (cached) {
            const data = JSON.parse(cached);
            setSerialNumber(data.serialNumber || '');
        }
    }, [location.search]);

    // Set document title
    useEffect(() => {
        document.title = 'Verify Email | GabayLakad';
    }, []);

    const handleChangeEmail = () => {
        const cachedRegisterData = sessionStorage.getItem('registerFormCache');
        if (cachedRegisterData) {
        }
        
        setCode('');
        setMessage('Please enter the 6-digit code sent to your email.');
        setErrorMsg('');
        
        navigate('/register');
        window.scrollTo(0, 0);
    };

    const handleVerify = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsVerifying(true);
        setMessage('Verifying...');
        setErrorMsg('');

        if (code.length !== 6 || !email) {
            setErrorMsg("Please enter a valid 6-digit code.");
            setIsVerifying(false);
            return;
        }

        try {
            const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
            const res = await fetch(`${backendUrl}/api/auth/verify`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, code, serial_number: serialNumber }),
            });
            
            const contentType = res.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                 throw new Error("Server sent an unexpected response. (Not JSON)");
            }

            const data = await res.json();

            if (res.ok) {
                setMessage('Verification successful! You can now log in. Redirecting...');
                setIsVerified(true);
                
                // Clear cache on successful verification
                sessionStorage.removeItem('registerFormCache');
                
                // No auto-login for security. Redirect to login page.
                setTimeout(() => {
                    navigate('/'); // Navigate to Login page
                }, 2000);

            } else {
                setErrorMsg(data.message || 'Verification failed. Please check the code and try again.');
            }
        } catch (err: any) {
            setErrorMsg(err.message || 'A network error occurred. Please try again.');
        } finally {
            setIsVerifying(false);
        }
    };

    // Bundle props for the form component
    const formProps: VerifyFormProps = {
        email,
        code,
        message,
        isVerifying,
        isVerified,
        errorMsg,
        handleVerify,
        handleChangeEmail,
        setCode,
    };

    return (
        <ThemeProvider theme={lightTheme}>
            <VerifyForm {...formProps} />
        </ThemeProvider>
    );
};

export default Verify;

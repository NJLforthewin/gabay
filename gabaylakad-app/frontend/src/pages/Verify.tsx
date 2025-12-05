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
    const [devVerificationCode, setDevVerificationCode] = useState(''); // Development only

    // Get email from URL and serial number from cache on component mount
    useEffect(() => {
        const params = new URLSearchParams(location.search);
        const emailParam = params.get('email') || '';
        setEmail(emailParam);

        if (!emailParam) {
            setErrorMsg("No email address found. Please start the registration process again.");
        }

        // Get serial number from form cache FIRST
        let foundSerial = '';
        const cached = sessionStorage.getItem('registerFormCache');
        if (cached) {
            const data = JSON.parse(cached);
            if (data.serialNumber) {
                foundSerial = data.serialNumber;
            }
        }
        
        // If not in cache, try direct storage (this is where Register stores it as GL00X format)
        if (!foundSerial) {
            foundSerial = sessionStorage.getItem('serialNumber') || localStorage.getItem('serialNumber') || '';
        }
        
        // Set it immediately
        if (foundSerial) {
            setSerialNumber(foundSerial);
            console.log('[VERIFY] Serial loaded:', foundSerial);
        } else {
            console.error('[VERIFY] ❌ CRITICAL: No serial number found!');
        }
        
        // Development Only: Load verification code from sessionStorage
        const devCode = sessionStorage.getItem('devVerificationCode');
        if (devCode) {
            setDevVerificationCode(devCode);
            console.log('[DEV] Verification Code loaded:', devCode);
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

        // CRITICAL: Serial number is REQUIRED
        if (!serialNumber) {
            setErrorMsg("Device serial number is missing. Please go back to register.");
            setIsVerifying(false);
            return;
        }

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
                
                // CRITICAL: Keep serial number in storage - never lose it
                sessionStorage.setItem('serialNumber', serialNumber);
                localStorage.setItem('serialNumber', serialNumber);
                console.log('[VERIFY] Serial confirmed and stored:', serialNumber);
                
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
            
            {/* Development Only: Debug Panel for Verification Code */}
            {devVerificationCode && (
                <div style={{
                    position: 'fixed',
                    bottom: 20,
                    right: 20,
                    backgroundColor: '#fff3cd',
                    border: '2px solid #ffc107',
                    borderRadius: '8px',
                    padding: '16px',
                    maxWidth: '300px',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
                    zIndex: 9999,
                    fontFamily: 'monospace',
                }}>
                    <div style={{ marginBottom: '8px', fontWeight: 'bold', color: '#333' }}>
                        🔧 DEV: Verification Code
                    </div>
                    <div style={{
                        backgroundColor: '#fff',
                        padding: '12px',
                        borderRadius: '4px',
                        fontSize: '18px',
                        fontWeight: 'bold',
                        color: '#007AFF',
                        textAlign: 'center',
                        letterSpacing: '2px',
                        marginBottom: '8px',
                    }}>
                        {devVerificationCode}
                    </div>
                    <div style={{ fontSize: '12px', color: '#666', marginBottom: '8px' }}>
                        Email: {email}
                    </div>
                    <button
                        onClick={() => {
                            navigator.clipboard.writeText(devVerificationCode);
                            alert('Code copied!');
                        }}
                        style={{
                            width: '100%',
                            padding: '8px',
                            backgroundColor: '#007AFF',
                            color: 'white',
                            border: 'none',
                            borderRadius: '4px',
                            cursor: 'pointer',
                            fontSize: '12px',
                            fontWeight: 'bold',
                        }}
                    >
                        Copy Code
                    </button>
                </div>
            )}
        </ThemeProvider>
    );
};

export default Verify;

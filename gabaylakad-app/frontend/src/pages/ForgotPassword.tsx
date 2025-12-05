import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import ForgotPasswordForm, { ForgotPasswordFormProps } from '../components/AuthComp/LoginCompDesktopMobile/AuthForgot/ForgotPasswordForm';
import { lightTheme } from '../theme';

const ForgotPassword: React.FC = () => {
    // --- All State and Logic Lives Here ---
    const [email, setEmail] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [errorMsg, setErrorMsg] = useState('');
    const [previewUrl, setPreviewUrl] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();

    // Set document title
    useEffect(() => {
        document.title = 'Forgot Password | GabayLakad';
    }, []);

    // --- Event Handlers ---
    const handleGoToLogin = () => navigate('/'); // Navigate to your login route

    // --- Submit Handler (with the API call) ---
    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setSuccessMsg('');
        setErrorMsg('');
        setPreviewUrl('');
        setLoading(true);

        if (!email) {
            setErrorMsg('Please enter your email address.');
            setLoading(false);
            return;
        }

        try {
            const backendUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';
            const res = await fetch(`${backendUrl}/api/auth/forgot-password`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email })
            });

            const contentType = res.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                 throw new Error("Server sent an unexpected response. (Not JSON)");
            }

            const data = await res.json();

            if (res.ok) {
                setSuccessMsg(data.message || 'If your email exists, you will receive a reset link.');
                if (data.previewUrl) {
                    setPreviewUrl(data.previewUrl);
                }
            } else {
                setErrorMsg(data.message || 'Failed to send reset link.');
            }

        } catch (err: any) {
            setErrorMsg(err.message || 'Network error. Please try again later.');
        } finally {
            setLoading(false);
        }
    };

    // Bundle all state and handlers into a props object
    const formProps: ForgotPasswordFormProps = {
        email,
        successMsg,
        errorMsg,
        previewUrl,
        loading,
        handleSubmit,
        handleGoToLogin,
        setEmail
    };

    // Render the "dumb" form component and pass it all the props
    return (
        <ThemeProvider theme={lightTheme}>
            <ForgotPasswordForm {...formProps} />
        </ThemeProvider>
    );
};

export default ForgotPassword;

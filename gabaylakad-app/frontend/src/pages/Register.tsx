import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ThemeProvider } from '@mui/material/styles';
import RegisterForm, { RegisterFormProps } from '../components/AuthComp/RegisterCompDesktopMobile/RegisterForm';
import { AUTH_MESSAGES } from '../constants/authMessages';
import { lightTheme } from '../theme';

const Register: React.FC = () => {
    const navigate = useNavigate();
    const apiUrl = process.env.REACT_APP_BACKEND_URL || 'http://localhost:5000';

    // --- STATE MANAGEMENT ---
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [phoneNumber, setPhoneNumber] = useState('');
    const [email, setEmail] = useState('');
    const [relationship, setRelationship] = useState('');
    const [otherRelationship, setOtherRelationship] = useState('');
    const [serialNumber, setSerialNumber] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    // Beneficiary State
    const [userFullName, setUserFullName] = useState('');
    const [userBirthdate, setUserBirthdate] = useState<Date | null>(null);
    const [userPhoneNumber, setUserPhoneNumber] = useState('');
    const [impairmentLevel, setImpairmentLevel] = useState('');
    
    // UX State
    const [terms, setTerms] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    
    // Error/Success State
    const [errorMsg, setErrorMsg] = useState('');
    const [successMsg, setSuccessMsg] = useState('');
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    // --- CACHING FUNCTIONS ---
    const cacheFormData = () => {
        const data = {
            firstName, lastName, phoneNumber, email, relationship, otherRelationship,
            serialNumber, password, confirmPassword, userFullName, userBirthdate,
            userPhoneNumber, impairmentLevel, terms
        };
        sessionStorage.setItem('registerFormCache', JSON.stringify(data));
    };

    const loadCachedData = () => {
        const cached = sessionStorage.getItem('registerFormCache');
        if (cached) {
            const data = JSON.parse(cached);
            setFirstName(data.firstName || '');
            setLastName(data.lastName || '');
            setPhoneNumber(data.phoneNumber || '');
            setEmail(data.email || '');
            setRelationship(data.relationship || '');
            setOtherRelationship(data.otherRelationship || '');
            setSerialNumber(data.serialNumber || '');
            setPassword(data.password || '');
            setConfirmPassword(data.confirmPassword || '');
            setUserFullName(data.userFullName || '');
            setUserBirthdate(data.userBirthdate ? new Date(data.userBirthdate) : null);
            setUserPhoneNumber(data.userPhoneNumber || '');
            setImpairmentLevel(data.impairmentLevel || '');
            setTerms(data.terms || false);
        }
    };

    // Load cached data on component mount ONLY if cache exists (for Change Email flow)
    useEffect(() => {
        const cached = sessionStorage.getItem('registerFormCache');
        if (cached) {
            loadCachedData();
        }
    }, []);

    // Set document title
    useEffect(() => {
        document.title = 'Register | GabayLakad';
    }, []);

    // --- HELPERS ---
    const isEmailValid = (email: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const isPhoneValid = (num: string) => /^\d{11}$/.test(num);
    
    // Device Serial: GL001 to GL050 (only 50 devices)
    // User input: 3 digits (001-050)
    const isSerialValid = (input: string) => {
        if (input.length !== 3) return false;
        const num = parseInt(input, 10);
        return !isNaN(num) && num >= 1 && num <= 50;
    };

    // Convert user input to full serial (e.g., "039" -> "GL039")
    const formatSerial = (input: string): string => {
        // Ensure exactly 3 digits
        const padded = input.padStart(3, '0');
        return `GL${padded}`;
    };

    const isPasswordStrong = (pwd: string) => {
        // Min 9 chars, 1 uppercase, 1 special char
        return pwd.length >= 9 && /[A-Z]/.test(pwd) && /[!@#$%^&*]/.test(pwd);
    };

    const isBirthdateValid = (date: Date | null) => {
        if (!date) return false;
        const today = new Date();
        const age = today.getFullYear() - date.getFullYear();
        return age >= 1 && age <= 120;
    };

    const getAgeFromBirthdate = (date: Date | null) => {
        if (!date) return '';
        const today = new Date();
        let age = today.getFullYear() - date.getFullYear();
        const m = today.getMonth() - date.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < date.getDate())) {
            age--;
        }
        return age;
    };

    // --- INLINE VALIDATORS (UX Improvement: Immediate Feedback) ---

    const validateEmailInline = async (val: string) => {
        setEmail(val);
        setErrors((prev) => ({ ...prev, email: '' })); // Clear prev error
        
        if (!val) return;
        if (!isEmailValid(val)) {
            setErrors((prev) => ({ ...prev, email: 'Please enter a valid email address.' }));
            return;
        }
        
        // Email validation will be done on submit
        setErrors((prev) => ({ ...prev, email: '' }));
    };

    const validatePhoneInline = async (val: string) => {
        const filtered = val.replace(/[^0-9]/g, '').slice(0, 11);
        setPhoneNumber(filtered);
        setErrors((prev) => ({ ...prev, phoneNumber: '' }));
        
        if (!filtered) return;
        if (!isPhoneValid(filtered)) {
            setErrors((prev) => ({ ...prev, phoneNumber: 'Phone number must be 11 digits.' }));
            return;
        }
        
        // Phone validation will be done on submit
    };

    const validateSerialInline = async (val: string) => {
        // Only accept digits, exactly 3 digits (001-050)
        const digitsOnly = val.replace(/\D/g, '').slice(0, 3);
        setSerialNumber(digitsOnly);
        setErrors((prev) => ({ ...prev, serialNumber: '' }));
        
        if (!digitsOnly) return;
        if (digitsOnly.length < 3) return; // Still typing
        if (!isSerialValid(digitsOnly)) {
            setErrors((prev) => ({ ...prev, serialNumber: 'Device number must be 001-050.' }));
            return;
        }
        
        // Check if serial number exists in database
        try {
            const formatted = formatSerial(digitsOnly);
            const res = await fetch(`${apiUrl}/api/auth/check-device`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ serial_number: formatted })
            });
            
            const data = await res.json();
            
            if (!res.ok || !data.exists) {
                setErrors((prev) => ({ ...prev, serialNumber: 'Device serial does not exist in the system.' }));
                return;
            }
            
            // Check if device is already in use
            if (data.inUse) {
                setErrors((prev) => ({ ...prev, serialNumber: 'This device is already assigned to another user.' }));
                return;
            }
            
            // Serial is valid and available
            setErrors((prev) => {
                const newErrors = { ...prev };
                delete newErrors.serialNumber;
                return newErrors;
            });
        } catch (err) {
            console.error('[Register] Serial validation error:', err);
            setErrors((prev) => ({ ...prev, serialNumber: 'Unable to verify device. Please try again.' }));
        }
    };

    const validateNameInline = (val: string, field: 'firstName' | 'lastName') => {
        const filtered = val.replace(/[^a-zA-Z\s]/g, '');
        if (field === 'firstName') setFirstName(filtered);
        else setLastName(filtered);

        setErrors((prev) => {
            const newErrors = { ...prev };
            if (!filtered.trim()) newErrors[field] = `${field === 'firstName' ? 'First' : 'Last'} name is required.`;
            else delete newErrors[field];
            return newErrors;
        });
    };

    const validatePasswordInline = (val: string) => {
        setPassword(val);
        setErrors((prev) => {
            const newErrors = { ...prev };
            if (!val) newErrors.password = 'Password is required.';
            else if (!isPasswordStrong(val)) newErrors.password = 'Weak password (min 9 chars, 1 uppercase, 1 symbol).';
            else delete newErrors.password;
            
            // Check confirm password live
            if (confirmPassword && val !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match.';
            else if (confirmPassword && val === confirmPassword) delete newErrors.confirmPassword;
            
            return newErrors;
        });
    };

    const validateConfirmPasswordInline = (val: string) => {
        setConfirmPassword(val);
        setErrors((prev) => {
            const newErrors = { ...prev };
            if (val !== password) newErrors.confirmPassword = 'Passwords do not match.';
            else delete newErrors.confirmPassword;
            return newErrors;
        });
    };

    const validateUserPhoneInline = (val: string) => {
        const filtered = val.replace(/[^0-9]/g, '').slice(0, 11);
        setUserPhoneNumber(filtered);
        setErrors((prev) => {
            const newErrors = { ...prev };
            if (filtered && !isPhoneValid(filtered)) newErrors.userPhoneNumber = 'Must be 11 digits.';
            else delete newErrors.userPhoneNumber;
            return newErrors;
        });
    };

    // --- FORM SUBMISSION ---

    const validateForm = () => {
        const newErrors: { [key: string]: string } = {};
        
        if (!firstName) newErrors.firstName = 'First name is required.';
        if (!lastName) newErrors.lastName = 'Last name is required.';
        if (!phoneNumber || !isPhoneValid(phoneNumber)) newErrors.phoneNumber = 'Valid phone number required.';
        if (!email || !isEmailValid(email)) newErrors.email = 'Valid email required.';
        if (!relationship) newErrors.relationship = 'Please select a relationship.';
        if (relationship === 'Other' && !otherRelationship) newErrors.otherRelationship = 'Please specify.';
        
        // Validate device number (001-050)
        if (!serialNumber || serialNumber.length !== 3 || !isSerialValid(serialNumber)) newErrors.serialNumber = 'Device number must be 001-050 (3 digits).';
        
        if (!password || !isPasswordStrong(password)) newErrors.password = 'Password does not meet requirements.';
        if (password !== confirmPassword) newErrors.confirmPassword = 'Passwords do not match.';
        
        if (!userFullName) newErrors.userFullName = 'Beneficiary name is required.';
        if (!userBirthdate || !isBirthdateValid(userBirthdate)) newErrors.userBirthdate = 'Valid birthdate required.';
        if (userPhoneNumber && !isPhoneValid(userPhoneNumber)) newErrors.userPhoneNumber = 'Invalid beneficiary phone.';
        if (!impairmentLevel) newErrors.impairmentLevel = 'Select impairment level.';
        if (!terms) newErrors.terms = 'You must agree to the terms.';

        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setErrorMsg('');
        setSuccessMsg('');

        if (!validateForm()) {
            setErrorMsg(AUTH_MESSAGES.REGISTER.VALIDATION_ERROR);
            return;
        }

        setLoading(true);
        const rel = relationship === 'Other' && otherRelationship ? otherRelationship : relationship;
        const blind_age = getAgeFromBirthdate(userBirthdate);
        
        // Format serial number: "39" -> "GL039"
        const formatted_serial = formatSerial(serialNumber);

        try {
            const res = await fetch(`${apiUrl}/api/auth/register`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    firstName, lastName, password, email,
                    phone_number: phoneNumber, impairment_level: impairmentLevel,
                    serial_number: formatted_serial, relationship: rel,
                    blind_full_name: userFullName, blind_age,
                    blind_phone_number: userPhoneNumber || null
                }),
            });

            const contentType = res.headers.get("content-type");
            if (!contentType || !contentType.includes("application/json")) {
                 throw new Error("Unexpected server response.");
            }

            const data = await res.json();

            if (res.ok) {
                setSuccessMsg(AUTH_MESSAGES.REGISTER.SUCCESS);
                // Cache form data for potential "Change email" from verify page
                cacheFormData();
                
                // CRITICAL: Store serialNumber immediately - it must NOT disappear
                sessionStorage.setItem('serialNumber', formatted_serial);
                localStorage.setItem('serialNumber', formatted_serial);
                console.log('[REGISTER] Serial stored:', formatted_serial);
                
                // Development Only: Store verification code in sessionStorage for Verify page to display
                if (data.verificationCode) {
                    sessionStorage.setItem('devVerificationCode', data.verificationCode);
                    console.log('[DEV] Verification Code:', data.verificationCode);
                }
                
                // Logic for redirect based on whether token is present
                if (data.token) { 
                    sessionStorage.setItem('token', data.token);
                    setTimeout(() => navigate('/dashboard'), 2000);
                } else { 
                    setTimeout(() => navigate(`/verify?email=${encodeURIComponent(email)}`), 2000);
                }
            } else {
                // Map backend errors to User Friendly messages
                let friendlyError = data.message || 'Registration failed.';
                const lowerMsg = friendlyError.toLowerCase();

                if (lowerMsg.includes('serial') || lowerMsg.includes('assigned')) {
                    friendlyError = 'This device serial number is already in use.';
                } else if (lowerMsg.includes('email') && lowerMsg.includes('invalid')) {
                    // Don't show email invalid error on register form - proceed to verify page
                    // User will see helpful message on verify form to change if needed
                    setTimeout(() => navigate(`/verify?email=${encodeURIComponent(email)}`), 2000);
                    return;
                } else if (lowerMsg.includes('email') && lowerMsg.includes('exist')) {
                    friendlyError = 'This email address is already registered.';
                } else if (lowerMsg.includes('phone') && lowerMsg.includes('exist')) {
                    friendlyError = 'This phone number is already registered.';
                }
                
                setErrorMsg(friendlyError);
            }
        } catch (err: any) {
            setErrorMsg(AUTH_MESSAGES.REGISTER.NETWORK_ERROR);
        } finally {
            setLoading(false);
        }
    };
    // --- EVENT HANDLERS ---
    const handleClickShowPassword = () => setShowPassword((show) => !show);
    const handleClickShowConfirmPassword = () => setShowConfirmPassword((show) => !show);
    const handleMouseDownPassword = (event: React.MouseEvent<HTMLButtonElement>) => {
        event.preventDefault();
    };
    const handleGoToLogin = () => navigate('/');

    // --- PROPS BUNDLE ---
    const formProps: RegisterFormProps = {
        firstName, lastName, phoneNumber, email, relationship, otherRelationship,
        serialNumber, password, confirmPassword, userFullName, userBirthdate,
        userPhoneNumber, impairmentLevel, terms, showPassword,
        showConfirmPassword, loading, errorMsg, successMsg, errors,
        handleSubmit, handleGoToLogin,
        handleClickShowPassword, 
        handleClickShowConfirmPassword, 
        handleMouseDownPassword,
        setFirstName: (v) => validateNameInline(v, 'firstName'),
        setLastName: (v) => validateNameInline(v, 'lastName'),
        setPhoneNumber: validatePhoneInline,
        setEmail: validateEmailInline,
        setRelationship, setOtherRelationship,
        setSerialNumber: validateSerialInline,
        setPassword: validatePasswordInline,
        setConfirmPassword: validateConfirmPasswordInline,
        setUserFullName, setUserBirthdate, setUserPhoneNumber: validateUserPhoneInline, setImpairmentLevel, setTerms,
        setErrors
    };

    return (
        <ThemeProvider theme={lightTheme}>
            <RegisterForm {...formProps} />
        </ThemeProvider>
    );
};

export default Register;
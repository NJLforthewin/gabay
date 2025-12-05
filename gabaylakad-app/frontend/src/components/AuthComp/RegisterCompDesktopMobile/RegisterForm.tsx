import React, { useState } from "react";
import {
  Box, Stack, Paper, Typography, TextField, Button, Checkbox, FormControlLabel,
  Link, MenuItem, Container, Alert, InputAdornment, IconButton,
  useTheme, Collapse, alpha
} from "@mui/material";
import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';

export interface RegisterFormProps {
    firstName: string; lastName: string; phoneNumber: string; email: string; relationship: string;
    otherRelationship: string; serialNumber: string; password: string; confirmPassword: string;
    userFullName: string; userBirthdate: Date | null; userPhoneNumber: string; impairmentLevel: string;
    terms: boolean; showPassword: boolean; showConfirmPassword: boolean; loading: boolean;
    errorMsg: string; successMsg: string; errors: { [key: string]: string };
    handleSubmit: (e: React.FormEvent) => void; handleGoToLogin: () => void;
    handleClickShowPassword: () => void; handleClickShowConfirmPassword: () => void;
    handleMouseDownPassword: (e: React.MouseEvent<HTMLButtonElement>) => void;
    setFirstName: (val: string) => void; setLastName: (val: string) => void;
    setPhoneNumber: (val: string) => void; setEmail: (val: string) => void;
    setRelationship: (val: string) => void; setOtherRelationship: (val: string) => void;
    setSerialNumber: (val: string) => void; setPassword: (val: string) => void;
    setConfirmPassword: (val: string) => void; setUserFullName: (val: string) => void;
    setUserBirthdate: (val: Date | null) => void; setUserPhoneNumber: (val: string) => void;
    setImpairmentLevel: (val: string) => void; setTerms: (val: boolean) => void;
    setErrors: (val: (prev: { [key: string]: string }) => { [key: string]: string }) => void;
}

const RegisterForm: React.FC<RegisterFormProps> = (props) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === 'dark';
  const [step, setStep] = useState<1 | 2>(1);

  const {
    firstName, lastName, phoneNumber, email, relationship, otherRelationship,
    serialNumber, password, confirmPassword, userFullName, userBirthdate,
    userPhoneNumber, impairmentLevel, terms, showPassword, showConfirmPassword,
    loading, errorMsg, successMsg, errors, handleSubmit, handleGoToLogin,
    handleClickShowPassword, handleClickShowConfirmPassword, handleMouseDownPassword,
    setFirstName, setLastName, setPhoneNumber, setEmail, setRelationship,
    setOtherRelationship, setSerialNumber, setPassword, setConfirmPassword,
    setUserFullName, setUserBirthdate, setUserPhoneNumber, setImpairmentLevel, setTerms
  } = props;

  // iOS Colors
  const IOS_RED = '#FF3B30';
  const IOS_GREEN = '#34C759';
  const isError = Boolean(errorMsg);
  const activeColor = isError ? IOS_RED : IOS_GREEN;

  // Helper to render error icon
  const renderErrorIcon = (hasError: boolean) => {
    return hasError ? (
      <InputAdornment position="end">
        <ErrorRoundedIcon sx={{ color: IOS_RED, fontSize: '1.2rem' }} />
      </InputAdornment>
    ) : null;
  };

  const validateStep1 = (): boolean => {
    return !!(firstName && lastName && email && phoneNumber && relationship && serialNumber && password && confirmPassword && 
              !errors.firstName && !errors.lastName && !errors.email && !errors.phoneNumber && !errors.serialNumber && !errors.password && !errors.confirmPassword);
  };

  const validateStep2 = (): boolean => {
    return !!(userFullName && userBirthdate && impairmentLevel && terms && !errors.userFullName && !errors.userBirthdate && !errors.impairmentLevel && !errors.terms);
  };

  const handleNext = async () => {
    if (!validateStep1()) return;
    
    // Proceed to step 2 - email validation will be done on submit
    setStep(2);
  };

  const commonInputSx = { '& .MuiOutlinedInput-root': { borderRadius: '14px' } };

  return (
    <Box sx={{
      minHeight: '100vh',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      py: 4, bgcolor: isDark ? '#000' : '#F2F2F7'
    }}>
      <Container maxWidth="sm">
        <Paper 
          component="form" onSubmit={handleSubmit}
          elevation={0}
          sx={{ 
            p: { xs: 3, sm: 5 }, 
            borderRadius: '32px',
            bgcolor: isDark ? '#1C1C1E' : '#FFFFFF',
            boxShadow: isDark ? 'none' : '0 20px 40px rgba(0,0,0,0.05)',
            border: isDark ? '1px solid rgba(255,255,255,0.1)' : 'none'
          }}
        >
          <Typography variant="h4" fontWeight={800} align="center" gutterBottom>
            Create Account
          </Typography>

          {/* Progress Stepper */}
          <Stack direction="row" spacing={1} sx={{ mb: 4, bgcolor: isDark ? '#2C2C2E' : '#F2F2F7', p: 0.5, borderRadius: '12px' }}>
             {[1, 2].map((s) => (
               <Box 
                 key={s}
                 onClick={() => { if(s === 1) setStep(1); else if (validateStep1()) setStep(2); }}
                 sx={{
                    flex: 1,
                    py: 1,
                    textAlign: 'center',
                    borderRadius: '10px',
                    bgcolor: step === s ? (isDark ? '#636366' : '#FFFFFF') : 'transparent',
                    boxShadow: step === s ? '0 2px 8px rgba(0,0,0,0.1)' : 'none',
                    cursor: 'pointer',
                    transition: 'all 0.2s'
                 }}
               >
                 <Typography variant="caption" fontWeight={700} color={step === s ? 'text.primary' : 'text.secondary'}>
                    {s === 1 ? 'Caregiver Info' : 'Beneficiary Info'}
                 </Typography>
               </Box>
             ))}
          </Stack>

          {/* STEP 1 */}
          {step === 1 && (
            <Stack spacing={2}>
               <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField 
                    fullWidth label="First Name" value={firstName} onChange={(e) => setFirstName(e.target.value)} 
                    error={!!errors.firstName}
                    InputProps={{ endAdornment: renderErrorIcon(!!errors.firstName) }}
                    sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }} 
                  />
                  <TextField 
                    fullWidth label="Last Name" value={lastName} onChange={(e) => setLastName(e.target.value)} 
                    error={!!errors.lastName}
                    InputProps={{ endAdornment: renderErrorIcon(!!errors.lastName) }}
                    sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }} 
                  />
               </Stack>
               
               <TextField 
                 fullWidth label="Email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} 
                 error={!!errors.email}
                 InputProps={{ endAdornment: renderErrorIcon(!!errors.email) }}
                 sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }} 
               />

               <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                 <TextField 
                   fullWidth label="Phone" value={phoneNumber} onChange={(e) => setPhoneNumber(e.target.value)} 
                   error={!!errors.phoneNumber}
                   InputProps={{ endAdornment: renderErrorIcon(!!errors.phoneNumber) }}
                   sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }} 
                 />
                 <TextField 
                   select fullWidth label="Relationship" value={relationship} onChange={(e) => setRelationship(e.target.value)} 
                   error={!!errors.relationship}
                   sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }}
                 >
                    {["Self", "Parent", "Guardian", "Other"].map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                 </TextField>
               </Stack>

               {relationship === "Other" && (
                 <TextField fullWidth label="Specify Relationship" value={otherRelationship} onChange={(e) => setOtherRelationship(e.target.value)} 
                   error={!!errors.otherRelationship}
                   InputProps={{ endAdornment: renderErrorIcon(!!errors.otherRelationship) }}
                   sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }}
                 />
               )}

               <Box>
                 <TextField 
                   fullWidth 
                   label="Device Serial" 
                   value={serialNumber} 
                   onChange={(e) => {
                     // Only allow digits, max 3
                     const digitsOnly = e.target.value.replace(/\D/g, '').slice(0, 3);
                     setSerialNumber(digitsOnly);
                   }}
                   error={!!errors.serialNumber}
                   placeholder="001"
                   InputProps={{
                     startAdornment: (
                       <Box sx={{
                         display: 'flex',
                         alignItems: 'center',
                         paddingRight: '0.5rem',
                         fontWeight: 700,
                         fontSize: '1.1rem',
                         color: '#333'
                       }}>
                         GL
                       </Box>
                     ),
                     endAdornment: renderErrorIcon(!!errors.serialNumber)
                   }}
                   inputProps={{ 
                     inputMode: 'numeric', 
                     maxLength: 3, 
                     style: { 
                       textAlign: 'center', 
                       fontSize: '1.1rem', 
                       letterSpacing: '3px',
                       fontWeight: 600
                     } 
                   }}
                   sx={{ 
                     ...commonInputSx, 
                     '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED }
                   }} 
                 />
                 <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, ml: 1, display: 'block' }}>
                   Enter your 3 digits serial number 
                 </Typography>
               </Box>

               <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                 <Box sx={{ flex: { xs: 1, sm: 0.5 }, width: '100%' }}>
                   <TextField 
                     fullWidth label="Password" type={showPassword ? "text" : "password"} 
                     value={password} onChange={(e) => setPassword(e.target.value)} 
                     error={!!errors.password} sx={commonInputSx}
                     InputProps={{
                       endAdornment: (
                         <InputAdornment position="end">
                           <IconButton onClick={handleClickShowPassword} onMouseDown={handleMouseDownPassword} edge="end" disabled={loading}>
                             {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                           </IconButton>
                         </InputAdornment>
                       )
                     }}
                   />
                 </Box>
                 <Box sx={{ flex: { xs: 1, sm: 0.5 }, width: '100%' }}>
                   <TextField 
                     fullWidth label="Confirm Password" type={showConfirmPassword ? "text" : "password"} 
                     value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} 
                     error={!!errors.confirmPassword} sx={commonInputSx}
                     InputProps={{
                      endAdornment: (
                        <InputAdornment position="end">
                          <IconButton onClick={handleClickShowConfirmPassword} onMouseDown={handleMouseDownPassword} edge="end" disabled={loading}>
                            {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                          </IconButton>
                        </InputAdornment>
                      )
                    }}
                   />
                 </Box>
               </Stack>

               {/* Password Strength Checker - Below Confirm Password */}
               <Box sx={{ mt: 2, display: 'flex', flexDirection: 'column', gap: 1, ml: 1 }}>
                 {/* Row 1: Length + Number Check */}
                 <Box sx={{ display: 'flex', gap: 3 }}>
                   {/* Length Check: 8+ characters */}
                   <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                     {password.length >= 8 ? (
                       <CheckCircleRoundedIcon sx={{ fontSize: '1.2rem', color: '#4CAF50', flexShrink: 0 }} />
                     ) : (
                       <ErrorRoundedIcon sx={{ fontSize: '1.2rem', color: '#E0E0E0', flexShrink: 0 }} />
                     )}
                     <Typography variant="caption" sx={{ color: password.length >= 8 ? '#4CAF50' : '#999', fontWeight: 500, fontSize: '0.8rem' }}>
                       Minimum 8 characters
                     </Typography>
                   </Box>

                   {/* Number Check */}
                   <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                     {/\d/.test(password) ? (
                       <CheckCircleRoundedIcon sx={{ fontSize: '1.2rem', color: '#4CAF50', flexShrink: 0 }} />
                     ) : (
                       <ErrorRoundedIcon sx={{ fontSize: '1.2rem', color: '#E0E0E0', flexShrink: 0 }} />
                     )}
                     <Typography variant="caption" sx={{ color: /\d/.test(password) ? '#4CAF50' : '#999', fontWeight: 500, fontSize: '0.8rem' }}>
                       At least 1 number
                     </Typography>
                   </Box>
                 </Box>

                 {/* Row 2: Special Character Check */}
                 <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                   {/[!@#$%^&*]/.test(password) ? (
                     <CheckCircleRoundedIcon sx={{ fontSize: '1.2rem', color: '#4CAF50', flexShrink: 0 }} />
                   ) : (
                     <ErrorRoundedIcon sx={{ fontSize: '1.2rem', color: '#E0E0E0', flexShrink: 0 }} />
                   )}
                   <Typography variant="caption" sx={{ color: /[!@#$%^&*]/.test(password) ? '#4CAF50' : '#999', fontWeight: 500, fontSize: '0.8rem' }}>
                     At least one special character (!@#$%^&*)
                   </Typography>
                 </Box>
               </Box>
            </Stack>
          )}

          {/* STEP 2 */}
          {step === 2 && (
            <Stack spacing={2}>
               <TextField 
                 fullWidth label="Beneficiary Name" value={userFullName} onChange={(e) => setUserFullName(e.target.value)} 
                 error={!!errors.userFullName}
                 InputProps={{ endAdornment: renderErrorIcon(!!errors.userFullName) }}
                 sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }} 
               />
               
               <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <LocalizationProvider dateAdapter={AdapterDateFns}>
                    <DatePicker 
                      label="Birthdate" value={userBirthdate} onChange={setUserBirthdate} 
                      slotProps={{ textField: { fullWidth: true, error: !!errors.userBirthdate, sx: commonInputSx } }} 
                    />
                  </LocalizationProvider>
                  <TextField 
                    select fullWidth label="Impairment Level" value={impairmentLevel} onChange={(e) => setImpairmentLevel(e.target.value)} 
                    error={!!errors.impairmentLevel}
                    sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }}
                  >
                     {["Totally Blind", "Partially Sighted", "Low Vision"].map(o => <MenuItem key={o} value={o}>{o}</MenuItem>)}
                  </TextField>
               </Stack>

               <TextField 
                 fullWidth label="Beneficiary Phone (Optional)" value={userPhoneNumber} onChange={(e) => setUserPhoneNumber(e.target.value)} 
                 error={!!errors.userPhoneNumber}
                 InputProps={{ endAdornment: renderErrorIcon(!!errors.userPhoneNumber) }}
                 sx={{ ...commonInputSx, '& .MuiOutlinedInput-root.Mui-error fieldset': { borderColor: IOS_RED } }} 
               />

               <Box sx={{ bgcolor: isDark ? '#2C2C2E' : '#F9F9F9', p: 2, borderRadius: '14px', border: errors.terms ? `1px solid ${IOS_RED}` : 'none' }}>
                  <FormControlLabel 
                    control={<Checkbox checked={terms} onChange={(e) => setTerms(e.target.checked)} disabled={loading} sx={{ '&.Mui-checked': { color: '#007AFF' } }} />}
                    label={<Typography variant="body2">I agree to Terms & Conditions</Typography>}
                  />
               </Box>
            </Stack>
          )}

          {/* iOS STYLE ALERT MESSAGE (Placed just above buttons) */}
          <Collapse in={Boolean(errorMsg || successMsg)}>
            <Alert 
                icon={isError ? <ErrorRoundedIcon fontSize="small" /> : <CheckCircleRoundedIcon fontSize="small" />}
                sx={{ 
                    mt: 3,
                    mb: 0,
                    borderRadius: '14px',
                    bgcolor: isDark ? alpha(activeColor, 0.15) : alpha(activeColor, 0.08),
                    color: isDark ? '#FFFFFF' : '#1C1C1E',
                    border: `1px solid ${alpha(activeColor, 0.2)}`,
                    backdropFilter: 'blur(10px)',
                    fontSize: '0.9rem',
                    fontWeight: 500,
                    alignItems: 'center',
                    '& .MuiAlert-icon': { color: activeColor },
                    boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
                }}
            >
              {errorMsg || successMsg}
            </Alert>
          </Collapse>

          {/* Actions */}
          <Stack direction="row" spacing={2} sx={{ mt: 3 }}>
             {step === 2 ? (
               <>
                 <Button onClick={() => setStep(1)} variant="outlined" startIcon={<ArrowBackIcon />} disabled={loading} sx={{ borderRadius: '16px', flex: 1, fontWeight: 600, borderColor: 'rgba(0,0,0,0.15)', color: 'text.primary' }}>Back</Button>
                 <Button type="submit" variant="contained" disabled={loading || !validateStep2()} sx={{ borderRadius: '16px', flex: 2, boxShadow: '0 4px 14px rgba(0,122,255,0.35)', bgcolor: '#007AFF', fontWeight: 700 }}>
                    {loading ? 'Creating...' : 'Create Account'}
                 </Button>
               </>
             ) : (
               <Button fullWidth variant="contained" onClick={handleNext} disabled={loading || !validateStep1()} endIcon={<ArrowForwardIcon />} sx={{ borderRadius: '16px', py: 1.5, boxShadow: '0 4px 14px rgba(0,122,255,0.35)', bgcolor: '#007AFF', fontWeight: 700 }}>
                  {loading ? 'Processing...' : 'Next Step'}
               </Button>
             )}
          </Stack>

          <Box sx={{ textAlign: 'center', mt: 3 }}>
            <Link component="button" onClick={handleGoToLogin} variant="body2" fontWeight={600} underline="hover" sx={{ color: '#007AFF' }}>
               Already have an account? Sign In
            </Link>
          </Box>
        </Paper>
      </Container>
    </Box>
  );
};

export default RegisterForm;
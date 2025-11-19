import React, { useState } from "react";
import {
  Box,
  Stack,
  Paper,
  Typography,
  TextField,
  Button,
  Checkbox,
  FormControlLabel,
  FormHelperText,
  CircularProgress,
  Link,
  MenuItem,
  Container,
  Alert,
  InputAdornment,
  IconButton,
} from "@mui/material";

import { LocalizationProvider, DatePicker } from '@mui/x-date-pickers';
import { AdapterDateFns } from '@mui/x-date-pickers/AdapterDateFns';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import ErrorIcon from '@mui/icons-material/Error';
import VisibilityIcon from '@mui/icons-material/Visibility';
import VisibilityOffIcon from '@mui/icons-material/VisibilityOff';
// Props interface for RegisterForm
export interface RegisterFormProps {
    firstName: string;
    lastName: string;
    phoneNumber: string;
    email: string;
    relationship: string;
    otherRelationship: string;
    serialNumber: string;
    password: string;
    confirmPassword: string;
    userFullName: string;
    userBirthdate: Date | null;
    userPhoneNumber: string;
    impairmentLevel: string;
    terms: boolean;
    showPassword: boolean;
    showConfirmPassword: boolean;
    loading: boolean;
    errorMsg: string;
    successMsg: string;
    errors: { [key: string]: string };
    handleSubmit: (e: React.FormEvent) => void;
    handleGoToLogin: () => void;
    handleClickShowPassword: () => void;
    handleClickShowConfirmPassword: () => void;
    handleMouseDownPassword: (e: React.MouseEvent<HTMLButtonElement>) => void;
    setFirstName: (val: string) => void;
    setLastName: (val: string) => void;
    setPhoneNumber: (val: string) => void;
    setEmail: (val: string) => void;
    setRelationship: (val: string) => void;
    setOtherRelationship: (val: string) => void;
    setSerialNumber: (val: string) => void;
    setPassword: (val: string) => void;
    setConfirmPassword: (val: string) => void;
    setUserFullName: (val: string) => void;
    setUserBirthdate: (val: Date | null) => void;
    setUserPhoneNumber: (val: string) => void;
    setImpairmentLevel: (val: string) => void;
    setTerms: (val: boolean) => void;
}

const RegisterForm: React.FC<RegisterFormProps> = ({
  firstName,
  lastName,
  phoneNumber,
  email,
  relationship,
  otherRelationship,
  serialNumber,
  password,
  confirmPassword,
  userFullName,
  userBirthdate,
  userPhoneNumber,
  impairmentLevel,
  terms,
  showPassword,
  showConfirmPassword,
  loading,
  errorMsg,
  successMsg,
  errors,
  handleSubmit,
  handleGoToLogin,
  handleClickShowPassword,
  handleClickShowConfirmPassword,
  handleMouseDownPassword,
  setFirstName,
  setLastName,
  setPhoneNumber,
  setEmail,
  setRelationship,
  setOtherRelationship,
  setSerialNumber,
  setPassword,
  setConfirmPassword,
  setUserFullName,
  setUserBirthdate,
  setUserPhoneNumber,
  setImpairmentLevel,
  setTerms,
}) => {
  const [step, setStep] = useState<1 | 2>(1);

  const validateStep1 = (): boolean => {
    return !!(firstName && lastName && email && phoneNumber && relationship && serialNumber && password && confirmPassword && !errors.firstName && !errors.lastName && !errors.email && !errors.phoneNumber && !errors.serialNumber && !errors.password && !errors.confirmPassword);
  };

  const validateStep2 = (): boolean => {
    return !!(userFullName && userBirthdate && impairmentLevel && terms && !errors.userFullName && !errors.userBirthdate && !errors.impairmentLevel && !errors.terms);
  };

  const handleNext = () => {
    if (validateStep1()) {
      setStep(2);
    }
  };

  const handleBack = () => {
    setStep(1);
  };

  return (
  <Box sx={{
    minHeight: '100vh',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    py: 4,
    bgcolor: 'background.default',
  }}>
    <Container maxWidth="sm">
      <Paper 
        component="form"
        onSubmit={handleSubmit}
        elevation={3}
        sx={{ 
          borderRadius: 2, 
          p: { xs: 3, sm: 4 },
          border: '1px solid',
          borderColor: 'divider'
        }}
      >

        <Box sx={{ mb: 2.5 }}>
          <Typography variant="h4" component="h1" sx={{ fontWeight: 700, mb: 1, textAlign: 'center' }}>
            Create Your Account
          </Typography>
          
          <Box sx={{ display: 'flex', gap: 1, mb: 1 }}>
            <Box sx={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              bgcolor: step >= 1 ? 'primary.main' : 'divider',
              transition: 'background-color 0.3s'
            }} />
            <Box sx={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              bgcolor: step === 2 ? 'primary.main' : 'divider',
              transition: 'background-color 0.3s'
            }} />
          </Box>
          
          <Typography variant="body2" color="text.secondary" sx={{ textAlign: 'center' }}>
            {step === 1 ? 'Step 1: Caregiver Information' : 'Step 2: Beneficiary Information'}
          </Typography>
        </Box>

        {/* Error/Success Messages */}
        <Box sx={{ minHeight: 35, mb: 1.5 }}>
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

        {/* STEP 1: Caregiver Information */}
        {step === 1 && (
          <Stack spacing={2} sx={{ animation: 'fadeIn 0.3s ease-in' }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} spacing={0}>
              <TextField
                fullWidth
                label="First Name"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value.replace(/[^a-zA-Z]/g, ''))}
                error={!!errors.firstName}
                helperText={errors.firstName}
                disabled={loading}
                sx={{ flex: { xs: 1, sm: 0.5 } }}
              />
              <TextField
                fullWidth
                label="Last Name"
                value={lastName}
                onChange={(e) => setLastName(e.target.value.replace(/[^a-zA-Z]/g, ''))}
                error={!!errors.lastName}
                helperText={errors.lastName}
                disabled={loading}
                sx={{ flex: { xs: 1, sm: 0.5 } }}
              />
            </Stack>
            <TextField
              fullWidth
              label="Email Address"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={!!errors.email}
              helperText={errors.email}
              disabled={loading}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} spacing={0}>
              <TextField
                fullWidth
                label="Phone Number"
                placeholder="09xxxxxxxxx"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))}
                error={!!errors.phoneNumber}
                helperText={errors.phoneNumber}
                disabled={loading}
                inputProps={{ maxLength: 11 }}
                sx={{ flex: { xs: 1, sm: 0.5 } }}
              />
              <TextField
                fullWidth
                select
                label="Relationship"
                value={relationship}
                onChange={(e) => setRelationship(e.target.value)}
                error={!!errors.relationship}
                helperText={errors.relationship}
                disabled={loading}
                sx={{ flex: { xs: 1, sm: 0.5 } }}
              >
                {["Self", "Parent", "Guardian", "Other"].map((opt) => (
                  <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                ))}
              </TextField>
            </Stack>
            {relationship === "Other" && (
              <TextField
                fullWidth
                label="Specify Relationship"
                value={otherRelationship}
                onChange={(e) => setOtherRelationship(e.target.value.replace(/[^a-zA-Z ]/g, ''))}
                error={!!errors.otherRelationship}
                helperText={errors.otherRelationship}
                disabled={loading}
              />
            )}
            <TextField
              fullWidth
              label="Device Serial Number"
              placeholder="e.g., GL001"
              value={serialNumber}
              onChange={(e) => setSerialNumber(e.target.value)}
              error={!!errors.serialNumber}
              helperText={errors.serialNumber}
              disabled={loading}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} spacing={0}>
              <TextField
                fullWidth
                label="Password"
                type={showPassword ? "text" : "password"}
                placeholder="Min. 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                error={!!errors.password}
                helperText={errors.password}
                disabled={loading}
                sx={{ flex: { xs: 1, sm: 0.5 } }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={handleClickShowPassword}
                        onMouseDown={handleMouseDownPassword}
                        edge="end"
                        disabled={loading}
                      >
                        {showPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                fullWidth
                label="Confirm Password"
                type={showConfirmPassword ? "text" : "password"}
                placeholder="Re-enter password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={!!errors.confirmPassword}
                helperText={errors.confirmPassword}
                disabled={loading}
                sx={{ flex: { xs: 1, sm: 0.5 } }}
                InputProps={{
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        onClick={handleClickShowConfirmPassword}
                        onMouseDown={handleMouseDownPassword}
                        edge="end"
                        disabled={loading}
                      >
                        {showConfirmPassword ? <VisibilityOffIcon /> : <VisibilityIcon />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
              />
            </Stack>
          </Stack>
        )}

        {/* STEP 2: Beneficiary Information */}
        {step === 2 && (
          <Stack spacing={2} sx={{ animation: 'fadeIn 0.3s ease-in' }}>
            <TextField
              fullWidth
              label="Full Name of Person to Monitor"
              value={userFullName}
              onChange={(e) => setUserFullName(e.target.value.replace(/[^a-zA-Z ]/g, ''))}
              error={!!errors.userFullName}
              helperText={errors.userFullName}
              disabled={loading}
            />
            <Stack direction={{ xs: 'column', sm: 'row' }} gap={2} spacing={0}>
              <Box sx={{ flex: { xs: 1, sm: 0.5 } }}>
                <LocalizationProvider dateAdapter={AdapterDateFns}>
                  <DatePicker
                    label="Birthdate"
                    value={userBirthdate}
                    onChange={(date) => setUserBirthdate(date)}
                    disableFuture
                    slotProps={{
                      textField: {
                        fullWidth: true,
                        error: !!errors.userBirthdate,
                        helperText: errors.userBirthdate,
                        disabled: loading
                      }
                    }}
                  />
                </LocalizationProvider>
              </Box>
              <TextField
                fullWidth
                select
                label="Impairment Level"
                value={impairmentLevel}
                onChange={(e) => setImpairmentLevel(e.target.value)}
                error={!!errors.impairmentLevel}
                helperText={errors.impairmentLevel}
                disabled={loading}
                sx={{ flex: { xs: 1, sm: 0.5 } }}
              >
                {["Totally Blind", "Partially Sighted", "Low Vision"].map((opt) => (
                  <MenuItem key={opt} value={opt}>{opt}</MenuItem>
                ))}
              </TextField>
            </Stack>
            <TextField
              fullWidth
              label="Beneficiary Phone (Optional)"
              placeholder="09xxxxxxxxx"
              value={userPhoneNumber}
              onChange={(e) => setUserPhoneNumber(e.target.value.replace(/[^0-9]/g, '').slice(0, 11))}
              error={!!errors.userPhoneNumber}
              helperText={errors.userPhoneNumber}
              disabled={loading}
              inputProps={{ maxLength: 11 }}
            />
            <Box sx={{ pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
              <FormControlLabel
                control={
                  <Checkbox
                    checked={terms}
                    onChange={(e) => setTerms(e.target.checked)}
                    disabled={loading}
                  />
                }
                label={
                  <Typography variant="body2">
                    I agree to the <Link href="#" onClick={(e) => e.preventDefault()}>Terms and Conditions</Link>
                  </Typography>
                }
              />
              {errors.terms && <FormHelperText error>{errors.terms}</FormHelperText>}
            </Box>
          </Stack>
        )}

        {/* Navigation Buttons */}
        <Stack direction="row" spacing={2} sx={{ mt: 2.5, pt: 2, borderTop: '1px solid', borderColor: 'divider' }}>
          {step === 2 ? (
            <>
              <Button
                variant="outlined"
                onClick={handleBack}
                disabled={loading}
                startIcon={<ArrowBackIcon />}
              >
                Back
              </Button>
              <Button
                type="submit"
                variant="contained"
                fullWidth
                disabled={loading || !validateStep2()}
                endIcon={loading ? <CircularProgress size={20} color="inherit" /> : null}
              >
                {loading ? 'Creating Account...' : 'Create Account'}
              </Button>
            </>
          ) : (
            <>
              <Typography variant="body2" color="text.secondary" sx={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                Already have an account? <Link onClick={handleGoToLogin} sx={{ ml: 1, cursor: 'pointer' }}>Login</Link>
              </Typography>
              <Button
                variant="contained"
                onClick={handleNext}
                disabled={loading || !validateStep1()}
                endIcon={<ArrowForwardIcon />}
              >
                Next
              </Button>
            </>
          )}
        </Stack>
      </Paper>
    </Container>
  </Box>
  );
};
export default RegisterForm;

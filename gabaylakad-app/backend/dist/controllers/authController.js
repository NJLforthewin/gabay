"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTestVerificationCode = exports.resetPassword = exports.forgotPassword = exports.verifyEmail = exports.register = exports.handleRefreshToken = exports.login = exports.logout = exports.changePassword = exports.checkDevice = void 0;
const bcrypt_1 = __importDefault(require("bcrypt"));
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const db_1 = require("../utils/db");
const email_1 = require("../utils/email");
const redisHelpers_1 = require("../utils/redisHelpers");
const userActivityLogger_1 = require("../utils/userActivityLogger");
/**
 * Helper: Format logs with timestamp
 */
const formatLog = (emoji, message) => {
    const now = new Date().toLocaleString('en-US', {
        year: 'numeric', month: '2-digit', day: '2-digit',
        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
    });
    return `${now} [INFO]: ${emoji} [server]: ${message}`;
};
const checkDevice = async (req, res) => {
    const { serial_number } = req.body;
    if (!serial_number) {
        return res.status(400).json({ message: 'Device serial number is required' });
    }
    try {
        console.log(formatLog('🔍', `Checking device with serial: "${serial_number}"`));
        // Check if device exists
        const deviceResult = await (0, db_1.query)('SELECT device_id FROM device WHERE serial_number = $1', [serial_number]);
        const deviceRows = deviceResult[0];
        console.log(formatLog('📊', `Query result: ${JSON.stringify(deviceResult)}`));
        console.log(formatLog('📊', `Device rows: ${JSON.stringify(deviceRows)}`));
        if (!deviceRows || deviceRows.length === 0) {
            console.log(formatLog('⚠️', `Device not found: "${serial_number}"`));
            return res.status(200).json({ exists: false, inUse: false });
        }
        const deviceId = deviceRows[0].device_id;
        console.log(formatLog('✓', `Device found with ID: ${deviceId}`));
        // Check if device is already assigned to a verified user
        const userResult = await (0, db_1.query)('SELECT user_id FROM "user" WHERE device_id = $1 AND is_verified = true', [deviceId]);
        const userRows = userResult[0];
        const inUse = userRows && userRows.length > 0;
        console.log(formatLog('✓', `Device in use: ${inUse}`));
        return res.status(200).json({ exists: true, inUse });
    }
    catch (err) {
        const errorTime = new Date().toLocaleString('en-US', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
        });
        console.error(formatLog('❌', `Device check failed: ${err.message || err}`));
        console.error(formatLog('❌', `Serial Number: ${serial_number}`));
        console.error(formatLog('❌', `Error Details: ${JSON.stringify(err)}`));
        return res.status(500).json({ message: 'Device check failed', error: err.message || err });
    }
};
exports.checkDevice = checkDevice;
const changePassword = async (req, res) => {
    const userId = req.user?.userId;
    const { currentPassword, newPassword } = req.body;
    if (!userId || !currentPassword || !newPassword) {
        return res.status(400).json({ message: 'Missing required fields' });
    }
    try {
        const [rows] = await (0, db_1.query)('SELECT * FROM "user" WHERE user_id = $1', [userId]);
        const user = rows && rows[0];
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const isPasswordValid = await bcrypt_1.default.compare(currentPassword, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }
        const hashedPassword = await bcrypt_1.default.hash(newPassword, 10);
        await (0, db_1.query)('UPDATE "user" SET password = $1, password_changed_at = NOW() WHERE user_id = $2', [hashedPassword, userId]);
        // Log user activity
        await (0, userActivityLogger_1.logUserActivity)(userId, 'changePassword', { timestamp: new Date().toISOString() }, req.app);
        return res.status(200).json({ message: 'Password changed successfully!' });
    }
    catch (error) {
        return res.status(500).json({ message: 'Database error', error });
    }
};
exports.changePassword = changePassword;
function hashRefreshToken(token) {
    return crypto_1.default.createHash('sha256').update(token).digest('hex');
}
const logout = async (req, res) => {
    const rawAuthHeader = req.headers['authorization'];
    const token = rawAuthHeader?.split(' ')[1];
    const { refreshToken } = req.body;
    if (!token) {
        return res.status(400).json({ message: 'No token provided for logout.' });
    }
    try {
        // Extract user ID from token to log activity
        const decoded = jsonwebtoken_1.default.decode(token);
        const userId = decoded?.userId;
        await (0, redisHelpers_1.blacklistToken)(token, process.env.JWT_SECRET || 'your_secret_key');
        if (refreshToken) {
            const hashedRefresh = hashRefreshToken(refreshToken);
            await (0, redisHelpers_1.setSession)(`refresh:${hashedRefresh}`, '', 1);
        }
        // Log user activity
        if (userId) {
            await (0, userActivityLogger_1.logUserActivity)(userId, 'logout', { timestamp: new Date().toISOString() }, req.app);
        }
        return res.status(200).json({ message: 'Logout successful! Token and refresh token blacklisted.' });
    }
    catch (err) {
        return res.status(500).json({ message: 'Logout failed. Could not blacklist token.', error: err });
    }
};
exports.logout = logout;
function generateRefreshToken() {
    return crypto_1.default.randomBytes(32).toString('hex');
}
const login = async (req, res) => {
    const { email, password } = req.body;
    if (!email || !password) {
        const msg = 'Missing email or password';
        res.setHeader('X-Login-Error', msg);
        return res.status(400).json({ message: 'Please fill in all fields' });
    }
    try {
        const [rows] = await (0, db_1.query)('SELECT * FROM "user" WHERE email = $1', [email]);
        const user = rows && rows[0];
        if (!user) {
            const msg = 'User not found';
            res.setHeader('X-Login-Error', msg);
            return res.status(404).json({ message: 'User not found!' });
        }
        if (!user.is_verified) {
            const msg = 'User email not verified';
            res.setHeader('X-Login-Error', msg);
            return res.status(401).json({ message: 'Please verify your email before logging in.', token: null });
        }
        // Check if user account is deactivated
        if (user.is_active === 0 || user.is_active === false) {
            const msg = 'User account deactivated';
            res.setHeader('X-Login-Error', msg);
            console.log(formatLog('⚠️', `Login blocked: User ${user.user_id} account deactivated`));
            return res.status(403).json({
                message: 'Your account has been deactivated. Please contact the administrator.',
                token: null
            });
        }
        // Check if user account is deleted (soft delete)
        if (user.deleted_at !== null) {
            const msg = 'User account deleted';
            res.setHeader('X-Login-Error', msg);
            console.log(formatLog('⚠️', `Login blocked: User ${user.user_id} account deleted on ${user.deleted_at}`));
            return res.status(410).json({
                message: 'Your account has been deleted. Contact administrator to restore within 30 days.',
                token: null
            });
        }
        const isPasswordValid = await bcrypt_1.default.compare(password, user.password);
        if (!isPasswordValid) {
            const msg = 'Invalid credentials';
            res.setHeader('X-Login-Error', msg);
            return res.status(401).json({ message: 'Incorrect password!', token: null });
        }
        // CRITICAL: User MUST have device_id assigned - this happens during email verification
        if (!user.device_id) {
            console.error(formatLog('❌', 'Account device not assigned'));
            return res.status(403).json({
                message: 'Your account is not properly registered. Please contact support or re-register.',
                token: null
            });
        }
        // Fetch device serial number
        let deviceSerial = null;
        let deviceId = null;
        if (user.device_id) {
            deviceId = user.device_id;
            try {
                const deviceResult = await (0, db_1.query)('SELECT serial_number, device_id FROM device WHERE device_id = $1', [user.device_id]);
                const deviceRows = deviceResult[0];
                if (deviceRows && deviceRows.length > 0) {
                    deviceSerial = deviceRows[0].serial_number;
                    const deviceTime = new Date().toLocaleString('en-US', {
                        year: 'numeric', month: '2-digit', day: '2-digit',
                        hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                    });
                    console.log(formatLog('✓', 'Device verified and loaded'));
                }
            }
            catch (deviceErr) {
                const errorTime = new Date().toLocaleString('en-US', {
                    year: 'numeric', month: '2-digit', day: '2-digit',
                    hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
                });
                console.error(formatLog('❌', 'Device verification failed'));
            }
        }
        else {
            // User must have completed registration and email verification to have a device_id
            // Do NOT assign a default device - this was causing the GL001 bug
            const warningTime = new Date().toLocaleString('en-US', {
                year: 'numeric', month: '2-digit', day: '2-digit',
                hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false
            });
            console.warn(`${warningTime} [WARN]: ⚠️ [server]: User account incomplete - device not configured`);
        }
        const token = jsonwebtoken_1.default.sign({
            userId: user.user_id,
            email: user.email,
            userType: user.user_type || 'caregiver',
            isSystemAdmin: user.is_system_admin || 0
        }, process.env.JWT_SECRET || 'your_secret_key', { expiresIn: '10m' });
        const refreshToken = generateRefreshToken();
        await (0, db_1.query)('UPDATE "user" SET refresh_token = $1 WHERE user_id = $2', [refreshToken, user.user_id]);
        const hashedRefresh = hashRefreshToken(refreshToken);
        await (0, redisHelpers_1.setSession)(`refresh:${hashedRefresh}`, String(user.user_id), 30 * 24 * 60 * 60); // 30 days
        res.setHeader('X-Login-Info', '[server] Login successful');
        // Log user activity
        await (0, userActivityLogger_1.logUserActivity)(user.user_id, 'login', { email, timestamp: new Date().toISOString() }, req.app);
        return res.status(200).json({
            message: 'Login successful!',
            token,
            refreshToken,
            deviceSerial,
            deviceId,
            userId: user.user_id,
            userType: user.user_type || 'caregiver',
            isSystemAdmin: user.is_system_admin || 0
        });
    }
    catch (error) {
        const isDbConnError = error?.code === 'ETIMEDOUT' || error?.code === 'ECONNREFUSED' || error?.message?.includes('Database connection failed');
        if (isDbConnError) {
            return res.status(503).json({ message: 'Service temporarily unavailable. Please try again later.' });
        }
        return res.status(500).json({ message: 'Server error. Please try again.' });
    }
};
exports.login = login;
const handleRefreshToken = async (req, res) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(400).json({ message: 'Missing refresh token' });
    }
    try {
        const hashedRefresh = hashRefreshToken(refreshToken);
        const userId = await (0, redisHelpers_1.getSession)(`refresh:${hashedRefresh}`);
        if (!userId) {
            return res.status(401).json({ message: 'Invalid or expired refresh token' });
        }
        const [rows] = await (0, db_1.query)('SELECT * FROM "user" WHERE user_id = $1', [userId]);
        const user = rows && rows[0];
        if (!user) {
            return res.status(401).json({ message: 'User not found for refresh token' });
        }
        const newRefreshToken = generateRefreshToken();
        await (0, db_1.query)('UPDATE "user" SET refresh_token = $1 WHERE user_id = $2', [newRefreshToken, user.user_id]);
        const newHashedRefresh = hashRefreshToken(newRefreshToken);
        await (0, redisHelpers_1.setSession)(`refresh:${newHashedRefresh}`, String(user.user_id), 30 * 24 * 60 * 60); // 30 days
        await (0, redisHelpers_1.setSession)(`refresh:${hashedRefresh}`, '', 1);
        const token = jsonwebtoken_1.default.sign({
            userId: user.user_id,
            email: user.email,
            userType: user.user_type || 'caregiver',
            isSystemAdmin: user.is_system_admin || 0
        }, process.env.JWT_SECRET || 'your_secret_key', { expiresIn: '10m' });
        return res.status(200).json({ token, refreshToken: newRefreshToken });
    }
    catch (error) {
        return res.status(500).json({ message: 'Database error occurred', error });
    }
};
exports.handleRefreshToken = handleRefreshToken;
const register = async (req, res) => {
    const { firstName, lastName, fullName, email, phone_number, impairment_level, password, relationship, blind_full_name, blind_age, blind_phone_number, serial_number } = req.body;
    const name = `${firstName} ${lastName}`.trim();
    console.log(formatLog('🔐', 'Registration request received'));
    if (!firstName || !lastName || !email || !phone_number || !impairment_level || !password || !blind_full_name || !blind_age || !serial_number) {
        return res.status(400).json({ message: 'Please fill in all required fields' });
    }
    // Email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const normalizedEmail = email.trim().toLowerCase();
    if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({ message: 'Invalid email format.' });
    }
    // Serial number format validation: Must be GL001 to GL050 (50 devices only)
    const serialRegex = /^GL(\d{3})$/;
    const serialMatch = serial_number.toUpperCase().match(serialRegex);
    if (!serialMatch) {
        return res.status(400).json({ message: 'Invalid device serial format. Must be GL001 to GL050.' });
    }
    const serialNum = parseInt(serialMatch[1], 10);
    if (serialNum < 1 || serialNum > 50) {
        return res.status(400).json({ message: 'Device serial must be between GL001 and GL050. Only 50 devices available.' });
    }
    try {
        // Check if email is already registered (verified users only)
        const [emailRows] = await (0, db_1.query)('SELECT user_id, is_verified FROM "user" WHERE email = $1', [normalizedEmail]);
        if (emailRows && emailRows.length > 0) {
            const existingUser = emailRows[0];
            if (existingUser.is_verified) {
                return res.status(409).json({ message: 'An account with this email already exists.' });
            }
        }
        // Check if serial number exists in database
        const [deviceRows] = await (0, db_1.query)('SELECT device_id, is_active FROM device WHERE serial_number = $1', [serial_number]);
        if (!deviceRows || deviceRows.length === 0) {
            return res.status(404).json({ message: `Device with serial number ${serial_number} does not exist in the system.` });
        }
        // CRITICAL: Check if device is activated by super admin
        const deviceData = deviceRows[0];
        if (!deviceData.is_active) {
            return res.status(403).json({ message: 'This device has not been activated yet. Please contact the administrator to activate your device.' });
        }
        // Check if serial number is already in use by a verified user
        const deviceId = deviceData.device_id;
        const [userRows] = await (0, db_1.query)('SELECT user_id FROM "user" WHERE device_id = $1 AND is_verified = TRUE', [deviceId]);
        if (userRows && userRows.length > 0) {
            return res.status(409).json({ message: 'This device serial number is already in use by another account.' });
        }
        // Check if there's already a pending registration for this email (within 24 hours)
        let verificationCode;
        let isDuplicateAttempt = false;
        let existingRegistrationData = await (0, redisHelpers_1.getSession)(`registration:${normalizedEmail}`);
        if (existingRegistrationData) {
            // Registration already pending - reuse the same verification code
            const existingData = JSON.parse(existingRegistrationData);
            verificationCode = existingData.verification_code;
            isDuplicateAttempt = true;
        }
        else {
            // New registration - generate new code
            verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        }
        const hashedPassword = await bcrypt_1.default.hash(password, 10);
        // Store registration data in Redis temporarily (24 hours expiration)
        const registrationData = {
            firstName,
            lastName,
            email: normalizedEmail,
            phone_number,
            impairment_level,
            password: hashedPassword,
            relationship,
            blind_full_name,
            blind_age,
            blind_phone_number,
            serial_number,
            verification_code: verificationCode
        };
        // Store in Redis with email as key, expires in 86400 seconds (24 hours)
        await (0, redisHelpers_1.setSession)(`registration:${normalizedEmail}`, JSON.stringify(registrationData), 86400);
        // Send verification email completely asynchronously in background
        // Queue email send for next event loop iteration to not block response
        setImmediate(() => {
            (0, email_1.sendResetEmail)(normalizedEmail, verificationCode)
                .then(() => console.log(formatLog('✓', 'Verification email sent')))
                .catch((err) => {
                console.error(formatLog('⚠️', 'Verification email send failed'));
                // Still log it but don't block the registration response
            });
        });
        const response = {
            message: 'Registration initiated. Please check your email for the verification code.',
            serial_number
        };
        // Development Only: Include verification code in response for local testing
        if (process.env.NODE_ENV === 'development') {
            response.verificationCode = verificationCode;
        }
        return res.status(201).json(response);
    }
    catch (error) {
        console.error(formatLog('❌', 'Registration processing failed'));
        return res.status(500).json({
            message: 'Registration failed. Please try again.',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.register = register;
const verifyEmail = async (req, res) => {
    const { email, code, serial_number } = req.body;
    const normalizedEmail = email.trim().toLowerCase();
    console.log(formatLog('✉️', 'Email verification requested'));
    if (!normalizedEmail || !code || !serial_number) {
        return res.status(400).json({ message: 'Please provide email, code, and serial number.' });
    }
    try {
        // Get registration data from Redis
        const registrationData = await (0, redisHelpers_1.getSession)(`registration:${normalizedEmail}`);
        if (!registrationData) {
            return res.status(400).json({ message: 'Registration session expired. Please register again.' });
        }
        const data = JSON.parse(registrationData);
        // Verify the code matches
        if (data.verification_code !== code) {
            return res.status(400).json({ message: 'Invalid verification code.' });
        }
        // Code is valid - now create or update the user in database
        const name = `${data.firstName} ${data.lastName}`.trim();
        // Use INSERT ... ON CONFLICT to handle duplicate email entries (previous incomplete registrations)
        const insertResult = await (0, db_1.query)(`INSERT INTO "user" (name, first_name, last_name, email, phone_number, impairment_level, password, is_verified, verification_code, relationship, blind_full_name, blind_age, blind_phone_number, terms_accepted_at, privacy_accepted_at) 
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
             ON CONFLICT (email) DO UPDATE SET
               name = EXCLUDED.name,
               first_name = EXCLUDED.first_name,
               last_name = EXCLUDED.last_name,
               phone_number = EXCLUDED.phone_number,
               impairment_level = EXCLUDED.impairment_level,
               password = EXCLUDED.password,
               is_verified = true,
               verification_code = EXCLUDED.verification_code,
               relationship = EXCLUDED.relationship,
               blind_full_name = EXCLUDED.blind_full_name,
               blind_age = EXCLUDED.blind_age,
               blind_phone_number = EXCLUDED.blind_phone_number,
               terms_accepted_at = NOW(),
               privacy_accepted_at = NOW()
             RETURNING user_id`, [
            name ?? null,
            data.firstName ?? null,
            data.lastName ?? null,
            normalizedEmail ?? null,
            data.phone_number ?? null,
            data.impairment_level ?? null,
            data.password ?? null,
            true,
            code ?? null,
            data.relationship ?? null,
            data.blind_full_name ?? null,
            data.blind_age ?? null,
            data.blind_phone_number ?? null,
            new Date(),
            new Date()
        ]);
        // insertResult is [rows, metadata] tuple from PostgreSQL query wrapper
        const rows = insertResult[0] || [];
        const userId = rows[0]?.user_id;
        if (!userId) {
            console.error(formatLog('❌', 'User creation failed'));
            return res.status(500).json({ message: 'Failed to create user account' });
        }
        console.log(formatLog('✓', 'User account created'));
        // Register the device after user creation
        // CRITICAL: Verify device is still available (double-check from registration phase)
        const [existingDeviceRows] = await (0, db_1.query)('SELECT device_id FROM device WHERE serial_number = $1', [serial_number]);
        let deviceId;
        if (existingDeviceRows && existingDeviceRows.length > 0) {
            deviceId = existingDeviceRows[0].device_id;
            console.log(formatLog('📑', 'Device found'));
            // Check if this device is already assigned to another verified user
            const [existingUsers] = await (0, db_1.query)('SELECT user_id, email FROM "user" WHERE device_id = $1 AND is_verified = TRUE AND user_id != $2', [deviceId, userId]);
            if (existingUsers && existingUsers.length > 0) {
                console.error(formatLog('❌', 'Device already in use by another user'));
                // Delete the user we just created since the device is taken
                await (0, db_1.query)('DELETE FROM "user" WHERE user_id = $1', [userId]);
                console.error(formatLog('❌', 'Verification failed: Device conflict'));
                return res.status(409).json({
                    message: 'Device serial is already assigned to another account. Please use a different device.',
                    error: 'DEVICE_IN_USE'
                });
            }
        }
        else {
            const [deviceRows] = await (0, db_1.query)('INSERT INTO device (serial_number) VALUES ($1) RETURNING device_id', [serial_number]);
            deviceId = deviceRows?.[0]?.device_id;
            console.log(formatLog('✓', 'Device created'));
        }
        // Associate device with user
        const updateResult = await (0, db_1.query)('UPDATE "user" SET device_id = $1 WHERE user_id = $2', [deviceId, userId]);
        // Check if update was successful - updateResult is [rows, metadata] tuple
        const metadata = updateResult[1];
        if (!metadata || metadata.rowCount === 0) {
            console.error(formatLog('❌', 'Failed to link device to user'));
            return res.status(500).json({ message: 'Failed to link device to user account' });
        }
        console.log(formatLog('✓', 'User linked to device'));
        // Delete registration data from Redis
        await (0, redisHelpers_1.deleteSession)(`registration:${normalizedEmail}`);
        // Log user activity
        await (0, userActivityLogger_1.logUserActivity)(userId, 'register', { email: normalizedEmail, device_serial: serial_number, timestamp: new Date().toISOString() }, req.app);
        await (0, userActivityLogger_1.logUserActivity)(userId, 'verifyEmail', { email: normalizedEmail, timestamp: new Date().toISOString() }, req.app);
        return res.status(200).json({ message: 'Email verified successfully. Account created.' });
    }
    catch (error) {
        console.error(formatLog('❌', 'Email verification failed'));
        console.error('Error details:', error instanceof Error ? error.message : error);
        // Check if this is a duplicate entry error (device already assigned)
        const errorMsg = error instanceof Error ? error.message : String(error);
        if (errorMsg.includes('Duplicate entry')) {
            console.error(formatLog('❌', 'Device conflict detected'));
            return res.status(409).json({
                message: 'Device serial is already in use. Please try with a different device.',
                error: 'DEVICE_CONFLICT'
            });
        }
        return res.status(500).json({
            message: 'Verification failed. Please try again.',
            error: process.env.NODE_ENV === 'development' ? errorMsg : undefined
        });
    }
};
exports.verifyEmail = verifyEmail;
function hashToken(token) {
    return crypto_1.default.createHash('sha256').update(token).digest('hex');
}
const forgotPassword = async (req, res) => {
    const { email } = req.body;
    if (!email || typeof email !== 'string' || email.trim() === '') {
        console.error(formatLog('⚠️', 'Email not provided'));
        return res.status(400).json({ message: 'If your email exists, you will receive a reset link.' });
    }
    try {
        const [rows] = await (0, db_1.query)('SELECT * FROM "user" WHERE email = $1', [email.trim()]);
        const user = rows && rows[0];
        if (!user) {
            return res.status(200).json({ message: 'If your email exists, you will receive a reset link.' });
        }
        const rawToken = crypto_1.default.randomBytes(32).toString('hex');
        const hashedToken = hashToken(rawToken) ?? null;
        const expires = new Date(Date.now() + 15 * 60 * 1000) ?? null; // 15 min
        const userId = user.user_id ?? null;
        if (hashedToken === undefined || expires === undefined || userId === undefined) {
            return res.status(500).json({ message: 'Internal error: missing parameters for password reset.' });
        }
        await (0, db_1.query)('UPDATE "user" SET reset_token = $1, reset_token_expires = $2 WHERE user_id = $3', [hashedToken, expires, userId]);
        // Log user activity
        if (user && user.user_id) {
            await (0, userActivityLogger_1.logUserActivity)(user.user_id, 'forgotPassword', { email: email.trim(), timestamp: new Date().toISOString() }, req.app);
        }
        await (0, email_1.sendResetEmail)(email, rawToken, 'reset');
        return res.status(200).json({ message: 'If your email exists, you will receive a reset link.' });
    }
    catch (error) {
        console.error(formatLog('❌', 'Password reset failed'));
        return res.status(500).json({ message: 'Database error occurred', error });
    }
};
exports.forgotPassword = forgotPassword;
const resetPassword = async (req, res) => {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) {
        return res.status(400).json({ message: 'Missing token or new password' });
    }
    try {
        const hashedToken = hashToken(resetToken);
        const [rows] = await (0, db_1.query)('SELECT * FROM "user" WHERE reset_token = $1', [hashedToken]);
        const user = rows && rows[0];
        if (!user || !user.reset_token_expires || new Date(user.reset_token_expires) < new Date()) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }
        const hashedPassword = await bcrypt_1.default.hash(newPassword, 10);
        await (0, db_1.query)('UPDATE "user" SET password = $1, password_changed_at = NOW(), reset_token = NULL, reset_token_expires = NULL WHERE user_id = $2', [hashedPassword, user.user_id]);
        // Log user activity
        await (0, userActivityLogger_1.logUserActivity)(user.user_id, 'resetPassword', { timestamp: new Date().toISOString() }, req.app);
        return res.status(200).json({ message: 'Password reset successful!' });
    }
    catch (error) {
        return res.status(400).json({ message: 'Invalid or expired token', error });
    }
};
exports.resetPassword = resetPassword;
// TEST ENDPOINT: Get verification code for testing (development only)
const getTestVerificationCode = async (req, res) => {
    // Only allow in development mode
    if (process.env.NODE_ENV === 'production') {
        return res.status(403).json({ message: 'This endpoint is not available in production' });
    }
    const { email } = req.query;
    if (!email || typeof email !== 'string') {
        return res.status(400).json({ message: 'Email query parameter is required' });
    }
    try {
        const normalizedEmail = email.trim().toLowerCase();
        console.log(formatLog('🔍', 'Verification code lookup'));
        // Get registration data from Redis
        const registrationData = await (0, redisHelpers_1.getSession)(`registration:${normalizedEmail}`);
        if (!registrationData) {
            return res.status(404).json({
                message: 'No pending registration found for this email',
                email: normalizedEmail
            });
        }
        const data = JSON.parse(registrationData);
        console.log(formatLog('✓', 'Verification code retrieved'));
        return res.status(200).json({
            message: 'Verification code retrieved (TEST MODE ONLY)',
            email: normalizedEmail,
            verification_code: data.verification_code,
            expires_in_hours: 24
        });
    }
    catch (error) {
        console.error(formatLog('❌', 'Verification code lookup failed'));
        return res.status(500).json({
            message: 'Error retrieving verification code',
            error: error instanceof Error ? error.message : String(error)
        });
    }
};
exports.getTestVerificationCode = getTestVerificationCode;

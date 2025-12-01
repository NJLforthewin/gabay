
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/authMiddleware';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { query } from '../utils/db';
import { sendResetEmail } from '../utils/email';
import { blacklistToken, setSession, getSession } from '../utils/redisHelpers';

export const checkEmail = async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ valid: false, message: 'Email is required.' });
    try {
        const result = await query('SELECT user_id FROM user WHERE email = ?', [email]);
        const exists = Array.isArray(result.rows) && result.rows.length > 0;
        if (exists) {
            return res.json({ valid: false, message: 'Email is already registered.' });
        }
        return res.json({ valid: true, message: 'Email is available.' });
    } catch (error) {
        return res.status(500).json({ valid: false, message: 'Database error.', error });
    }
};

export const checkPhone = async (req: Request, res: Response) => {
    const { phone_number } = req.body;
    if (!phone_number) return res.status(400).json({ valid: false, message: 'Phone number is required.' });
    try {
        const result = await query('SELECT user_id FROM user WHERE phone_number = ?', [phone_number]);
        const exists = Array.isArray(result.rows) && result.rows.length > 0;
        if (exists) {
            return res.json({ valid: false, message: 'Phone number is already registered.' });
        }
        return res.json({ valid: true, message: 'Phone number is available.' });
    } catch (error) {
        return res.status(500).json({ valid: false, message: 'Database error.', error });
    }
};

export const checkSerial = async (req: Request, res: Response) => {
    const { serial_number } = req.body;
    if (!serial_number) return res.status(400).json({ valid: false, message: 'Serial number is required.' });
    try {
        const deviceRes = await query('SELECT device_id FROM device WHERE serial_number = ?', [serial_number]);
        const deviceRows = Array.isArray(deviceRes.rows) ? deviceRes.rows : [];
        if (deviceRows.length > 0) {
            const deviceId = (deviceRows[0] as any).device_id;
            const userRes = await query('SELECT user_id FROM user WHERE device_id = ?', [deviceId]);
            const userRows = Array.isArray(userRes.rows) ? userRes.rows : [];
            if (userRows.length > 0) {
                return res.json({ valid: false, message: 'Device serial number is already assigned.' });
            }
            return res.json({ valid: true, message: 'Device serial number is available.' });
        }
        return res.json({ valid: true, message: 'Device serial number is available.' });
    } catch (error) {
        return res.status(500).json({ valid: false, message: 'Database error.', error });
    }
};

export const changePassword = async (req: AuthRequest, res: Response) => {
    const userId = req.user?.userId;
    const { currentPassword, newPassword } = req.body;
    console.log('[changePassword] userId:', userId);
    console.log('[changePassword] req.body:', req.body);
    if (!userId || !currentPassword || !newPassword) {
        console.warn('[changePassword] Missing required fields:', { userId, currentPassword, newPassword });
        return res.status(400).json({ message: 'Missing required fields' });
    }
    try {
        const result = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
        const rows = Array.isArray(result.rows) ? result.rows : [];
        const user = rows[0] as any;
        if (!user) {
            return res.status(404).json({ message: 'User not found' });
        }
        const isPasswordValid = await bcrypt.compare(currentPassword, user.password);
        if (!isPasswordValid) {
            return res.status(401).json({ message: 'Current password is incorrect' });
        }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await query('UPDATE user SET password = ?, password_changed_at = NOW() WHERE user_id = ?', [hashedPassword, userId]);
    return res.status(200).json({ message: 'Password changed successfully!' });
    } catch (error) {
        return res.status(500).json({ message: 'Database error', error });
    }
};

function hashRefreshToken(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

export const logout = async (req: Request, res: Response) => {
    const rawAuthHeader = req.headers['authorization'];
    const token = rawAuthHeader?.split(' ')[1];
    const { refreshToken } = req.body;
    if (!token) {
        return res.status(400).json({ message: 'No token provided for logout.' });
    }
    try {
        await blacklistToken(token, process.env.JWT_SECRET || 'your_secret_key');
        if (refreshToken) {
            const hashedRefresh = hashRefreshToken(refreshToken);
            await setSession(`refresh:${hashedRefresh}`, '', 1); 
        }
        return res.status(200).json({ message: 'Logout successful! Token and refresh token blacklisted.' });
    } catch (err) {
        console.error('[LOGOUT] Error blacklisting token:', err);
        return res.status(500).json({ message: 'Logout failed. Could not blacklist token.', error: err });
    }
};


function generateRefreshToken() {
    return crypto.randomBytes(32).toString('hex');
}


export const login = async (req: Request, res: Response) => {
    const { email, password } = req.body;
    console.log('[LOGIN] Request received:', { email });
    if (!email || !password) {
        const msg = '[LOGIN] Missing email or password';
        console.warn(msg);
        res.setHeader('X-Login-Error', msg);
        return res.status(400).json({ message: 'Please fill in all fields' });
    }
    try {
        const result = await query('SELECT * FROM user WHERE email = ?', [email]);
        const rows = Array.isArray(result.rows) ? result.rows : [];
        console.log('[LOGIN] DB user lookup result:', rows);
        const user = rows[0] as any;
            if (!user) {
            const msg = '[LOGIN] User not found for email: ' + email;
            console.warn(msg);
            res.setHeader('X-Login-Error', msg);
            return res.status(404).json({ message: 'User not found!' });
        }
        if (!user.is_verified) {
            const msg = '[LOGIN] User not verified: ' + email;
            console.warn(msg);
            res.setHeader('X-Login-Error', msg);
            return res.status(401).json({ message: 'Please verify your email before logging in.', token: null });
        }
        const isPasswordValid = await bcrypt.compare(password, user.password);
        console.log('[LOGIN] Password valid:', isPasswordValid);
        if (!isPasswordValid) {
            const msg = '[LOGIN] Incorrect password for email: ' + email;
            console.warn(msg);
            res.setHeader('X-Login-Error', msg);
            return res.status(401).json({ message: 'Incorrect password!', token: null });
        }
        
        // Fetch device serial number
        let deviceSerial = null;
        let deviceId = null;
        if (user.device_id) {
            deviceId = user.device_id;
            try {
                const deviceRes = await query('SELECT serial_number, device_id FROM device WHERE device_id = ?', [user.device_id]);
                const deviceRows = Array.isArray(deviceRes.rows) ? deviceRes.rows : [];
                if (deviceRows.length > 0) {
                    deviceSerial = (deviceRows[0] as any).serial_number;
                }
            } catch (deviceErr) {
                console.error('[LOGIN] Error fetching device:', deviceErr);
            }
        } else {
            // Fallback: try to get any active device from the device table
            try {
                const deviceRes = await query('SELECT device_id, serial_number FROM device WHERE is_active = 1 LIMIT 1', []);
                const deviceRows = Array.isArray(deviceRes.rows) ? deviceRes.rows : [];
                if (deviceRows.length > 0) {
                    deviceId = deviceRows[0].device_id;
                    deviceSerial = (deviceRows[0] as any).serial_number;
                    // Update user's device_id in database
                    await query('UPDATE user SET device_id = ? WHERE user_id = ?', [deviceId, user.user_id]);
                }
            } catch (fallbackErr) {
                console.error('[LOGIN] Error in fallback device lookup:', fallbackErr);
            }
        }
        
        const token = jwt.sign({ userId: user.user_id, email: user.email }, process.env.JWT_SECRET || 'your_secret_key', { expiresIn: '10m' });
        const refreshToken = generateRefreshToken();
        await query('UPDATE user SET refresh_token = ? WHERE user_id = ?', [refreshToken, user.user_id]);
        const hashedRefresh = hashRefreshToken(refreshToken);
        await setSession(`refresh:${hashedRefresh}`, String(user.user_id), 30 * 24 * 60 * 60); // 30 days
        res.setHeader('X-Login-Info', '[LOGIN] JWT token generated');
        return res.status(200).json({ 
            message: 'Login successful!', 
            token, 
            refreshToken, 
            deviceSerial, 
            deviceId,
            userId: user.user_id 
        });
    } catch (error) {
        console.error('[LOGIN] Error:', error);
        return res.status(500).json({ message: 'Database error occurred', error });
    }
};


export const handleRefreshToken = async (req: Request, res: Response) => {
    const { refreshToken } = req.body;
    if (!refreshToken) {
        return res.status(400).json({ message: 'Missing refresh token' });
    }
    try {
        const hashedRefresh = hashRefreshToken(refreshToken);
        const userId = await getSession(`refresh:${hashedRefresh}`);
        if (!userId) {
            return res.status(401).json({ message: 'Invalid or expired refresh token' });
        }
        const { rows } = await query('SELECT * FROM user WHERE user_id = ?', [userId]);
        const user = Array.isArray(rows) ? rows[0] as any : undefined;
        if (!user) {
            return res.status(401).json({ message: 'User not found for refresh token' });
        }
        const newRefreshToken = generateRefreshToken();
        await query('UPDATE user SET refresh_token = ? WHERE user_id = ?', [newRefreshToken, user.user_id]);
        const newHashedRefresh = hashRefreshToken(newRefreshToken);
        await setSession(`refresh:${newHashedRefresh}`, String(user.user_id), 30 * 24 * 60 * 60); // 30 days
        await setSession(`refresh:${hashedRefresh}`, '', 1);
        const token = jwt.sign({ userId: user.user_id, email: user.email }, process.env.JWT_SECRET || 'your_secret_key', { expiresIn: '10m' });
        return res.status(200).json({ token, refreshToken: newRefreshToken });
    } catch (error) {
        return res.status(500).json({ message: 'Database error occurred', error });
    }
};

export const register = async (req: Request, res: Response) => {
    const {
        firstName,
        lastName,
        fullName,
        email,
        phone_number,
        impairment_level,
        password,
        relationship,
        blind_full_name,
        blind_age,
        blind_phone_number,
        serial_number
    } = req.body;
    const name = `${firstName} ${lastName}`.trim();
    if (!firstName || !lastName || !email || !phone_number || !impairment_level || !password || !blind_full_name || !blind_age || !serial_number) {
        return res.status(400).json({ message: 'Please fill in all required fields' });
    }
    try {
        const deviceRes = await query('SELECT device_id FROM device WHERE serial_number = ?', [serial_number]);
        const deviceRows = Array.isArray(deviceRes.rows) ? (deviceRes.rows as any[]) : [];
        let device_id;
        if (deviceRows.length > 0) {
            const deviceId = deviceRows[0].device_id;
            const userRes = await query('SELECT user_id FROM user WHERE device_id = ?', [deviceId]);
            const userRows = Array.isArray(userRes.rows) ? (userRes.rows as any[]) : [];
            if (userRows.length > 0) {
                return res.status(409).json({ message: 'Device serial number is already assigned to another user. Please use a different device.' });
            }
            device_id = deviceId;
        } else {
            const deviceResult: any = await query('INSERT INTO device (serial_number, is_active) VALUES (?, ?)', [serial_number, 1]);
            device_id = deviceResult.insertId;
        }

        const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
        const hashedPassword = await bcrypt.hash(password, 10);
        await query(
            'INSERT INTO user (name, first_name, last_name, email, phone_number, impairment_level, device_id, password, is_verified, verification_code, relationship, blind_full_name, blind_age, blind_phone_number, terms_accepted_at, privacy_accepted_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
                name ?? null,
                firstName ?? null,
                lastName ?? null,
                email ?? null,
                phone_number ?? null,
                impairment_level ?? null,
                device_id ?? null,
                hashedPassword ?? null,
                false,
                verificationCode ?? null,
                relationship ?? null,
                blind_full_name ?? null,
                blind_age ?? null,
                blind_phone_number ?? null,
                new Date(),
                new Date()  
            ]
        );
        const previewUrl = await sendResetEmail(email, verificationCode);
        return res.status(201).json({ message: 'Registration initiated. Please check your email for the verification code.', serial_number, device_id, previewUrl });
    } catch (error) {
        console.error('Registration error:', error);
        return res.status(500).json({ message: 'Database error occurred', error });
    }
};
export const verifyEmail = async (req: Request, res: Response) => {
    const { email, code } = req.body;
    if (!email || !code) {
        return res.status(400).json({ message: 'Missing email or code' });
    }
    try {
    const result = await query('SELECT * FROM user WHERE email = ?', [email]);
    const rows = Array.isArray(result.rows) ? result.rows : [];
    const user = rows[0] as any;
        if (!user) {
            return res.status(404).json({ message: 'User not found!' });
        }
        if (user.is_verified) {
            return res.status(400).json({ message: 'User already verified' });
        }
        if (user.verification_code !== code) {
            return res.status(400).json({ message: 'Invalid verification code' });
        }
    await query('UPDATE user SET is_verified = ?, verification_code = NULL WHERE email = ?', [true, email]);
        return res.status(200).json({ message: 'Email verified successfully!' });
    } catch (error) {
        return res.status(500).json({ message: 'Database error occurred', error });
    }
};

function hashToken(token: string) {
    return crypto.createHash('sha256').update(token).digest('hex');
}

export const forgotPassword = async (req: Request, res: Response) => {
    const { email } = req.body;
    if (!email || typeof email !== 'string' || email.trim() === '') {
        console.error('Forgot password error: Missing or invalid email');
        return res.status(400).json({ message: 'If your email exists, you will receive a reset link.' });
    }
    try {
        const result = await query('SELECT * FROM user WHERE email = ?', [email.trim()]);
        const rows = Array.isArray(result.rows) ? result.rows : [];
        const user = rows[0] as any;
        if (!user) {
            console.warn(`Forgot password: No user found for email ${email}`);
            return res.status(200).json({ message: 'If your email exists, you will receive a reset link.' });
        }
        const rawToken = crypto.randomBytes(32).toString('hex');
        const hashedToken = hashToken(rawToken) ?? null;
        const expires = new Date(Date.now() + 15 * 60 * 1000) ?? null; // 15 min
        const userId = user.user_id ?? null;
        if (hashedToken === undefined || expires === undefined || userId === undefined) {
            console.error('Forgot password: One or more parameters for DB update are undefined', {
                hashedToken, expires, userId
            });
            return res.status(500).json({ message: 'Internal error: missing parameters for password reset.' });
        }
        await query('UPDATE user SET reset_token = ?, reset_token_expires = ? WHERE user_id = ?', [hashedToken, expires, userId]);
    const previewUrl = await sendResetEmail(email, rawToken, 'reset');
        return res.status(200).json({ message: 'If your email exists, you will receive a reset link.', previewUrl });
    } catch (error) {
        console.error('Forgot password DB error:', error);
        return res.status(500).json({ message: 'Database error occurred', error });
    }
};

export const resetPassword = async (req: Request, res: Response) => {
    const { resetToken, newPassword } = req.body;
    if (!resetToken || !newPassword) {
        return res.status(400).json({ message: 'Missing token or new password' });
    }
    try {
        const hashedToken = hashToken(resetToken);
        const result = await query('SELECT * FROM user WHERE reset_token = ?', [hashedToken]);
        const rows = Array.isArray(result.rows) ? result.rows : [];
        const user = rows[0] as any;
        if (!user || !user.reset_token_expires || new Date(user.reset_token_expires) < new Date()) {
            return res.status(400).json({ message: 'Invalid or expired token' });
        }
        const hashedPassword = await bcrypt.hash(newPassword, 10);
    await query('UPDATE user SET password = ?, reset_token = NULL, reset_token_expires = NULL WHERE user_id = ?', [hashedPassword, user.user_id]);
        return res.status(200).json({ message: 'Password reset successful!' });
    } catch (error) {
        return res.status(400).json({ message: 'Invalid or expired token', error });
    }
}
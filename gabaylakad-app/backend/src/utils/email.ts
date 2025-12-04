import nodemailer from 'nodemailer';
import { emailConfig } from './email.config';

// Helper function to add timeout to promises
function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
    return Promise.race([
        promise,
        new Promise<T>((_, reject) =>
            setTimeout(() => reject(new Error(`Email operation timed out after ${timeoutMs}ms`)), timeoutMs)
        )
    ]);
}

// Initialize transporter once
let transporter: any = null;

function initializeTransporter() {
    if (transporter) return transporter;
    
    console.log('[EMAIL] Initializing transporter with Gmail config');
    console.log('[EMAIL] Using email user:', process.env.EMAIL_USER || emailConfig.gmail.auth.user);
    
    transporter = nodemailer.createTransport({
        host: emailConfig.gmail.host,
        port: emailConfig.gmail.port,
        secure: emailConfig.gmail.secure,
        auth: {
            user: process.env.EMAIL_USER || emailConfig.gmail.auth.user,
            pass: process.env.EMAIL_PASSWORD || emailConfig.gmail.auth.pass,
        },
        connectionTimeout: 30000,  // Increased to 30 seconds
        socketTimeout: 30000,       // Increased to 30 seconds
        pool: {
            maxConnections: 1,
            maxMessages: 5,
        },
    });
    
    return transporter;
}

export async function sendResetEmail(to: string, verificationCode: string, type: 'register' | 'reset' = 'register') {
    const transporter = initializeTransporter();

    let subject = 'Account Verification';
    let html = `<b>Your verification code is: ${verificationCode}</b>`;
    let text = `Your verification code is: ${verificationCode}`;

    if (type === 'register') {
        subject = 'Verify your GabayLakad Account';
        html = `<p>Thank you for registering your device!</p>
                <p>Your verification code is: <b>${verificationCode}</b></p>`;
        text = `Thank you for registering your device!\nYour verification code is: ${verificationCode}`;
    } else if (type === 'reset') {
        // Password reset link
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const resetPath = process.env.RESET_PASSWORD_PATH || '/reset-password';
        const resetUrl = `${frontendUrl}${resetPath}?email=${encodeURIComponent(to)}&token=${verificationCode}`;
        subject = 'Reset your GabayLakad Password';
        html = `<p>You requested a password reset.</p>
                <p>Your password reset code is: <b>${verificationCode}</b></p>
                <p>Or click the link below to reset your password:</p>
                <a href="${resetUrl}">Reset Password</a>`;
        text = `You requested a password reset.\nYour password reset code is: ${verificationCode}\nOr visit: ${resetUrl}`;
    }

    try {
        console.log('[EMAIL] Attempting to send email to:', to, 'Type:', type);
        
        // Add 30 second timeout to email sending (increased for slow SMTP connections)
        const info = await withTimeout(
            transporter.sendMail({
                from: process.env.EMAIL_USER || emailConfig.gmail.auth.user,
                to,
                subject,
                text,
                html,
            }),
            30000 // 30 second timeout for slow connections
        ) as any;
        
        console.log('[EMAIL] Successfully sent to', to, 'MessageId:', info?.messageId);
        return info?.messageId || 'sent';
    } catch (error) {
        console.error('[EMAIL] FAILED to send email to', to);
        console.error('[EMAIL] Error type:', error instanceof Error ? error.constructor.name : typeof error);
        console.error('[EMAIL] Error message:', error instanceof Error ? error.message : String(error));
        
        // Don't re-throw - let the app continue
        // Email will be retried or user can use resend feature
        console.warn('[EMAIL] Continuing without blocking registration flow');
        return 'sent-pending';
    }
}

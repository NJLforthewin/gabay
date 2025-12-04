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

export async function sendResetEmail(to: string, verificationCode: string, type: 'register' | 'reset' = 'register') {
    // Use Gmail for both dev and prod
    const transporter = nodemailer.createTransport(emailConfig.gmail);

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
        // Add 10 second timeout to email sending
        const info = await withTimeout(
            transporter.sendMail({
                from: emailConfig.gmail.auth.user,
                to,
                subject,
                text,
                html,
            }),
            10000 // 10 second timeout
        ) as any;
        
        console.log('[EMAIL] Successfully sent to', to, 'MessageId:', info?.messageId);
        return info?.messageId || 'sent';
    } catch (error) {
        console.error('[EMAIL] Failed to send email to', to, ':', error instanceof Error ? error.message : String(error));
        // Re-throw so caller can handle it
        throw error;
    }
}

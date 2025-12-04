import nodemailer from 'nodemailer';
import { emailConfig } from './email.config';

export async function sendResetEmail(to: string, verificationCode: string, type: 'register' | 'reset' = 'register') {
    // Use Outlook for both dev and prod
    const transporter = nodemailer.createTransport(emailConfig.outlook);

    let subject = 'Account Verification';
    let html = `<b>Your verification code is: ${verificationCode}</b>`;
    let text = `Your verification code is: ${verificationCode}`;

    if (type === 'register') {
        subject = 'Verify your GabayLakad Account';
        html = `<p>Thank you for registering your device!</p>
                <p>Your verification code is: <b>${verificationCode}</b></p>`;
        text = `Thank you for registering your device!\nYour verification code is: ${verificationCode}`;
        // Log the code only in development mode
        if (process.env.NODE_ENV !== 'production') {
            console.log(`[TEST MODE] Account Verification code for ${to}: ${verificationCode}`);
        }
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

    const info = await transporter.sendMail({
        from: emailConfig.outlook.auth.user,
        to,
        subject,
        text,
        html,
    });

    return info.messageId;
}

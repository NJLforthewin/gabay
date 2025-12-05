"use strict";
// Email configuration - supports both Resend (production) and Ethereal (development)
// For development: Set NODE_ENV=development to use Ethereal
// For production: Set NODE_ENV=production to use Resend
//
// Ethereal (Development):
// - No setup needed, uses test credentials automatically
// - View emails at: https://ethereal.email/messages
//
// Resend (Production):
// - RESEND_API_KEY: Your Resend API key
// - RESEND_FROM_EMAIL: Email address to send from (must be verified domain)
//
// Common:
// - FRONTEND_URL: Used for password reset links
// - RESET_PASSWORD_PATH: Path for password reset (default: /reset-password)
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailConfig = void 0;
exports.emailConfig = {
    // Ethereal (development) - uses nodemailer test account
    ethereal: {
        user: process.env.ETHEREAL_USER || 'test@ethereal.email',
        pass: process.env.ETHEREAL_PASS || 'test-password',
    },
    // Resend (production)
    resend: {
        apiKey: process.env.RESEND_API_KEY || '',
        fromEmail: process.env.RESEND_FROM_EMAIL || 'noreply@gabaylakad.online',
    },
    // Common settings
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    resetPasswordPath: process.env.RESET_PASSWORD_PATH || '/reset-password',
};

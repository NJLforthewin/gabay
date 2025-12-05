"use strict";
// Email configuration for Resend
// No configuration needed - all settings are handled in email.ts
// Environment variables used:
// - RESEND_API_KEY: Your Resend API key
// - RESEND_FROM_EMAIL: Email address to send from (must be verified domain)
// - FRONTEND_URL: Used for password reset links
// - RESET_PASSWORD_PATH: Path for password reset (default: /reset-password)
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailConfig = void 0;
exports.emailConfig = {
    apiKey: process.env.RESEND_API_KEY || '',
    fromEmail: process.env.RESEND_FROM_EMAIL || 'noreply@gabaylakad.online',
    frontendUrl: process.env.FRONTEND_URL || 'http://localhost:3000',
    resetPasswordPath: process.env.RESET_PASSWORD_PATH || '/reset-password',
};

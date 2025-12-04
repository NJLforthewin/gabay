"use strict";
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendResetEmail = void 0;
const resend_1 = require("resend");
// Initialize Resend with API key
const resend = new resend_1.Resend(process.env.RESEND_API_KEY);
if (process.env.RESEND_API_KEY) {
    console.log('[EMAIL] Resend initialized');
}
else {
    console.warn('[EMAIL] WARNING: RESEND_API_KEY not set - emails will fail');
}
function sendResetEmail(to, verificationCode, type = 'register') {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        if (!process.env.RESEND_API_KEY) {
            console.warn('[EMAIL] RESEND_API_KEY not configured - skipping email');
            return 'sent-pending';
        }
        let subject = 'Account Verification';
        let html = `<b>Your verification code is: ${verificationCode}</b>`;
        let text = `Your verification code is: ${verificationCode}`;
        if (type === 'register') {
            subject = 'Verify your GabayLakad Account';
            html = `<p>Thank you for registering your device!</p>
                <p>Your verification code is: <b>${verificationCode}</b></p>
                <p>This code will expire in 24 hours.</p>`;
            text = `Thank you for registering your device!\nYour verification code is: ${verificationCode}\nThis code will expire in 24 hours.`;
        }
        else if (type === 'reset') {
            // Password reset link
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            const resetPath = process.env.RESET_PASSWORD_PATH || '/reset-password';
            const resetUrl = `${frontendUrl}${resetPath}?email=${encodeURIComponent(to)}&token=${verificationCode}`;
            subject = 'Reset your GabayLakad Password';
            html = `<p>You requested a password reset.</p>
                <p>Your password reset code is: <b>${verificationCode}</b></p>
                <p>Or click the link below to reset your password:</p>
                <a href="${resetUrl}">Reset Password</a>
                <p>This link will expire in 24 hours.</p>`;
            text = `You requested a password reset.\nYour password reset code is: ${verificationCode}\nOr visit: ${resetUrl}\nThis link will expire in 24 hours.`;
        }
        let lastError = null;
        const maxRetries = 3;
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`[EMAIL] Attempt ${attempt}/${maxRetries} - Sending email to: ${to} Type: ${type}`);
                const response = yield resend.emails.send({
                    from: process.env.RESEND_FROM_EMAIL || 'noreply@gabaylakad.netlify.app',
                    to,
                    subject,
                    html,
                    text,
                });
                if (response.error) {
                    throw new Error(response.error.message);
                }
                console.log(`[EMAIL] Successfully sent to ${to} on attempt ${attempt}`);
                console.log(`[EMAIL] Resend response ID: ${(_a = response.data) === null || _a === void 0 ? void 0 : _a.id}`);
                return ((_b = response.data) === null || _b === void 0 ? void 0 : _b.id) || 'sent';
            }
            catch (error) {
                lastError = error;
                const errorMsg = error instanceof Error ? error.message : String(error);
                console.error(`[EMAIL] Attempt ${attempt} FAILED: ${errorMsg}`);
                if (attempt < maxRetries) {
                    // Wait before retrying (exponential backoff)
                    const waitTime = Math.pow(2, attempt - 1) * 1000;
                    console.log(`[EMAIL] Retrying in ${waitTime}ms...`);
                    yield new Promise(resolve => setTimeout(resolve, waitTime));
                }
            }
        }
        console.error('[EMAIL] All retry attempts failed');
        console.error('[EMAIL] Final error:', lastError instanceof Error ? lastError.message : String(lastError));
        console.warn('[EMAIL] Continuing without blocking registration flow');
        return 'sent-pending';
    });
}
exports.sendResetEmail = sendResetEmail;

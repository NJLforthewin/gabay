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
const resend = new resend_1.Resend(process.env.RESEND_API_KEY);
function sendResetEmail(to, verificationCode, type = 'register') {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        const fromEmail = process.env.RESEND_FROM_EMAIL || 'noreply@gabaylakad.online';
        let subject = 'Account Verification';
        let html = `<b>Your verification code is: ${verificationCode}</b>`;
        let text = `Your verification code is: ${verificationCode}`;
        if (type === 'register') {
            subject = 'Verify your GabayLakad Account';
            html = `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <h2>Welcome to GabayLakad!</h2>
                <p>Thank you for registering your device.</p>
                <p style="font-size: 16px; margin: 20px 0;">Your verification code is:</p>
                <div style="background-color: #f0f0f0; padding: 15px; border-radius: 5px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 2px;">
                    ${verificationCode}
                </div>
                <p style="margin-top: 20px; color: #666;">This code will expire in 24 hours.</p>
                <p style="margin-top: 30px; font-size: 12px; color: #999;">If you didn't register for this account, you can ignore this email.</p>
            </div>
        `;
            text = `Thank you for registering your device!\nYour verification code is: ${verificationCode}\nThis code will expire in 24 hours.`;
        }
        else if (type === 'reset') {
            // Password reset link
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            const resetPath = process.env.RESET_PASSWORD_PATH || '/reset-password';
            const resetUrl = `${frontendUrl}${resetPath}?email=${encodeURIComponent(to)}&token=${verificationCode}`;
            subject = 'Reset your GabayLakad Password';
            html = `
            <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
                <h2>Password Reset Request</h2>
                <p>You requested a password reset for your GabayLakad account.</p>
                <p style="font-size: 16px; margin: 20px 0;">Your password reset code is:</p>
                <div style="background-color: #f0f0f0; padding: 15px; border-radius: 5px; text-align: center; font-size: 24px; font-weight: bold; letter-spacing: 2px;">
                    ${verificationCode}
                </div>
                <p style="margin-top: 20px;">Or click the button below to reset your password:</p>
                <a href="${resetUrl}" style="display: inline-block; background-color: #007AFF; color: white; padding: 12px 30px; text-decoration: none; border-radius: 5px; margin: 15px 0;">Reset Password</a>
                <p style="margin-top: 20px; color: #666;">This link will expire in 24 hours.</p>
                <p style="margin-top: 30px; font-size: 12px; color: #999;">If you didn't request this reset, you can ignore this email.</p>
            </div>
        `;
            text = `You requested a password reset.\nYour password reset code is: ${verificationCode}\nOr visit: ${resetUrl}\nThis link will expire in 24 hours.`;
        }
        let lastError = null;
        const maxRetries = 3;
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`[EMAIL] Attempt ${attempt}/${maxRetries} - Sending email to: ${to} Type: ${type}`);
                console.log(`[EMAIL] Using Resend API with from: ${fromEmail}`);
                const response = yield resend.emails.send({
                    from: fromEmail,
                    to,
                    subject,
                    html,
                    text,
                });
                if (response.error) {
                    throw new Error(`Resend error: ${response.error.message}`);
                }
                console.log(`[EMAIL] Successfully sent to ${to} on attempt ${attempt}`);
                console.log(`[EMAIL] Response ID: ${(_a = response.data) === null || _a === void 0 ? void 0 : _a.id}`);
                return ((_b = response.data) === null || _b === void 0 ? void 0 : _b.id) || 'sent';
            }
            catch (error) {
                lastError = error;
                const errorMsg = error instanceof Error ? error.message : String(error);
                console.error(`[EMAIL] Attempt ${attempt} FAILED: ${errorMsg}`);
                if (attempt < maxRetries) {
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

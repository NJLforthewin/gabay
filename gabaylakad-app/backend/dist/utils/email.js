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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendResetEmail = void 0;
const nodemailer_1 = __importDefault(require("nodemailer"));
const email_config_1 = require("./email.config");
// Helper function to add timeout to promises
function withTimeout(promise, timeoutMs) {
    return Promise.race([
        promise,
        new Promise((_, reject) => setTimeout(() => reject(new Error(`Email operation timed out after ${timeoutMs}ms`)), timeoutMs))
    ]);
}
// Initialize transporter once
let transporter = null;
function initializeTransporter() {
    if (transporter)
        return transporter;
    console.log('[EMAIL] Initializing transporter with Gmail config');
    console.log('[EMAIL] Using email user:', process.env.EMAIL_USER || email_config_1.emailConfig.gmail.auth.user);
    transporter = nodemailer_1.default.createTransport({
        host: email_config_1.emailConfig.gmail.host,
        port: email_config_1.emailConfig.gmail.port,
        secure: email_config_1.emailConfig.gmail.secure,
        auth: {
            user: process.env.EMAIL_USER || email_config_1.emailConfig.gmail.auth.user,
            pass: process.env.EMAIL_PASSWORD || email_config_1.emailConfig.gmail.auth.pass,
        },
        connectionTimeout: 30000,
        socketTimeout: 30000,
        pool: {
            maxConnections: 1,
            maxMessages: 5,
        },
    });
    return transporter;
}
function sendResetEmail(to, verificationCode, type = 'register') {
    return __awaiter(this, void 0, void 0, function* () {
        const transporter = initializeTransporter();
        let subject = 'Account Verification';
        let html = `<b>Your verification code is: ${verificationCode}</b>`;
        let text = `Your verification code is: ${verificationCode}`;
        if (type === 'register') {
            subject = 'Verify your GabayLakad Account';
            html = `<p>Thank you for registering your device!</p>
                <p>Your verification code is: <b>${verificationCode}</b></p>`;
            text = `Thank you for registering your device!\nYour verification code is: ${verificationCode}`;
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
                <a href="${resetUrl}">Reset Password</a>`;
            text = `You requested a password reset.\nYour password reset code is: ${verificationCode}\nOr visit: ${resetUrl}`;
        }
        try {
            console.log('[EMAIL] Attempting to send email to:', to, 'Type:', type);
            // Add 30 second timeout to email sending (increased for slow SMTP connections)
            const info = yield withTimeout(transporter.sendMail({
                from: process.env.EMAIL_USER || email_config_1.emailConfig.gmail.auth.user,
                to,
                subject,
                text,
                html,
            }), 30000 // 30 second timeout for slow connections
            );
            console.log('[EMAIL] Successfully sent to', to, 'MessageId:', info === null || info === void 0 ? void 0 : info.messageId);
            return (info === null || info === void 0 ? void 0 : info.messageId) || 'sent';
        }
        catch (error) {
            console.error('[EMAIL] FAILED to send email to', to);
            console.error('[EMAIL] Error type:', error instanceof Error ? error.constructor.name : typeof error);
            console.error('[EMAIL] Error message:', error instanceof Error ? error.message : String(error));
            // Don't re-throw - let the app continue
            // Email will be retried or user can use resend feature
            console.warn('[EMAIL] Continuing without blocking registration flow');
            return 'sent-pending';
        }
    });
}
exports.sendResetEmail = sendResetEmail;

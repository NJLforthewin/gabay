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
    console.log('[EMAIL] Initializing transporter');
    console.log('[EMAIL] HOST:', process.env.EMAIL_HOST || 'smtp.gmail.com');
    console.log('[EMAIL] PORT:', process.env.EMAIL_PORT || '465');
    console.log('[EMAIL] USER:', process.env.EMAIL_USER || 'johnchristiansancija0@gmail.com');
    const transportConfig = {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '465'),
        secure: process.env.EMAIL_SECURE === 'true' ? true : true,
        auth: {
            user: process.env.EMAIL_USER || 'johnchristiansancija0@gmail.com',
            pass: process.env.EMAIL_PASSWORD || 'srlnrfsgaajdqspt',
        },
        // Nodemailer native timeouts (in ms)
        connectionTimeout: 10000,
        socketTimeout: 10000,
        greetingTimeout: 10000,
        // Connection pooling
        pool: {
            maxConnections: 1,
            maxMessages: 100,
            rateDelta: 1000,
            rateLimit: 5 // Max 5 messages per second
        }
    };
    console.log('[EMAIL] Transport config:', {
        host: transportConfig.host,
        port: transportConfig.port,
        secure: transportConfig.secure,
    });
    transporter = nodemailer_1.default.createTransport(transportConfig);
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
        let lastError = null;
        const maxRetries = 5; // Increased to 5 retries for flaky connections
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`[EMAIL] Attempt ${attempt}/${maxRetries} - Sending email to: ${to} Type: ${type}`);
                // Use 45 second timeout (Render is very slow)
                const info = yield withTimeout(transporter.sendMail({
                    from: process.env.EMAIL_USER || 'johnchristiansancija0@gmail.com',
                    to,
                    subject,
                    text,
                    html,
                }), 45000 // 45 second timeout per attempt
                );
                console.log(`[EMAIL] Successfully sent to ${to} on attempt ${attempt}, MessageId: ${info === null || info === void 0 ? void 0 : info.messageId}`);
                return (info === null || info === void 0 ? void 0 : info.messageId) || 'sent';
            }
            catch (error) {
                lastError = error;
                const errorMsg = error instanceof Error ? error.message : String(error);
                console.error(`[EMAIL] Attempt ${attempt} FAILED: ${errorMsg}`);
                if (attempt < maxRetries) {
                    // Wait before retrying (exponential backoff: 1s, 2s, 4s, 8s, etc)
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

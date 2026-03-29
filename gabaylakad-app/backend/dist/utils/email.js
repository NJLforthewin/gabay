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
const resend_1 = require("resend");
const nodemailer_1 = __importDefault(require("nodemailer"));
const isProduction = process.env.NODE_ENV === 'production';
let resend = null;
// Lazy initialize Resend only when needed
function getResend() {
    if (!resend) {
        if (!process.env.RESEND_API_KEY) {
            throw new Error('RESEND_API_KEY is not set in environment variables');
        }
        resend = new resend_1.Resend(process.env.RESEND_API_KEY);
    }
    return resend;
}
// Ethereal transporter for development
let etherealTransporter = null;
// Initialize Ethereal transporter for development using credentials from .env.local
function initEtherealTransporter() {
    return __awaiter(this, void 0, void 0, function* () {
        if (etherealTransporter)
            return etherealTransporter;
        try {
            // Use Ethereal credentials from environment variables
            const etherealUser = process.env.EMAIL_USER;
            const etherealPass = process.env.EMAIL_PASSWORD;
            const etherealHost = process.env.EMAIL_HOST;
            const etherealPort = parseInt(process.env.EMAIL_PORT || '587', 10);
            if (!etherealUser || !etherealPass) {
                throw new Error('Ethereal email credentials not configured in .env.local (EMAIL_USER, EMAIL_PASSWORD)');
            }
            etherealTransporter = nodemailer_1.default.createTransport({
                host: etherealHost || 'smtp.ethereal.email',
                port: etherealPort,
                secure: false,
                auth: {
                    user: etherealUser,
                    pass: etherealPass,
                },
            });
            // Verify connection
            yield etherealTransporter.verify();
            console.log('[EMAIL] ✓ Ethereal email account verified');
            console.log(`[EMAIL] Using: ${etherealUser}`);
            console.log('[EMAIL] View test emails at: https://ethereal.email/messages');
            return etherealTransporter;
        }
        catch (error) {
            console.error('[EMAIL] Failed to initialize Ethereal transporter:', error);
            throw error;
        }
    });
}
/**
 * REUSABLE HTML TEMPLATE
 * This function wraps your content in a professional, responsive frame.
 */
const getHtmlTemplate = (title, bodyContent) => {
    // REPLACE THIS URL WITH YOUR OWN IMAGE URL
    const logoUrl = "https://placehold.co/600x200/007AFF/ffffff?text=GABAYLAKAD+IMAGE";
    return `
    <!DOCTYPE html>
    <html>
    <head>
        <meta charset="utf-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
        <style>
            body { margin: 0; padding: 0; background-color: #f4f7f6; font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif; }
            table { border-spacing: 0; }
            td { padding: 0; }
            img { border: 0; }
            .wrapper { width: 100%; table-layout: fixed; background-color: #f4f7f6; padding-bottom: 40px; }
            .main { background-color: #ffffff; margin: 0 auto; width: 100%; max-width: 600px; border-spacing: 0; font-family: sans-serif; color: #4a4a4a; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.05); }
            .two-col { text-align: center; font-size: 0; }
            .two-col .column { width: 100%; max-width: 300px; display: inline-block; vertical-align: top; }
            a { text-decoration: none; }
            
            /* Responsive Utilities */
            @media screen and (max-width: 600px) {
                .main { width: 100% !important; border-radius: 0 !important; }
                .img-responsive { width: 100% !important; height: auto !important; }
                .content-padding { padding: 20px !important; }
            }
        </style>
    </head>
    <body>
        <center class="wrapper">
            <table class="main" width="100%">
                <!-- IMAGE SECTION -->
                <tr>
                    <td style="text-align: center; background-color: #007AFF;">
                        <a href="${process.env.FRONTEND_URL || '#'}" target="_blank">
                            <img src="${logoUrl}" alt="GabayLakad" width="600" style="max-width: 100%; height: auto; display: block;" class="img-responsive">
                        </a>
                    </td>
                </tr>

                <!-- CONTENT SECTION -->
                <tr>
                    <td class="content-padding" style="padding: 40px 40px 20px 40px;">
                        ${bodyContent}
                    </td>
                </tr>

                <!-- FOOTER SECTION -->
                <tr>
                    <td style="background-color: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #eeeeee;">
                        <p style="font-size: 12px; color: #999999; margin: 0;">&copy; ${new Date().getFullYear()} GabayLakad. All rights reserved.</p>
                        <p style="font-size: 12px; color: #999999; margin: 5px 0 0 0;">
                            Need help? <a href="mailto:support@gabaylakad.online" style="color: #007AFF;">Contact Support</a>
                        </p>
                    </td>
                </tr>
            </table>
        </center>
    </body>
    </html>
    `;
};
function sendResetEmail(to, verificationCode, type = 'register') {
    var _a, _b;
    return __awaiter(this, void 0, void 0, function* () {
        const fromEmail = isProduction
            ? (process.env.RESEND_FROM_EMAIL || 'noreply@gabaylakad.online')
            : 'test@example.com';
        let subject = 'Account Verification';
        let htmlContent = '';
        let text = `Your verification code is: ${verificationCode}`;
        const codeBoxStyle = `
        margin: 30px 0; 
        padding: 20px; 
        background-color: #f0f8ff; 
        border: 1px dashed #007AFF; 
        border-radius: 6px; 
        text-align: center; 
        font-family: monospace; 
        font-size: 32px; 
        font-weight: 700; 
        letter-spacing: 4px; 
        color: #007AFF;
    `;
        const buttonStyle = `
        display: inline-block; 
        background-color: #007AFF; 
        color: #ffffff; 
        padding: 14px 30px; 
        text-decoration: none; 
        border-radius: 6px; 
        font-weight: bold; 
        font-size: 16px;
        margin-top: 20px;
    `;
        if (type === 'register') {
            subject = 'Verify your GabayLakad Account';
            const body = `
            <h1 style="margin: 0 0 20px; font-size: 24px; color: #333333;">Welcome to GabayLakad!</h1>
            <p style="margin: 0 0 10px; font-size: 16px; line-height: 1.5; color: #555555;">
                Thank you for registering your device with us. To complete your setup, please use the verification code below.
            </p>
            
            <div style="${codeBoxStyle}">
                ${verificationCode}
            </div>

            <p style="margin: 0; font-size: 14px; color: #666666;">
                This code will expire in 24 hours. If you did not create an account, please ignore this email.
            </p>
        `;
            htmlContent = getHtmlTemplate('Welcome to GabayLakad', body);
            text = `Thank you for registering your device!\nYour verification code is: ${verificationCode}\nThis code will expire in 24 hours.`;
        }
        else if (type === 'reset') {
            const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
            const resetPath = process.env.RESET_PASSWORD_PATH || '/reset-password';
            const resetUrl = `${frontendUrl}${resetPath}?email=${encodeURIComponent(to)}&token=${verificationCode}`;
            subject = 'Reset your GabayLakad Password';
            const body = `
            <h1 style="margin: 0 0 20px; font-size: 24px; color: #333333;">Password Reset Request</h1>
            <p style="margin: 0 0 10px; font-size: 16px; line-height: 1.5; color: #555555;">
                We received a request to reset the password for your GabayLakad account.
            </p>
            
            <p style="font-size: 14px; color: #555555; margin-bottom: 5px;">Your reset code is:</p>
            <div style="${codeBoxStyle}">
                ${verificationCode}
            </div>

            <div style="text-align: center; margin-bottom: 30px;">
                <p style="margin-bottom: 10px; color: #555;">Or click the button below:</p>
                <a href="${resetUrl}" style="${buttonStyle}">Reset Password</a>
            </div>

            <p style="margin: 0; font-size: 14px; color: #999999;">
                This link will expire in 24 hours. If you didn't request a password reset, you can safely ignore this email.
            </p>
        `;
            htmlContent = getHtmlTemplate('Reset Password', body);
            text = `You requested a password reset.\nYour password reset code is: ${verificationCode}\nOr visit: ${resetUrl}\nThis link will expire in 24 hours.`;
        }
        // RETRY LOGIC - Support both Resend (production) and Ethereal (development)
        let lastError = null;
        const maxRetries = 3;
        for (let attempt = 1; attempt <= maxRetries; attempt++) {
            try {
                console.log(`[EMAIL] Attempt ${attempt}/${maxRetries} - Sending email to: ${to} Type: ${type}`);
                console.log(`[EMAIL] Environment: ${isProduction ? 'PRODUCTION (Resend)' : 'DEVELOPMENT (Ethereal)'}`);
                if (isProduction) {
                    // Production: Use Resend
                    console.log(`[EMAIL] Using Resend API with from: ${fromEmail}`);
                    const response = yield getResend().emails.send({
                        from: fromEmail,
                        to,
                        subject,
                        html: htmlContent,
                        text,
                    });
                    if (response.error) {
                        throw new Error(`Resend error: ${response.error.message}`);
                    }
                    console.log(`[EMAIL] Successfully sent to ${to} on attempt ${attempt}`);
                    console.log(`[EMAIL] Response ID: ${(_a = response.data) === null || _a === void 0 ? void 0 : _a.id}`);
                    return ((_b = response.data) === null || _b === void 0 ? void 0 : _b.id) || 'sent';
                }
                else {
                    // Development: Use Ethereal
                    console.log(`[EMAIL] Using Ethereal SMTP for development`);
                    const transporter = yield initEtherealTransporter();
                    const info = yield transporter.sendMail({
                        from: fromEmail,
                        to,
                        subject,
                        html: htmlContent,
                        text,
                    });
                    console.log(`[EMAIL] Successfully sent to ${to} on attempt ${attempt}`);
                    console.log(`[EMAIL] Response ID: ${info.response}`);
                    // Generate preview URL for Ethereal
                    const previewUrl = nodemailer_1.default.getTestMessageUrl(info);
                    if (previewUrl) {
                        console.log(`[EMAIL] Preview URL: ${previewUrl}`);
                    }
                    return info.response || 'sent';
                }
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

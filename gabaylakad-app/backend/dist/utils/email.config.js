"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailConfig = void 0;
exports.emailConfig = {
    ethereal: {
        host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: process.env.EMAIL_SECURE === 'true' ? true : false,
        auth: {
            user: process.env.EMAIL_USER || 'colby.rutherford@ethereal.email',
            pass: process.env.EMAIL_PASSWORD || 'GRGDTVxdVs4Wtp4Zza',
        },
    },
    gmail: {
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user: process.env.GMAIL_USER || 'YOUR_GMAIL_ADDRESS',
            pass: process.env.GMAIL_PASSWORD || 'YOUR_GMAIL_APP_PASSWORD',
        },
    },
};

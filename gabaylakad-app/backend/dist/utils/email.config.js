"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailConfig = void 0;
exports.emailConfig = {
    // Primary: Use environment variables (Gmail on production)
    primary: {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: process.env.EMAIL_SECURE === 'true' ? true : false,
        auth: {
            user: process.env.EMAIL_USER || 'johnchristiansancija0@gmail.com',
            pass: process.env.EMAIL_PASSWORD || 'srlnrfsgaajdqspt',
        },
        logger: process.env.NODE_ENV !== 'production',
        debug: process.env.NODE_ENV !== 'production',
    },
    // Fallback: Gmail
    gmail: {
        host: 'smtp.gmail.com',
        port: 587,
        secure: false,
        auth: {
            user: 'johnchristiansancija0@gmail.com',
            pass: 'srlnrfsgaajdqspt',
        },
    },
};

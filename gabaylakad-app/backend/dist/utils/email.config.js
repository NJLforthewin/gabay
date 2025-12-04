"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailConfig = void 0;
exports.emailConfig = {
    // Primary: Use environment variables (Gmail on production)
    primary: {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '465'),
        secure: process.env.EMAIL_SECURE === 'true' ? true : true,
        auth: {
            user: process.env.EMAIL_USER || 'johnchristiansancija0@gmail.com',
            pass: process.env.EMAIL_PASSWORD || 'srln rfsg aajd qspt',
        },
        logger: process.env.NODE_ENV !== 'production',
        debug: process.env.NODE_ENV !== 'production',
    },
    // Fallback: Gmail
    gmail: {
        host: 'smtp.gmail.com',
        port: 465,
        secure: true,
        auth: {
            user: 'johnchristiansancija0@gmail.com',
            pass: 'srln rfsg aajd qspt',
        },
    },
};

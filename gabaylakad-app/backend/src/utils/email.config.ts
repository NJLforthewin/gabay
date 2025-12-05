export const emailConfig = {
    // Primary: Use environment variables (Gmail on production)
    primary: {
        host: process.env.EMAIL_HOST || 'smtp.gmail.com',
        port: parseInt(process.env.EMAIL_PORT || '465'),  // Port 465 for SSL
        secure: process.env.EMAIL_SECURE === 'true' ? true : true,  // true for port 465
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
        port: 465,
        secure: true,
        auth: {
            user: 'johnchristiansancija0@gmail.com', 
            pass: 'srlnrfsgaajdqspt', 
        },
    },
};

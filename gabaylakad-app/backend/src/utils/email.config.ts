export const emailConfig = {
    outlook: {
        host: process.env.EMAIL_HOST || 'smtp.office365.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: false,  // Use STARTTLS for port 587
        requireTLS: true,
        auth: {
            user: process.env.EMAIL_USER || 'gabaylakad@outlook.com', 
            pass: process.env.EMAIL_PASSWORD || 'pwcygdigsbjslsqy', 
        },
        logger: process.env.NODE_ENV !== 'production',
        debug: process.env.NODE_ENV !== 'production',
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

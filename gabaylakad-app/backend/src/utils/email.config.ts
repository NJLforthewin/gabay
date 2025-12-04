export const emailConfig = {
    outlook: {
        host: process.env.EMAIL_HOST || 'smtp.office365.com',
        port: parseInt(process.env.EMAIL_PORT || '587'),
        secure: process.env.EMAIL_SECURE === 'true' ? false : false,
        auth: {
            user: process.env.EMAIL_USER || 'gabaylakad@outlook.com', 
            pass: process.env.EMAIL_PASSWORD || 'pwcygdigsbjslsqy', 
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

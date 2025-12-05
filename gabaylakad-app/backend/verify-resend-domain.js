// Quick script to check Resend domains
const { Resend } = require('resend');

const resend = new Resend('re_MH7M3MM3_Lh2EWnbKyRTTtyWvZFVSCzPM');

async function checkDomains() {
    try {
        const domains = await resend.domains.list();
        console.log('Your Resend domains:');
        console.log(JSON.stringify(domains, null, 2));
    } catch (error) {
        console.error('Error:', error.message);
    }
}

checkDomains();

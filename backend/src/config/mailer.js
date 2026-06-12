const nodemailer = require('nodemailer');

let transporter = null;
let isMockEmail = true;

const smtpUser = process.env.SMTP_USER;
const smtpHost = process.env.SMTP_HOST;

if (smtpUser && smtpHost && !smtpUser.includes('your_') && !smtpHost.includes('your_')) {
  try {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: parseInt(process.env.SMTP_PORT || '587'),
      auth: {
        user: smtpUser,
        pass: process.env.SMTP_PASS,
      },
    });
    isMockEmail = false;
    console.log('Nodemailer SMTP configured.');
  } catch (error) {
    console.error('Failed to configure SMTP, defaulting to Mock Email mode:', error.message);
  }
} else {
  console.log('SMTP settings not provided. Running in Mock Email Mode (emails print to console).');
}

const sendMail = async ({ to, subject, html, text }) => {
  if (isMockEmail || !transporter) {
    console.log('\n============== MOCK EMAIL SENT ==============');
    console.log(`To:      ${to}`);
    console.log(`Subject: ${subject}`);
    console.log(`Body:    ${text || '(HTML Content)'}`);
    console.log('=============================================\n');
    return { mock: true, messageId: 'mock-id-' + Date.now() };
  }

  try {
    const info = await transporter.sendMail({
      from: process.env.SMTP_FROM || '"Smart Restaurant" <noreply@smartrestaurant.com>',
      to,
      subject,
      text,
      html,
    });
    return info;
  } catch (error) {
    console.error('Error sending email via Nodemailer:', error);
    // Return mock success so the application does not crash
    return { mock: true, error: error.message };
  }
};

module.exports = {
  sendMail
};

const Razorpay = require('razorpay');

let razorpayInstance = null;
let isMockRazorpay = true;

const keyId = process.env.RAZORPAY_KEY_ID;
const keySecret = process.env.RAZORPAY_KEY_SECRET;

if (keyId && keySecret && !keyId.includes('your_') && !keySecret.includes('your_')) {
  try {
    razorpayInstance = new Razorpay({
      key_id: keyId,
      key_secret: keySecret,
    });
    isMockRazorpay = false;
    console.log('Razorpay initiated successfully.');
  } catch (error) {
    console.error('Failed to initiate Razorpay, defaulting to Mock mode:', error.message);
  }
} else {
  console.log('Razorpay keys not provided or using placeholders. Running in Mock Payment Mode.');
}

module.exports = {
  razorpayInstance,
  isMockRazorpay,
  keyId
};

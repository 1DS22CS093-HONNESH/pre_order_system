const express = require('express');
const router = express.Router();
const {
  checkoutPayment,
  verifyPayment
} = require('../controllers/paymentController');
const { protect } = require('../middleware/authMiddleware');

router.post('/checkout', protect, checkoutPayment);
router.post('/verify', protect, verifyPayment);

module.exports = router;

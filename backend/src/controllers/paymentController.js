const crypto = require('crypto');
const { razorpayInstance, isMockRazorpay, keyId } = require('../config/razorpay');
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Notification = require('../models/Notification');
const { sendToUser } = require('../services/socketService');
const { sendMail } = require('../config/mailer');

/**
 * @desc    Create Razorpay Order (Checkout init)
 * @route   POST /api/payments/checkout
 * @access  Private
 */
const checkoutPayment = async (req, res, next) => {
  const { bookingId } = req.body;

  try {
    const booking = await Booking.findById(bookingId).populate('restaurantId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const amountInPaise = Math.round(booking.totalAmount * 100);

    if (amountInPaise === 0) {
      return res.status(400).json({ success: false, message: 'Booking total amount is 0, no payment required' });
    }

    if (isMockRazorpay || !razorpayInstance) {
      // Simulate Razorpay order details for mock checkout
      const mockOrderId = `order_mock_${Date.now()}`;
      res.json({
        success: true,
        isMock: true,
        orderId: mockOrderId,
        amount: booking.totalAmount,
        currency: 'INR',
        keyId: 'mock_key_id'
      });
      return;
    }

    // Real Razorpay order creation
    const options = {
      amount: amountInPaise,
      currency: 'INR',
      receipt: `receipt_${booking._id.toString().substring(0,8)}`,
    };

    const order = await razorpayInstance.orders.create(options);
    res.json({
      success: true,
      isMock: false,
      orderId: order.id,
      amount: booking.totalAmount,
      currency: order.currency,
      keyId: keyId
    });

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Verify Razorpay Signature & capture payment
 * @route   POST /api/payments/verify
 * @access  Private
 */
const verifyPayment = async (req, res, next) => {
  const {
    bookingId,
    razorpayOrderId,
    razorpayPaymentId,
    razorpaySignature,
    isMockCapture
  } = req.body;

  try {
    const booking = await Booking.findById(bookingId).populate('restaurantId').populate('userId');
    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    let isVerified = false;

    if (isMockRazorpay || isMockCapture || !razorpayInstance) {
      // Direct pass for simulated checkouts
      isVerified = true;
      console.log('Verifying payment: running in Mock Mode, automatically verified.');
    } else {
      // Real signature verification
      const body = razorpayOrderId + "|" + razorpayPaymentId;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(body.toString())
        .digest('hex');

      isVerified = expectedSignature === razorpaySignature;
    }

    if (!isVerified) {
      return res.status(400).json({ success: false, message: 'Payment verification failed. Invalid signature.' });
    }

    // Update Booking status
    booking.paymentStatus = 'paid';
    booking.status = 'confirmed'; // Auto-confirm booking once paid!

    // If pre-orders exist, check/create the kitchen order
    if (booking.preOrderItems && booking.preOrderItems.length > 0) {
      const existingOrder = await Order.findOne({ bookingId: booking._id });
      if (!existingOrder) {
        // Populate menu items to retrieve names
        const bookingWithDetails = await Booking.findById(booking._id).populate('preOrderItems.menuItemId');
        const orderItems = bookingWithDetails.preOrderItems.map(item => ({
          menuItemId: item.menuItemId._id,
          name: item.menuItemId.name,
          quantity: item.quantity,
          price: item.price
        }));

        const newOrder = await Order.create({
          bookingId: booking._id,
          userId: booking.userId._id,
          restaurantId: booking.restaurantId._id,
          items: orderItems,
          totalAmount: booking.totalAmount,
          status: 'pending'
        });

        booking.paymentId = newOrder._id; // link reference or payment ID
      }
    }

    // Record payment
    const payment = await Payment.create({
      bookingId: booking._id,
      userId: booking.userId._id,
      amount: booking.totalAmount,
      razorpayOrderId: razorpayOrderId || `mock_order_${Date.now()}`,
      razorpayPaymentId: razorpayPaymentId || `mock_pay_${Date.now()}`,
      status: 'captured'
    });

    booking.paymentId = payment._id;
    await booking.save();

    // Notify client of successful booking confirmation
    await Notification.create({
      userId: booking.userId._id,
      title: 'Payment Received & Table Confirmed!',
      message: `Your payment of INR ${booking.totalAmount} for ${booking.restaurantId.name} has been processed. Reservation is confirmed.`,
      type: 'payment'
    });

    sendToUser(booking.userId._id.toString(), 'bookingStatusUpdate', booking);

    // Send email invoice report
    const emailSubject = `SmartDine - Booking Payment Confirmed!`;
    const emailBody = `Hi ${booking.userId.name},\n\nWe have successfully received your payment of INR ${booking.totalAmount} for your table reservation at ${booking.restaurantId.name}.\n\nYour Booking ID: ${booking._id}\nDate: ${new Date(booking.bookingDate).toLocaleDateString()}\nTime Slot: ${booking.timeSlot}\n\nYou can download your PDF invoice from your booking dashboard history.\n\nThank you,\nSmartDine Team`;
    await sendMail({
      to: booking.userId.email,
      subject: emailSubject,
      text: emailBody
    });

    res.json({ success: true, message: 'Payment verified and reservation confirmed!', data: booking });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  checkoutPayment,
  verifyPayment
};

const express = require('express');
const router = express.Router();
const {
  createBooking,
  getMyBookings,
  getBookingById,
  getRestaurantBookings,
  updateBookingStatus,
  downloadBookingInvoice,
} = require('../controllers/bookingController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, createBooking);

router.route('/my')
  .get(protect, getMyBookings);

router.route('/restaurant/:restaurantId')
  .get(protect, authorize('owner', 'admin'), getRestaurantBookings);

router.route('/:id')
  .get(protect, getBookingById);

router.route('/:id/status')
  .put(protect, updateBookingStatus);

router.route('/:id/invoice')
  .get(protect, downloadBookingInvoice);

module.exports = router;

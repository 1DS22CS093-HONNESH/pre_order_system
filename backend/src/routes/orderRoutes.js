const express = require('express');
const router = express.Router();
const {
  getRestaurantOrders,
  updateOrderStatus,
} = require('../controllers/orderController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/restaurant/:restaurantId')
  .get(protect, authorize('owner', 'admin'), getRestaurantOrders);

router.route('/:id/status')
  .put(protect, authorize('owner', 'admin'), updateOrderStatus);

module.exports = router;

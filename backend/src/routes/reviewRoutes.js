const express = require('express');
const router = express.Router();
const {
  addReview,
  getRestaurantReviews,
  replyToReview,
} = require('../controllers/reviewController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/')
  .post(protect, addReview);

router.route('/restaurant/:restaurantId')
  .get(getRestaurantReviews);

router.route('/:id/reply')
  .post(protect, authorize('owner', 'admin'), replyToReview);

module.exports = router;

const Review = require('../models/Review');
const Restaurant = require('../models/Restaurant');

/**
 * @desc    Add a review for a restaurant
 * @route   POST /api/reviews
 * @access  Private (Customer)
 */
const addReview = async (req, res, next) => {
  const { restaurantId, rating, comment } = req.body;

  try {
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Check if user already reviewed this restaurant
    const alreadyReviewed = await Review.findOne({ userId: req.user._id, restaurantId });
    if (alreadyReviewed) {
      return res.status(400).json({ success: false, message: 'You have already reviewed this restaurant' });
    }

    const review = await Review.create({
      userId: req.user._id,
      restaurantId,
      rating,
      comment,
    });

    const populatedReview = await Review.findById(review._id).populate('userId', 'name');

    res.status(201).json({ success: true, data: populatedReview });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get reviews for a restaurant
 * @route   GET /api/reviews/restaurant/:restaurantId
 * @access  Public
 */
const getRestaurantReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ restaurantId: req.params.restaurantId })
      .populate('userId', 'name')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: reviews.length, data: reviews });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Submit reply to review
 * @route   POST /api/reviews/:id/reply
 * @access  Private (Owner/Admin)
 */
const replyToReview = async (req, res, next) => {
  const { reply } = req.body;

  try {
    const review = await Review.findById(req.params.id);
    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const restaurant = await Restaurant.findById(review.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant associated with review not found' });
    }

    // Validate ownership
    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to reply to this review' });
    }

    review.reply = reply;
    await review.save();

    res.json({ success: true, data: review });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  addReview,
  getRestaurantReviews,
  replyToReview,
};

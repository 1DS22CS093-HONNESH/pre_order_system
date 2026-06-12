const {
  getChatbotResponse,
  getDishRecommendations,
  getRestaurantRecommendations,
  predictCrowdAndBestTimes
} = require('../services/aiService');
const Menu = require('../models/Menu');
const Restaurant = require('../models/Restaurant');
const Booking = require('../models/Booking');
const User = require('../models/User');

/**
 * @desc    Chatbot response endpoint
 * @route   POST /api/ai/chatbot
 * @access  Private/Public
 */
const chatbotQuery = async (req, res, next) => {
  const { message } = req.body;
  const userContext = req.user ? { name: req.user.name, role: req.user.role } : {};

  try {
    if (!message) {
      return res.status(400).json({ success: false, message: 'Message is required' });
    }

    const response = await getChatbotResponse(message, userContext);
    res.json({ success: true, data: response });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Personalized dish suggestions for restaurant menu
 * @route   POST /api/ai/recommendations/dishes
 * @access  Private
 */
const dishRecommendations = async (req, res, next) => {
  const { restaurantId } = req.body;

  try {
    const user = await User.findById(req.user._id);
    const menuItems = await Menu.find({ restaurantId, isAvailable: true });

    if (menuItems.length === 0) {
      return res.json({ success: true, data: [], message: 'No menu items available for recommendations' });
    }

    const recommendations = await getDishRecommendations(user.preferences, menuItems);
    res.json({ success: true, data: recommendations });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Personalized restaurant recommendations
 * @route   GET /api/ai/recommendations/restaurants
 * @access  Private
 */
const restaurantRecommendations = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    const restaurants = await Restaurant.find({});

    const recommendations = await getRestaurantRecommendations(user.preferences, restaurants);
    res.json({ success: true, data: recommendations });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Predict peak crowd density and suggest best booking hours
 * @route   GET /api/ai/crowd/:restaurantId
 * @access  Public
 */
const crowdPredictions = async (req, res, next) => {
  const { date } = req.query; // format: YYYY-MM-DD
  const restaurantId = req.params.restaurantId;

  try {
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    const targetDate = date ? new Date(date) : new Date();
    targetDate.setHours(0, 0, 0, 0);

    // Fetch bookings for the date to build density
    const bookings = await Booking.find({
      restaurantId,
      bookingDate: {
        $gte: targetDate,
        $lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000)
      },
      status: { $in: ['pending', 'confirmed'] }
    });

    const crowdData = await predictCrowdAndBestTimes(bookings, restaurant.businessHours);
    res.json({ success: true, data: crowdData });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  chatbotQuery,
  dishRecommendations,
  restaurantRecommendations,
  crowdPredictions
};

const express = require('express');
const router = express.Router();
const {
  chatbotQuery,
  dishRecommendations,
  restaurantRecommendations,
  crowdPredictions
} = require('../controllers/aiController');
const { protect } = require('../middleware/authMiddleware');

// Chatbot is accessible publicly (uses optional auth internally if token provided)
// Let's use simple middleware that checks auth but doesn't block if missing
const optionalProtect = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer')) {
    const jwt = require('jsonwebtoken');
    const User = require('../models/User');
    try {
      const token = authHeader.split(' ')[1];
      const decoded = jwt.verify(token, process.env.JWT_SECRET || 'supersecretjwtkey12345');
      req.user = await User.findById(decoded.id).select('-password');
    } catch (err) {
      // Allow passing through as anonymous
    }
  }
  next();
};

router.post('/chatbot', optionalProtect, chatbotQuery);
router.post('/recommendations/dishes', protect, dishRecommendations);
router.get('/recommendations/restaurants', protect, restaurantRecommendations);
router.get('/crowd/:restaurantId', crowdPredictions);

module.exports = router;

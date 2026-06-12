const express = require('express');
const router = express.Router();
const {
  getPlatformAnalytics,
  getAllUsers,
  toggleUserSuspension,
  getAllRestaurants,
  deleteReview,
} = require('../controllers/adminController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Secure all admin routes
router.use(protect);
router.use(authorize('admin'));

router.get('/analytics', getPlatformAnalytics);
router.get('/users', getAllUsers);
router.put('/users/:id/suspend', toggleUserSuspension);
router.get('/restaurants', getAllRestaurants);
router.delete('/reviews/:id', deleteReview);

module.exports = router;

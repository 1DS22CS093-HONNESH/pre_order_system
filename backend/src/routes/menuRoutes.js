const express = require('express');
const router = express.Router();
const {
  getMenuByRestaurant,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
} = require('../controllers/menuController');
const { protect, authorize } = require('../middleware/authMiddleware');

router.route('/restaurant/:restaurantId')
  .get(getMenuByRestaurant)
  .post(protect, authorize('owner', 'admin'), createMenuItem);

router.route('/:id')
  .get(getMenuItemById)
  .put(protect, authorize('owner', 'admin'), updateMenuItem)
  .delete(protect, authorize('owner', 'admin'), deleteMenuItem);

module.exports = router;

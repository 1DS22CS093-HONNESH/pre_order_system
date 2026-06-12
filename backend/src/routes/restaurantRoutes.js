const express = require('express');
const router = express.Router();
const {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  getRestaurantTables,
  addTable,
  updateTable,
  deleteTable,
} = require('../controllers/restaurantController');
const { protect, authorize } = require('../middleware/authMiddleware');

// Restaurant Routes
router.route('/')
  .get(getRestaurants)
  .post(protect, authorize('owner', 'admin'), createRestaurant);

router.route('/:id')
  .get(getRestaurantById)
  .put(protect, authorize('owner', 'admin'), updateRestaurant)
  .delete(protect, authorize('owner', 'admin'), deleteRestaurant);

// Table Routes
router.route('/:id/tables')
  .get(getRestaurantTables)
  .post(protect, authorize('owner', 'admin'), addTable);

router.route('/:id/tables/:tableId')
  .put(protect, authorize('owner', 'admin'), updateTable)
  .delete(protect, authorize('owner', 'admin'), deleteTable);

module.exports = router;

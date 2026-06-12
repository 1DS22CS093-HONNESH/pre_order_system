const Restaurant = require('../models/Restaurant');
const Table = require('../models/Table');

/**
 * @desc    Get all restaurants (with filters)
 * @route   GET /api/restaurants
 * @access  Public
 */
const getRestaurants = async (req, res, next) => {
  const { search, cuisine, location } = req.query;
  const query = {};

  if (search) {
    query.name = { $regex: search, $options: 'i' };
  }

  if (cuisine) {
    // cuisine can be a single string or comma-separated
    const cuisineList = cuisine.split(',').map(c => c.trim());
    query.cuisine = { $in: cuisineList.map(c => new RegExp(`^${c}$`, 'i')) };
  }

  if (location) {
    query.location = { $regex: location, $options: 'i' };
  }

  try {
    const restaurants = await Restaurant.find(query);
    res.json({ success: true, count: restaurants.length, data: restaurants });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get single restaurant details
 * @route   GET /api/restaurants/:id
 * @access  Public
 */
const getRestaurantById = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create a new restaurant
 * @route   POST /api/restaurants
 * @access  Private (Owner/Admin)
 */
const createRestaurant = async (req, res, next) => {
  try {
    // Check if user already owns a restaurant (usually owners manage one restaurant)
    if (req.user.role === 'owner') {
      const existing = await Restaurant.findOne({ ownerId: req.user._id });
      if (existing) {
        return res.status(400).json({ success: false, message: 'Restaurant owner account is limited to one restaurant registration' });
      }
    }

    const { name, cuisine, location, address, description, image, businessHours, coordinates, website } = req.body;

    const restaurant = await Restaurant.create({
      ownerId: req.user._id,
      name,
      cuisine: Array.isArray(cuisine) ? cuisine : cuisine.split(',').map(c => c.trim()),
      location,
      address,
      description,
      image,
      businessHours,
      coordinates,
      website,
    });

    res.status(201).json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update restaurant profile
 * @route   PUT /api/restaurants/:id
 * @access  Private (Owner/Admin)
 */
const updateRestaurant = async (req, res, next) => {
  try {
    let restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Make sure user is owner or admin
    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to update this restaurant' });
    }

    const { name, cuisine, location, address, description, image, businessHours } = req.body;

    if (cuisine) {
      req.body.cuisine = Array.isArray(cuisine) ? cuisine : cuisine.split(',').map(c => c.trim());
    }

    restaurant = await Restaurant.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, data: restaurant });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete restaurant
 * @route   DELETE /api/restaurants/:id
 * @access  Private (Owner/Admin)
 */
const deleteRestaurant = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Make sure user is owner or admin
    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this restaurant' });
    }

    await Restaurant.findByIdAndDelete(req.params.id);
    // Delete tables associated with the restaurant
    await Table.deleteMany({ restaurantId: req.params.id });

    res.json({ success: true, message: 'Restaurant and associated tables removed successfully' });
  } catch (error) {
    next(error);
  }
};

// ==================== TABLE MANAGEMENT ====================

/**
 * @desc    Get all tables for a restaurant
 * @route   GET /api/restaurants/:id/tables
 * @access  Public
 */
const getRestaurantTables = async (req, res, next) => {
  try {
    const tables = await Table.find({ restaurantId: req.params.id });
    res.json({ success: true, count: tables.length, data: tables });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add a table to restaurant
 * @route   POST /api/restaurants/:id/tables
 * @access  Private (Owner/Admin)
 */
const addTable = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to add tables to this restaurant' });
    }

    const { tableNumber, capacity } = req.body;

    // Check if table number already exists in restaurant
    const tableExists = await Table.findOne({ restaurantId: req.params.id, tableNumber });
    if (tableExists) {
      return res.status(400).json({ success: false, message: 'Table number already exists' });
    }

    const table = await Table.create({
      restaurantId: req.params.id,
      tableNumber,
      capacity,
    });

    res.status(201).json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update restaurant table details
 * @route   PUT /api/restaurants/:id/tables/:tableId
 * @access  Private (Owner/Admin)
 */
const updateTable = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to manage tables' });
    }

    const table = await Table.findByIdAndUpdate(req.params.tableId, req.body, {
      new: true,
      runValidators: true,
    });

    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    res.json({ success: true, data: table });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete restaurant table
 * @route   DELETE /api/restaurants/:id/tables/:tableId
 * @access  Private (Owner/Admin)
 */
const deleteTable = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to manage tables' });
    }

    const table = await Table.findByIdAndDelete(req.params.tableId);

    if (!table) {
      return res.status(404).json({ success: false, message: 'Table not found' });
    }

    res.json({ success: true, message: 'Table deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRestaurants,
  getRestaurantById,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  getRestaurantTables,
  addTable,
  updateTable,
  deleteTable,
};

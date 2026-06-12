const Menu = require('../models/Menu');
const Restaurant = require('../models/Restaurant');

/**
 * @desc    Get menu items for a specific restaurant
 * @route   GET /api/menus/restaurant/:restaurantId
 * @access  Public
 */
const getMenuByRestaurant = async (req, res, next) => {
  try {
    const menuItems = await Menu.find({ restaurantId: req.params.restaurantId });
    res.json({ success: true, count: menuItems.length, data: menuItems });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get menu item details
 * @route   GET /api/menus/:id
 * @access  Public
 */
const getMenuItemById = async (req, res, next) => {
  try {
    const menuItem = await Menu.findById(req.params.id);

    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    res.json({ success: true, data: menuItem });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create menu item
 * @route   POST /api/menus/restaurant/:restaurantId
 * @access  Private (Owner/Admin)
 */
const createMenuItem = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.restaurantId);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to add menu items to this restaurant' });
    }

    const { name, description, price, category, image, isVeg, isSpicy, aiTags } = req.body;

    // Generate AI classification tags if empty based on attributes
    const tags = aiTags || [];
    if (tags.length === 0) {
      if (isVeg) tags.push('Vegetarian');
      if (isSpicy) tags.push('Spicy');
      if (price < 150) tags.push('Budget-Friendly');
      if (description && description.toLowerCase().includes('keto')) tags.push('Keto');
      if (description && description.toLowerCase().includes('high protein')) tags.push('High Protein');
    }

    const menuItem = await Menu.create({
      restaurantId: req.params.restaurantId,
      name,
      description,
      price,
      category,
      image,
      isVeg,
      isSpicy,
      aiTags: tags,
    });

    res.status(201).json({ success: true, data: menuItem });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update menu item
 * @route   PUT /api/menus/:id
 * @access  Private (Owner/Admin)
 */
const updateMenuItem = async (req, res, next) => {
  try {
    let menuItem = await Menu.findById(req.params.id);

    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    // Verify restaurant owner
    const restaurant = await Restaurant.findById(menuItem.restaurantId);
    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to manage this menu item' });
    }

    const { name, description, price, category, image, isAvailable, isVeg, isSpicy, aiTags } = req.body;

    menuItem = await Menu.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, data: menuItem });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete menu item
 * @route   DELETE /api/menus/:id
 * @access  Private (Owner/Admin)
 */
const deleteMenuItem = async (req, res, next) => {
  try {
    const menuItem = await Menu.findById(req.params.id);

    if (!menuItem) {
      return res.status(404).json({ success: false, message: 'Menu item not found' });
    }

    // Verify restaurant owner
    const restaurant = await Restaurant.findById(menuItem.restaurantId);
    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to delete this menu item' });
    }

    await Menu.findByIdAndDelete(req.params.id);

    res.json({ success: true, message: 'Menu item deleted successfully' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getMenuByRestaurant,
  getMenuItemById,
  createMenuItem,
  updateMenuItem,
  deleteMenuItem,
};

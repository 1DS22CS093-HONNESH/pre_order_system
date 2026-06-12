const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const Notification = require('../models/Notification');
const { sendToUser } = require('../services/socketService');

/**
 * @desc    Get all orders for a restaurant (Kitchen tracker)
 * @route   GET /api/orders/restaurant/:restaurantId
 * @access  Private (Owner/Admin)
 */
const getRestaurantOrders = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to access orders' });
    }

    const orders = await Order.find({ restaurantId: req.params.restaurantId })
      .populate('userId', 'name email phone')
      .populate('bookingId')
      .sort({ createdAt: -1 });

    res.json({ success: true, count: orders.length, data: orders });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order status (Kitchen tracker status: pending -> preparing -> ready -> served)
 * @route   PUT /api/orders/:id/status
 * @access  Private (Owner/Admin)
 */
const updateOrderStatus = async (req, res, next) => {
  const { status } = req.body;

  try {
    const order = await Order.findById(req.params.id)
      .populate('userId')
      .populate('restaurantId');

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    // Verify authorized restaurant owner
    const restaurant = order.restaurantId;
    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to manage orders' });
    }

    order.status = status;
    await order.save();

    // Trigger Notification for client
    let title = 'Pre-Order Update';
    let message = `Your food order at ${restaurant.name} is now ${status}.`;

    if (status === 'preparing') {
      title = 'Chef is cooking!';
      message = `Our chef at ${restaurant.name} has started preparing your pre-ordered food.`;
    } else if (status === 'ready') {
      title = 'Food is ready!';
      message = `Your pre-ordered food at ${restaurant.name} is ready to be served at your table!`;
    } else if (status === 'served') {
      title = 'Food served!';
      message = `Your meal has been served. Enjoy your food at ${restaurant.name}!`;
    }

    await Notification.create({
      userId: order.userId._id,
      title,
      message,
      type: 'order'
    });

    // Notify client real-time
    sendToUser(order.userId._id.toString(), 'orderStatusUpdate', order);

    res.json({ success: true, data: order });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRestaurantOrders,
  updateOrderStatus,
};

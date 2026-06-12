const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Review = require('../models/Review');

/**
 * @desc    Get Platform Analytics
 * @route   GET /api/admin/analytics
 * @access  Private (Admin Only)
 */
const getPlatformAnalytics = async (req, res, next) => {
  try {
    const totalUsers = await User.countDocuments({});
    const totalRestaurants = await Restaurant.countDocuments({});
    const totalBookings = await Booking.countDocuments({});
    const totalOrders = await Order.countDocuments({});

    // Calculate Total Revenue from captured payments
    const payments = await Payment.find({ status: 'captured' });
    const totalRevenue = payments.reduce((acc, curr) => acc + curr.amount, 0);

    // Group bookings by status
    const bookingStats = await Booking.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
        },
      },
    ]);

    // Top-performing restaurants (highest bookings count)
    const topRestaurantsRaw = await Booking.aggregate([
      {
        $group: {
          _id: '$restaurantId',
          bookingsCount: { $sum: 1 },
          revenue: { $sum: '$totalAmount' }
        },
      },
      { $sort: { bookingsCount: -1 } },
      { $limit: 5 }
    ]);

    // Populate top restaurants details
    const topRestaurants = await Promise.all(topRestaurantsRaw.map(async (item) => {
      const rest = await Restaurant.findById(item._id).select('name cuisine location averageRating');
      return {
        restaurant: rest || { name: 'Unknown Restaurant' },
        bookingsCount: item.bookingsCount,
        revenue: item.revenue
      };
    }));

    // Group revenue monthly (for Chart.js displays)
    const monthlyRevenue = await Payment.aggregate([
      { $match: { status: 'captured' } },
      {
        $group: {
          _id: { $month: '$createdAt' },
          revenue: { $sum: '$amount' }
        }
      },
      { $sort: { _id: 1 } }
    ]);

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const formattedMonthlyRevenue = months.map((month, idx) => {
      const match = monthlyRevenue.find(item => item._id === (idx + 1));
      return {
        month,
        revenue: match ? match.revenue : 0
      };
    });

    res.json({
      success: true,
      data: {
        counters: {
          totalUsers,
          totalRestaurants,
          totalBookings,
          totalOrders,
          totalRevenue,
        },
        bookingStats: bookingStats.reduce((acc, curr) => {
          acc[curr._id] = curr.count;
          return acc;
        }, { pending: 0, confirmed: 0, cancelled: 0, completed: 0 }),
        topRestaurants,
        monthlyRevenue: formattedMonthlyRevenue
      }
    });

  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all users on the platform
 * @route   GET /api/admin/users
 * @access  Private (Admin Only)
 */
const getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find({}).sort({ createdAt: -1 });
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Toggle user suspension status
 * @route   PUT /api/admin/users/:id/suspend
 * @access  Private (Admin Only)
 */
const toggleUserSuspension = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (user.role === 'admin') {
      return res.status(400).json({ success: false, message: 'Cannot suspend an administrative account' });
    }

    user.isSuspended = !user.isSuspended;
    await user.save();

    res.json({
      success: true,
      message: `User account has been ${user.isSuspended ? 'suspended' : 'unsuspended'} successfully`,
      data: user
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all restaurants on the platform
 * @route   GET /api/admin/restaurants
 * @access  Private (Admin Only)
 */
const getAllRestaurants = async (req, res, next) => {
  try {
    const restaurants = await Restaurant.find({}).populate('ownerId', 'name email').sort({ createdAt: -1 });
    res.json({ success: true, count: restaurants.length, data: restaurants });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete a review from the platform
 * @route   DELETE /api/admin/reviews/:id
 * @access  Private (Admin Only)
 */
const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findById(req.params.id);

    if (!review) {
      return res.status(404).json({ success: false, message: 'Review not found' });
    }

    const restaurantId = review.restaurantId;
    await Review.findByIdAndDelete(req.params.id);

    // Recompute average rating for restaurant
    await Review.calculateAverageRating(restaurantId);

    res.json({ success: true, message: 'Review deleted and average ratings recomputed' });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getPlatformAnalytics,
  getAllUsers,
  toggleUserSuspension,
  getAllRestaurants,
  deleteReview,
};

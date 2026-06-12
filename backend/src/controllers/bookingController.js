const Booking = require('../models/Booking');
const Restaurant = require('../models/Restaurant');
const Table = require('../models/Table');
const Order = require('../models/Order');
const Notification = require('../models/Notification');
const { sendToUser, sendToRestaurant } = require('../services/socketService');
const { sendMail } = require('../config/mailer');
const { generateInvoicePDF } = require('../utils/pdfGenerator');

/**
 * @desc    Create a new table reservation booking
 * @route   POST /api/bookings
 * @access  Private (Customer/Owner/Admin)
 */
const createBooking = async (req, res, next) => {
  const { restaurantId, bookingDate, timeSlot, guestCount, preOrderItems, specialInstructions } = req.body;

  try {
    const restaurant = await Restaurant.findById(restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // 1. Check Table availability and auto-assign table
    const targetDate = new Date(bookingDate);
    targetDate.setHours(0, 0, 0, 0);

    // Get all tables for this restaurant
    const allTables = await Table.find({ restaurantId });
    if (allTables.length === 0) {
      return res.status(400).json({ success: false, message: 'This restaurant does not have any tables configured yet' });
    }

    // Find bookings for the same date and timeslot that are confirmed/pending
    const existingBookings = await Booking.find({
      restaurantId,
      bookingDate: {
        $gte: targetDate,
        $lt: new Date(targetDate.getTime() + 24 * 60 * 60 * 1000)
      },
      timeSlot,
      status: { $in: ['pending', 'confirmed'] }
    });

    // Get IDs of reserved tables
    const reservedTableIds = existingBookings.map(b => b.tableId?.toString()).filter(Boolean);

    // Find an available table that fits the guest count
    // Sort tables by capacity ascending to get the best fit
    const availableTables = allTables
      .filter(t => !reservedTableIds.includes(t._id.toString()) && t.capacity >= guestCount)
      .sort((a, b) => a.capacity - b.capacity);

    if (availableTables.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No tables with sufficient capacity are available for this date and time slot.'
      });
    }

    const assignedTable = availableTables[0];

    // 2. Calculate Total Amount (Pre-orders total)
    let totalAmount = 0;
    const formattedPreOrderItems = [];

    if (preOrderItems && preOrderItems.length > 0) {
      preOrderItems.forEach(item => {
        totalAmount += item.price * item.quantity;
        formattedPreOrderItems.push({
          menuItemId: item.menuItemId,
          quantity: item.quantity,
          price: item.price
        });
      });
    }

    // 3. Create Booking
    const booking = await Booking.create({
      userId: req.user._id,
      restaurantId,
      tableId: assignedTable._id,
      bookingDate: targetDate,
      timeSlot,
      guestCount,
      preOrderItems: formattedPreOrderItems,
      totalAmount,
      // If payment is integrated, payment status is pending. If totalAmount is 0, we can mark paymentStatus as paid.
      paymentStatus: totalAmount > 0 ? 'pending' : 'paid',
      status: 'pending',
      specialInstructions
    });

    // Populate details for response & notifications
    const populatedBooking = await Booking.findById(booking._id)
      .populate('tableId')
      .populate('restaurantId')
      .populate('userId', 'name email phone');

    // 4. Create real-time notification & Socket emit for Restaurant Owner
    const ownerNotification = await Notification.create({
      userId: restaurant.ownerId,
      title: 'New Reservation Request',
      message: `New booking requested by ${req.user.name} for ${guestCount} guests on ${targetDate.toLocaleDateString()} at ${timeSlot}.`,
      type: 'booking'
    });

    sendToUser(restaurant.ownerId.toString(), 'newBooking', populatedBooking);
    sendToRestaurant(restaurantId.toString(), 'newBooking', populatedBooking);

    res.status(201).json({ success: true, data: populatedBooking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get booking history for the logged-in customer
 * @route   GET /api/bookings/my
 * @access  Private
 */
const getMyBookings = async (req, res, next) => {
  try {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate('restaurantId')
      .populate('tableId')
      .populate('preOrderItems.menuItemId')
      .sort({ createdAt: -1 });

    // Find all orders for this user to associate orderStatus
    const orders = await Order.find({ userId: req.user._id });

    const bookingsWithOrderStatus = bookings.map(b => {
      const associatedOrder = orders.find(o => o.bookingId.toString() === b._id.toString());
      return {
        ...b.toObject(),
        orderStatus: associatedOrder ? associatedOrder.status : null
      };
    });

    res.json({ success: true, count: bookings.length, data: bookingsWithOrderStatus });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get booking details
 * @route   GET /api/bookings/:id
 * @access  Private
 */
const getBookingById = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('restaurantId')
      .populate('tableId')
      .populate('userId', 'name email phone')
      .populate('preOrderItems.menuItemId');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    // Verify authorized user
    const restaurant = booking.restaurantId;
    const isOwner = restaurant && restaurant.ownerId.toString() === req.user._id.toString();
    const isCustomer = booking.userId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCustomer && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to view this booking' });
    }

    // Find associated order
    const associatedOrder = await Order.findOne({ bookingId: booking._id });

    res.json({
      success: true,
      data: {
        ...booking.toObject(),
        orderStatus: associatedOrder ? associatedOrder.status : null
      }
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all bookings for a restaurant (Owner/Admin)
 * @route   GET /api/bookings/restaurant/:restaurantId
 * @access  Private (Owner/Admin)
 */
const getRestaurantBookings = async (req, res, next) => {
  try {
    const restaurant = await Restaurant.findById(req.params.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    if (restaurant.ownerId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized to access bookings for this restaurant' });
    }

    const bookings = await Booking.find({ restaurantId: req.params.restaurantId })
      .populate('userId', 'name email phone')
      .populate('tableId')
      .populate('preOrderItems.menuItemId')
      .sort({ bookingDate: 1, timeSlot: 1 });

    res.json({ success: true, count: bookings.length, data: bookings });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update booking reservation status (Accept, Cancel, Reject, Complete)
 * @route   PUT /api/bookings/:id/status
 * @access  Private
 */
const updateBookingStatus = async (req, res, next) => {
  const { status } = req.body;

  try {
    const booking = await Booking.findById(req.params.id)
      .populate('restaurantId')
      .populate('userId', 'name email phone')
      .populate('preOrderItems.menuItemId');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const restaurant = booking.restaurantId;
    const isOwner = restaurant && restaurant.ownerId.toString() === req.user._id.toString();
    const isCustomer = booking.userId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    // Business Logic Validation
    if (status === 'cancelled') {
      if (!isCustomer && !isOwner && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Not authorized to cancel this booking' });
      }
    } else {
      // Confirming, rejecting, completing is strictly owner/admin
      if (!isOwner && !isAdmin) {
        return res.status(403).json({ success: false, message: 'Only restaurant management can perform this action' });
      }
    }

    booking.status = status;

    // If booking is confirmed and has pre-orders, we automatically create a kitchen tracker order!
    if (status === 'confirmed' && booking.preOrderItems && booking.preOrderItems.length > 0) {
      // Check if kitchen tracker order already exists
      const existingOrder = await Order.findOne({ bookingId: booking._id });
      if (!existingOrder) {
        const orderItems = booking.preOrderItems.map(item => ({
          menuItemId: item.menuItemId._id,
          name: item.menuItemId.name,
          quantity: item.quantity,
          price: item.price
        }));

        await Order.create({
          bookingId: booking._id,
          userId: booking.userId._id,
          restaurantId: booking.restaurantId._id,
          items: orderItems,
          totalAmount: booking.totalAmount,
          status: 'pending' // kitchen state
        });
      }
    }

    await booking.save();

    // Trigger Notification creation
    const customerNotification = await Notification.create({
      userId: booking.userId._id,
      title: `Reservation ${status.charAt(0).toUpperCase() + status.slice(1)}`,
      message: `Your booking at ${restaurant.name} for ${new Date(booking.bookingDate).toLocaleDateString()} has been ${status}.`,
      type: 'booking'
    });

    // Notify customer real-time
    sendToUser(booking.userId._id.toString(), 'bookingStatusUpdate', booking);

    // Send confirmation email
    const emailSubject = `SmartDine - Reservation ${status.charAt(0).toUpperCase() + status.slice(1)}`;
    const emailBody = `Hi ${booking.userId.name},\n\nYour reservation request at ${restaurant.name} on ${new Date(booking.bookingDate).toLocaleDateString()} at ${booking.timeSlot} has been ${status.toUpperCase()}.\n\nThank you,\nSmartDine Team`;
    await sendMail({
      to: booking.userId.email,
      subject: emailSubject,
      text: emailBody
    });

    res.json({ success: true, data: booking });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Generate and Download invoice PDF for booking
 * @route   GET /api/bookings/:id/invoice
 * @access  Private
 */
const downloadBookingInvoice = async (req, res, next) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate('restaurantId')
      .populate('tableId')
      .populate('userId', 'name email phone')
      .populate('preOrderItems.menuItemId');

    if (!booking) {
      return res.status(404).json({ success: false, message: 'Booking not found' });
    }

    const restaurant = booking.restaurantId;
    const isOwner = restaurant && restaurant.ownerId.toString() === req.user._id.toString();
    const isCustomer = booking.userId._id.toString() === req.user._id.toString();
    const isAdmin = req.user.role === 'admin';

    if (!isOwner && !isCustomer && !isAdmin) {
      return res.status(403).json({ success: false, message: 'Not authorized to download this invoice' });
    }

    // Set Response Headers
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=invoice-${booking._id.toString().substring(0,8)}.pdf`
    );

    // Generate PDF and pipe to response
    generateInvoicePDF(booking, restaurant, booking.userId, res);

  } catch (error) {
    next(error);
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBookingById,
  getRestaurantBookings,
  updateBookingStatus,
  downloadBookingInvoice,
};

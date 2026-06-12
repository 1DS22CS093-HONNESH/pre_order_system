const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');

// Load models
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Table = require('../models/Table');
const Menu = require('../models/Menu');
const Booking = require('../models/Booking');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const Review = require('../models/Review');
const Notification = require('../models/Notification');

dotenv.config({ path: `${__dirname}/../../.env` });

const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/smart-restaurant');
    console.log('Database connected for seeding...');
  } catch (error) {
    console.error('Error connecting for seed:', error.message);
    process.exit(1);
  }
};

const clearData = async () => {
  try {
    await User.deleteMany({});
    await Restaurant.deleteMany({});
    await Table.deleteMany({});
    await Menu.deleteMany({});
    await Booking.deleteMany({});
    await Order.deleteMany({});
    await Payment.deleteMany({});
    await Review.deleteMany({});
    await Notification.deleteMany({});
    console.log('Database cleared...');
  } catch (error) {
    console.error('Error clearing database:', error.message);
  }
};

const seedData = async () => {
  try {
    await connectDB();
    await clearData();

    console.log('Seeding database...');

    // 1. Create Users
    const users = await User.create([
      {
        name: 'Admin User',
        email: 'admin@smartdine.com',
        password: 'password123',
        role: 'admin',
        phone: '9999999999'
      },
      {
        name: 'John Owner',
        email: 'owner@smartdine.com',
        password: 'password123',
        role: 'owner',
        phone: '8888888888'
      },
      {
        name: 'Alice Customer',
        email: 'customer@smartdine.com',
        password: 'password123',
        role: 'customer',
        phone: '7777777777',
        preferences: {
          dietary: 'Veg',
          favoriteCuisines: ['Italian', 'Continental']
        }
      }
    ]);

    const admin = users[0];
    const owner = users[1];
    const customer = users[2];

    console.log('Users created successfully.');

    // 2. Create Restaurants
    const restaurants = await Restaurant.create([
      {
        ownerId: owner._id,
        name: 'The Gourmet Pavilion',
        cuisine: ['Italian', 'Continental', 'Desserts'],
        location: 'Mumbai',
        address: '102 Premium Galleria, Bandra West, Mumbai',
        coordinates: { latitude: 19.0596, longitude: 72.8295 },
        description: 'An elegant dining space offering artisanal pasta, wood-fired pizzas, and exquisite Italian desserts. Ideal for family gatherings and candlelight dinners.',
        website: 'https://gourmetpavilion.smartdine.com',
        image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=800',
        businessHours: { open: '11:00', close: '23:00' },
        averageRating: 4.8,
        totalReviews: 1,
        crowdPredictions: {
          peakHours: [13, 14, 19, 20, 21],
          busyDays: ['Friday', 'Saturday', 'Sunday']
        }
      },
      {
        ownerId: owner._id,
        name: 'Spicy Symphony',
        cuisine: ['Chinese', 'Thai', 'Asian Fusion'],
        location: 'Delhi',
        address: 'G-14 Connaught Place, Inner Circle, New Delhi',
        coordinates: { latitude: 28.6304, longitude: 77.2177 },
        description: 'Experience a dramatic fusion of traditional Szechuan spices and contemporary Thai flavors, orchestrated by our master chef.',
        website: 'https://spicysymphony.smartdine.com',
        image: 'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&q=80&w=800',
        businessHours: { open: '12:00', close: '22:30' },
        averageRating: 4.5,
        totalReviews: 1,
        crowdPredictions: {
          peakHours: [12, 13, 19, 20],
          busyDays: ['Thursday', 'Friday', 'Saturday']
        }
      },
      {
        ownerId: owner._id,
        name: 'Coastal Cravings',
        cuisine: ['Seafood', 'Continental'],
        location: 'Mumbai',
        address: '45 Marine Drive, Mumbai',
        coordinates: { latitude: 18.9402, longitude: 72.8236 },
        description: 'Enjoy the freshest catch of the day with stunning coastal views. Famous for Mangalorean fish curries and grilled tiger prawns.',
        website: 'https://coastalcravings.smartdine.com',
        image: 'https://images.unsplash.com/photo-1551218808-94e220e0b490?auto=format&fit=crop&q=80&w=800',
        businessHours: { open: '11:30', close: '23:00' },
        averageRating: 4.6,
        totalReviews: 0,
        crowdPredictions: {
          peakHours: [13, 14, 20, 21],
          busyDays: ['Friday', 'Saturday', 'Sunday']
        }
      },
      {
        ownerId: owner._id,
        name: 'The Golden Leaf',
        cuisine: ['North Indian', 'Desserts'],
        location: 'Delhi',
        address: '12 Chandni Chowk, Delhi',
        coordinates: { latitude: 28.6506, longitude: 77.2303 },
        description: 'A royal heritage fine-dining experience. Serving rich Mughlai gravies, slow-cooked biryanis, and traditional clay-oven tandoors.',
        website: 'https://goldenleaf.smartdine.com',
        image: 'https://images.unsplash.com/photo-1585938338996-591e0a44cfc1?auto=format&fit=crop&q=80&w=800',
        businessHours: { open: '12:30', close: '23:30' },
        averageRating: 4.7,
        totalReviews: 0,
        crowdPredictions: {
          peakHours: [19, 20, 21, 22],
          busyDays: ['Wednesday', 'Saturday', 'Sunday']
        }
      },
      {
        ownerId: owner._id,
        name: 'Silicon Valley Cafe',
        cuisine: ['Continental', 'Asian Fusion'],
        location: 'Bangalore',
        address: '789 100 Feet Rd, Indiranagar, Bengaluru',
        coordinates: { latitude: 12.9716, longitude: 77.5946 },
        description: 'A trendy tech-themed bistro offering gourmet burgers, freshly brewed coffees, and healthy poke bowls. High-speed WiFi and open workspace.',
        website: 'https://siliconvalleycafe.smartdine.com',
        image: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&q=80&w=800',
        businessHours: { open: '09:00', close: '22:00' },
        averageRating: 4.4,
        totalReviews: 0,
        crowdPredictions: {
          peakHours: [9, 10, 13, 14, 18, 19],
          busyDays: ['Monday', 'Wednesday', 'Friday']
        }
      }
    ]);

    const rest1 = restaurants[0];
    const rest2 = restaurants[1];
    const rest3 = restaurants[2];
    const rest4 = restaurants[3];
    const rest5 = restaurants[4];

    console.log('Restaurants seeded successfully.');

    // 3. Create Tables
    const tables = await Table.create([
      // Restaurant 1 tables
      { restaurantId: rest1._id, tableNumber: 'T-1', capacity: 2, status: 'available' },
      { restaurantId: rest1._id, tableNumber: 'T-2', capacity: 4, status: 'available' },
      { restaurantId: rest1._id, tableNumber: 'T-3', capacity: 4, status: 'available' },
      { restaurantId: rest1._id, tableNumber: 'T-4', capacity: 6, status: 'available' },
      { restaurantId: rest1._id, tableNumber: 'T-5', capacity: 8, status: 'available' },
      // Restaurant 2 tables
      { restaurantId: rest2._id, tableNumber: 'S-1', capacity: 2, status: 'available' },
      { restaurantId: rest2._id, tableNumber: 'S-2', capacity: 4, status: 'available' },
      { restaurantId: rest2._id, tableNumber: 'S-3', capacity: 6, status: 'available' },
      // Restaurant 3 tables
      { restaurantId: rest3._id, tableNumber: 'C-1', capacity: 2, status: 'available' },
      { restaurantId: rest3._id, tableNumber: 'C-2', capacity: 4, status: 'available' },
      { restaurantId: rest3._id, tableNumber: 'C-3', capacity: 6, status: 'available' },
      // Restaurant 4 tables
      { restaurantId: rest4._id, tableNumber: 'G-1', capacity: 2, status: 'available' },
      { restaurantId: rest4._id, tableNumber: 'G-2', capacity: 4, status: 'available' },
      { restaurantId: rest4._id, tableNumber: 'G-3', capacity: 8, status: 'available' },
      // Restaurant 5 tables
      { restaurantId: rest5._id, tableNumber: 'V-1', capacity: 2, status: 'available' },
      { restaurantId: rest5._id, tableNumber: 'V-2', capacity: 4, status: 'available' },
      { restaurantId: rest5._id, tableNumber: 'V-3', capacity: 4, status: 'available' }
    ]);

    console.log('Tables seeded successfully.');

    // 4. Create Menu Items
    const menuItems = await Menu.create([
      // Gourmet Pavilion Items (Italian/Continental)
      {
        restaurantId: rest1._id,
        name: 'Truffle Mushroom Risotto',
        description: 'Creamy arborio rice cooked with wild mushrooms, white wine, parmesan, and finished with exotic black truffle oil.',
        price: 499,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1476124369491-e7addf5db371?auto=format&fit=crop&q=80&w=800',
        isVeg: true,
        isSpicy: false,
        aiTags: ['Chef Special', 'Gluten-Free', 'Vegetarian', 'Premium']
      },
      {
        restaurantId: rest1._id,
        name: 'Woodfired Margherita Pizza',
        description: 'Hand-stretched sourdough topped with San Marzano tomato sauce, fresh buffalo mozzarella, fresh basil, and extra virgin olive oil.',
        price: 399,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?auto=format&fit=crop&q=80&w=800',
        isVeg: true,
        isSpicy: false,
        aiTags: ['Classic', 'Vegetarian', 'Best Seller']
      },
      {
        restaurantId: rest1._id,
        name: 'Aglio Olio Spaghetti',
        description: 'Tossed with thinly sliced garlic cloves, dried chili flakes, Italian parsley, and premium extra virgin olive oil.',
        price: 349,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1546548970-71785318a17b?auto=format&fit=crop&q=80&w=800',
        isVeg: true,
        isSpicy: true,
        aiTags: ['Spicy', 'Vegetarian', 'Quick Meal']
      },
      {
        restaurantId: rest1._id,
        name: 'Classic Tiramisu',
        description: 'Layers of espresso-dipped ladyfingers and creamy mascarpone filling, dusted with premium dark cocoa powder.',
        price: 249,
        category: 'Desserts',
        image: 'https://images.unsplash.com/photo-1571877227200-a0d98ea607e9?auto=format&fit=crop&q=80&w=800',
        isVeg: true,
        isSpicy: false,
        aiTags: ['Signature Dessert', 'Sweet']
      },

      // Spicy Symphony Items (Asian)
      {
        restaurantId: rest2._id,
        name: 'Szechuan Chili Chicken',
        description: 'Stir-fried chicken tossed in fiery house Szechuan sauce with bell peppers, onions, dry red chilies, and roasted peanuts.',
        price: 379,
        category: 'Starters',
        image: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?auto=format&fit=crop&q=80&w=800',
        isVeg: false,
        isSpicy: true,
        aiTags: ['Spicy', 'Chef Special', 'High Protein']
      },
      {
        restaurantId: rest2._id,
        name: 'Vegetarian Pad Thai',
        description: 'Flat rice noodles stir-fried with firm tofu, bean sprouts, crushed peanuts, chives, and our special sweet-savory tamarind sauce.',
        price: 329,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1626804475315-86408226027a?auto=format&fit=crop&q=80&w=800',
        isVeg: true,
        isSpicy: false,
        aiTags: ['Vegan Friendly', 'Vegetarian', 'Noodles']
      },

      // Coastal Cravings (Seafood)
      {
        restaurantId: rest3._id,
        name: 'Butter Garlic Prawns',
        description: 'Jumbo prawns sautéed in rich garlic butter sauce, dynamic seasoning and fresh spring onions.',
        price: 549,
        category: 'Starters',
        image: 'https://images.unsplash.com/photo-1534422298391-e4f8c172dddb?auto=format&fit=crop&q=80&w=800',
        isVeg: false,
        isSpicy: false,
        aiTags: ['Signature', 'Seafood', 'Best Seller']
      },
      {
        restaurantId: rest3._id,
        name: 'Mangalorean Fish Curry',
        description: 'Traditional surmai fish simmered in a coconut milk base with tamarind and red chilies.',
        price: 479,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&q=80&w=800',
        isVeg: false,
        isSpicy: true,
        aiTags: ['Local Classic', 'Spicy']
      },

      // The Golden Leaf (North Indian)
      {
        restaurantId: rest4._id,
        name: 'Paneer Lababdar',
        description: 'Fresh cottage cheese cubes cooked in a sweet-savory tomato, cashew, and onion gravy.',
        price: 389,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?auto=format&fit=crop&q=80&w=800',
        isVeg: true,
        isSpicy: false,
        aiTags: ['Vegetarian', 'Rich Creamy']
      },
      {
        restaurantId: rest4._id,
        name: 'Mughlai Mutton Biryani',
        description: 'Fragrant basmati rice layered with tender mutton marinated in rich spices, slow-cooked on dum.',
        price: 529,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&q=80&w=800',
        isVeg: false,
        isSpicy: true,
        aiTags: ['Classic Dum', 'Premium']
      },

      // Silicon Valley Cafe (Continental/Fusion)
      {
        restaurantId: rest5._id,
        name: 'Truffle Parmesan Fries',
        description: 'Crispy skin-on french fries tossed with real white truffle oil, grated aged parmesan, and fresh herbs.',
        price: 189,
        category: 'Starters',
        image: 'https://images.unsplash.com/photo-1573080496219-bb080dd4f877?auto=format&fit=crop&q=80&w=800',
        isVeg: true,
        isSpicy: false,
        aiTags: ['Snack', 'Quick Bite']
      },
      {
        restaurantId: rest5._id,
        name: 'Avocado Toast & Poached Egg',
        description: 'Sourdough toast topped with crushed Haas avocados, cherry tomatoes, feta cheese, and a organic soft poached egg.',
        price: 299,
        category: 'Main Course',
        image: 'https://images.unsplash.com/photo-1541532713592-79a0317b6b77?auto=format&fit=crop&q=80&w=800',
        isVeg: false,
        isSpicy: false,
        aiTags: ['Healthy', 'Breakfast', 'Popular']
      }
    ]);

    console.log('Menu items seeded successfully.');

    // 5. Create Reviews
    await Review.create([
      {
        userId: customer._id,
        restaurantId: rest1._id,
        rating: 5,
        comment: 'Absolutely delightful dinner! The Margherita pizza had the perfect char and the tiramisu was heavenly. Definitely booking again.',
        reply: 'Thank you Alice! We are thrilled you enjoyed the woodfired pizzas and tiramisu. Hope to host you again soon!'
      },
      {
        userId: customer._id,
        restaurantId: rest2._id,
        rating: 4,
        comment: 'Very authentic Asian tastes. The Szechuan chicken was extremely spicy and flavorful, just how I like it. Friendly staff.'
      }
    ]);

    console.log('Reviews seeded successfully.');

    // 6. Create Booking & Pre-Order
    const bookingDate = new Date();
    bookingDate.setDate(bookingDate.getDate() + 2); // 2 days from now
    bookingDate.setHours(0,0,0,0);

    const booking = await Booking.create({
      userId: customer._id,
      restaurantId: rest1._id,
      tableId: tables[1]._id, // T-2
      bookingDate: bookingDate,
      timeSlot: '20:00',
      guestCount: 2,
      status: 'confirmed',
      preOrderItems: [
        {
          menuItemId: menuItems[1]._id, // Margherita Pizza
          quantity: 1,
          price: 399
        },
        {
          menuItemId: menuItems[3]._id, // Tiramisu
          quantity: 1,
          price: 249
        }
      ],
      totalAmount: 648,
      paymentStatus: 'paid'
    });

    const payment = await Payment.create({
      bookingId: booking._id,
      userId: customer._id,
      amount: 648,
      razorpayOrderId: 'order_mock_seed123',
      razorpayPaymentId: 'pay_mock_seed123',
      status: 'captured'
    });

    booking.paymentId = payment._id;
    await booking.save();

    // Create tracking order in kitchen
    await Order.create({
      bookingId: booking._id,
      userId: customer._id,
      restaurantId: rest1._id,
      items: [
        {
          menuItemId: menuItems[1]._id,
          name: menuItems[1].name,
          quantity: 1,
          price: 399
        },
        {
          menuItemId: menuItems[3]._id,
          name: menuItems[3].name,
          quantity: 1,
          price: 249
        }
      ],
      totalAmount: 648,
      status: 'preparing' // currently being prepared in kitchen
    });

    // Create some historical dummy bookings/payments to populate owner charts
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0,0,0,0);

    const prevBooking = await Booking.create({
      userId: customer._id,
      restaurantId: rest1._id,
      tableId: tables[0]._id,
      bookingDate: yesterday,
      timeSlot: '19:00',
      guestCount: 2,
      status: 'completed',
      preOrderItems: [
        {
          menuItemId: menuItems[0]._id,
          quantity: 1,
          price: 499
        }
      ],
      totalAmount: 499,
      paymentStatus: 'paid'
    });

    const prevPayment = await Payment.create({
      bookingId: prevBooking._id,
      userId: customer._id,
      amount: 499,
      razorpayOrderId: 'order_mock_seed000',
      razorpayPaymentId: 'pay_mock_seed000',
      status: 'captured',
      createdAt: yesterday
    });

    prevBooking.paymentId = prevPayment._id;
    await prevBooking.save();

    console.log('Bookings, orders, and payments seeded successfully.');

    // 7. Seed system notifications
    await Notification.create([
      {
        userId: customer._id,
        title: 'Welcome to SmartDine!',
        message: 'Explore and book the best tables, pre-order meals, and enjoy customized dining experiences.',
        type: 'system'
      },
      {
        userId: owner._id,
        title: 'Configure Your Layout',
        message: 'Make sure to configure your tables and update menu listings to start receiving guest reservations.',
        type: 'system'
      }
    ]);

    console.log('Notifications seeded successfully.');
    console.log('Database Seeding Complete!');
    process.exit(0);

  } catch (error) {
    console.error('Seeding error:', error);
    process.exit(1);
  }
};

seedData();

const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema(
  {
    ownerId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    name: {
      type: String,
      required: [true, 'Restaurant name is required'],
      trim: true,
    },
    cuisine: {
      type: [String],
      required: [true, 'At least one cuisine type is required'],
    },
    location: {
      type: String,
      required: [true, 'City or general location is required'],
      trim: true,
    },
    address: {
      type: String,
      required: [true, 'Detailed address is required'],
      trim: true,
    },
    coordinates: {
      latitude: {
        type: Number,
        default: 0,
      },
      longitude: {
        type: Number,
        default: 0,
      },
    },
    description: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      default: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&q=80&w=800',
    },
    businessHours: {
      open: {
        type: String,
        required: true,
        default: '09:00',
      },
      close: {
        type: String,
        required: true,
        default: '22:00',
      },
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
    },
    crowdPredictions: {
      peakHours: {
        type: [Number], // list of busy hours, e.g., [13, 14, 19, 20]
        default: [12, 13, 19, 20, 21],
      },
      busyDays: {
        type: [String], // list of busy days, e.g., ["Friday", "Saturday", "Sunday"]
        default: ['Friday', 'Saturday', 'Sunday'],
      },
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Restaurant', restaurantSchema);

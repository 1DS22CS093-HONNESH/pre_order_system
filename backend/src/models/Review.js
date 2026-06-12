const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
    },
    rating: {
      type: Number,
      required: [true, 'Rating is required'],
      min: 1,
      max: 5,
    },
    comment: {
      type: String,
      required: [true, 'Review comment is required'],
      trim: true,
    },
    reply: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

// Update average rating on restaurant after a review is saved
reviewSchema.post('save', async function () {
  await this.constructor.calculateAverageRating(this.restaurantId);
});

reviewSchema.statics.calculateAverageRating = async function (restaurantId) {
  const stats = await this.aggregate([
    {
      $match: { restaurantId: restaurantId },
    },
    {
      $group: {
        _id: '$restaurantId',
        averageRating: { $avg: '$rating' },
        totalReviews: { $sum: 1 },
      },
    },
  ]);

  try {
    if (stats.length > 0) {
      await mongoose.model('Restaurant').findByIdAndUpdate(restaurantId, {
        averageRating: Math.round(stats[0].averageRating * 10) / 10,
        totalReviews: stats[0].totalReviews,
      });
    } else {
      await mongoose.model('Restaurant').findByIdAndUpdate(restaurantId, {
        averageRating: 0,
        totalReviews: 0,
      });
    }
  } catch (err) {
    console.error('Error updating restaurant average rating:', err);
  }
};

module.exports = mongoose.model('Review', reviewSchema);

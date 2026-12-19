const mongoose = require('mongoose');

// One document per revision session of a topic. Powers the streak and charts.
const reviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  topic: { type: mongoose.Schema.Types.ObjectId, ref: 'Topic', required: true, index: true },
  rating: { type: Number, min: 1, max: 4, required: true },
  stageBefore: { type: Number, required: true },
  stageAfter: { type: Number, required: true },
  reviewedAt: { type: Date, default: Date.now },
});

reviewSchema.index({ user: 1, reviewedAt: -1 });

module.exports = mongoose.model('Review', reviewSchema);

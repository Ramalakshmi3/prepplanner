const mongoose = require('mongoose');
const { CATEGORIES } = require('../config/constants');
const { MAX_STAGE } = require('../services/scheduler');

const topicSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, enum: CATEGORIES, default: 'Other' },
    notes: { type: String, trim: true, maxlength: 2000, default: '' },

    // Scheduling state (changed only by the review endpoint, never by the client)
    stage: { type: Number, min: 0, max: MAX_STAGE, default: 0 },
    nextReviewAt: { type: Date, required: true },
    lastReviewedAt: { type: Date },
    reviewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

// Fast "what is due for this user" queries
topicSchema.index({ user: 1, nextReviewAt: 1 });

module.exports = mongoose.model('Topic', topicSchema);

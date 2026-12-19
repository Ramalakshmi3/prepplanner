const mongoose = require('mongoose');
const Topic = require('../models/Topic');
const Review = require('../models/Review');
const asyncHandler = require('../utils/asyncHandler');
const {
  MAX_STAGE,
  MASTERED_STAGE,
  dayNumber,
  dayStart,
  tzToString,
  computeStreak,
} = require('../services/scheduler');
const { rowsToDayCounts, daysFromCounts, normaliseRatings, recallRate } = require('../services/analytics');

exports.summary = asyncHandler(async (req, res) => {
  const tz = req.tzOffset;
  const tzName = tzToString(tz);
  const user = new mongoose.Types.ObjectId(req.userId);
  const today = dayNumber(new Date(), tz);
  const startToday = dayStart(today, tz);
  const startTomorrow = dayStart(today + 1, tz);
  const since = dayStart(today - 400, tz);
  const thirtyDaysAgo = dayStart(today - 29, tz);
  const inEightDays = dayStart(today + 8, tz);

  const dayGroup = (field) => ({
    $group: {
      _id: { $dateToString: { format: '%Y-%m-%d', date: field, timezone: tzName } },
      count: { $sum: 1 },
    },
  });

  const [
    total,
    dueToday,
    overdue,
    mastered,
    totalReviews,
    categoryRows,
    activityRows,
    upcomingRows,
    ratingRows,
    weakRows,
  ] = await Promise.all([
    Topic.countDocuments({ user }),
    Topic.countDocuments({ user, nextReviewAt: { $lt: startTomorrow } }),
    Topic.countDocuments({ user, nextReviewAt: { $lt: startToday } }),
    Topic.countDocuments({ user, stage: { $gte: MASTERED_STAGE } }),
    Review.countDocuments({ user }),
    Topic.aggregate([
      { $match: { user } },
      { $group: { _id: '$category', count: { $sum: 1 }, avgStage: { $avg: '$stage' } } },
      { $sort: { count: -1, _id: 1 } },
    ]),
    // Reviews per LOCAL calendar day: feeds the streak, 7-day chart and heatmap
    Review.aggregate([{ $match: { user, reviewedAt: { $gte: since } } }, dayGroup('$reviewedAt')]),
    // Topics scheduled for each of the next 7 days (the workload forecast)
    Topic.aggregate([
      { $match: { user, nextReviewAt: { $gte: startTomorrow, $lt: inEightDays } } },
      dayGroup('$nextReviewAt'),
    ]),
    // How the last 30 days of reviews were rated
    Review.aggregate([
      { $match: { user, reviewedAt: { $gte: thirtyDaysAgo } } },
      { $group: { _id: '$rating', count: { $sum: 1 } } },
    ]),
    // Topics the user forgets most often
    Review.aggregate([
      { $match: { user, rating: 1 } },
      { $group: { _id: '$topic', forgotCount: { $sum: 1 } } },
      { $sort: { forgotCount: -1 } },
      { $limit: 5 },
      { $lookup: { from: Topic.collection.name, localField: '_id', foreignField: '_id', as: 'topic' } },
      { $unwind: '$topic' },
      { $project: { _id: 1, forgotCount: 1, title: '$topic.title', category: '$topic.category' } },
    ]),
  ]);

  const activity = rowsToDayCounts(activityRows);
  const ratings = normaliseRatings(ratingRows);

  res.json({
    total,
    dueToday,
    overdue,
    mastered,
    totalReviews,
    reviewsToday: activity[today] || 0,
    streak: computeStreak(Object.keys(activity).map(Number), today),
    last7Days: daysFromCounts(activity, today - 6, 7),
    last84Days: daysFromCounts(activity, today - 83, 84),
    upcoming7: daysFromCounts(rowsToDayCounts(upcomingRows), today + 1, 7),
    ratings,
    recallRate: recallRate(ratings),
    weakTopics: weakRows.map((w) => ({
      id: w._id,
      title: w.title,
      category: w.category,
      forgotCount: w.forgotCount,
    })),
    byCategory: categoryRows.map((r) => ({
      category: r._id,
      count: r.count,
      strength: Math.round((r.avgStage / MAX_STAGE) * 100),
    })),
  });
});

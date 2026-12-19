const Topic = require('../models/Topic');
const Review = require('../models/Review');
const asyncHandler = require('../utils/asyncHandler');
const {
  MASTERED_STAGE,
  dayNumber,
  dayStart,
  initialStage,
  nextReviewDate,
  scheduleAfterReview,
  previewIntervals,
} = require('../services/scheduler');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Everything due today or earlier has nextReviewAt before the start of tomorrow.
const startOfTomorrow = (tz) => dayStart(dayNumber(new Date(), tz) + 1, tz);

exports.list = asyncHandler(async (req, res) => {
  const { category, q, filter } = req.query;
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 10, 1), 50);

  const where = { user: req.userId };
  if (category) where.category = category;
  if (q) where.title = new RegExp(escapeRegex(q), 'i');
  if (filter === 'due') where.nextReviewAt = { $lt: startOfTomorrow(req.tzOffset) };
  if (filter === 'mastered') where.stage = { $gte: MASTERED_STAGE };
  if (filter === 'learning') where.stage = { $lt: MASTERED_STAGE };

  const [items, total] = await Promise.all([
    Topic.find(where)
      .sort({ nextReviewAt: 1, createdAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Topic.countDocuments(where),
  ]);

  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

// The revision queue: most overdue first, each with a "what happens if I rate it" preview.
exports.due = asyncHandler(async (req, res) => {
  const topics = await Topic.find({
    user: req.userId,
    nextReviewAt: { $lt: startOfTomorrow(req.tzOffset) },
  })
    .sort({ nextReviewAt: 1 })
    .limit(100)
    .lean();

  const items = topics.map((t) => ({ ...t, preview: previewIntervals(t.stage) }));
  res.json({ items });
});

exports.create = asyncHandler(async (req, res) => {
  const { title, category, notes, confidence = 3, reviewNow = true } = req.body;
  const tz = req.tzOffset;
  const now = new Date();

  const stage = initialStage(confidence);
  // "Revise today" puts it straight into today's queue; otherwise follow the schedule.
  const nextReviewAt = reviewNow ? dayStart(dayNumber(now, tz), tz) : nextReviewDate(stage, now, tz);

  const topic = await Topic.create({
    user: req.userId,
    title,
    category,
    notes,
    stage,
    nextReviewAt,
  });
  res.status(201).json(topic);
});

exports.update = asyncHandler(async (req, res) => {
  const changes = {};
  ['title', 'category', 'notes'].forEach((key) => {
    if (req.body[key] !== undefined) changes[key] = req.body[key];
  });

  const topic = await Topic.findOneAndUpdate({ _id: req.params.id, user: req.userId }, changes, {
    new: true,
    runValidators: true,
  });
  if (!topic) return res.status(404).json({ message: 'Topic not found' });
  return res.json(topic);
});

exports.remove = asyncHandler(async (req, res) => {
  const topic = await Topic.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!topic) return res.status(404).json({ message: 'Topic not found' });
  await Review.deleteMany({ topic: topic._id, user: req.userId });
  return res.json({ message: 'Deleted' });
});

exports.review = asyncHandler(async (req, res) => {
  const topic = await Topic.findOne({ _id: req.params.id, user: req.userId });
  if (!topic) return res.status(404).json({ message: 'Topic not found' });

  const now = new Date();
  const result = scheduleAfterReview({
    stage: topic.stage,
    rating: req.body.rating,
    now,
    tz: req.tzOffset,
  });

  const stageBefore = topic.stage;
  topic.stage = result.stage;
  topic.nextReviewAt = result.nextReviewAt;
  topic.lastReviewedAt = now;
  topic.reviewCount += 1;
  await topic.save();

  await Review.create({
    user: req.userId,
    topic: topic._id,
    rating: req.body.rating,
    stageBefore,
    stageAfter: result.stage,
    reviewedAt: now,
  });

  res.json({ topic, intervalDays: result.intervalDays });
});

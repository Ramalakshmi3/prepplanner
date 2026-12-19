/**
 * Fills the database with a DEMO account and synthetic revision history,
 * so the dashboard has data for screenshots and demos.
 *
 *   npm run seed
 *
 * Safe to run repeatedly: it only resets the demo user's own data.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../models/User');
const Topic = require('../models/Topic');
const Review = require('../models/Review');
const { buildSeed } = require('./seedData');

const DEMO = { name: 'Demo Student', email: 'demo@preppulse.dev', password: 'demo1234' };

async function main() {
  if (!process.env.MONGO_URI) throw new Error('MONGO_URI is not set. Create server/.env first.');
  await mongoose.connect(process.env.MONGO_URI);

  // Timezone for "days": minutes ahead of UTC. India (default) = 330.
  const tz = Number.isInteger(Number(process.env.SEED_TZ)) ? Number(process.env.SEED_TZ) : 330;

  let user = await User.findOne({ email: DEMO.email });
  if (!user) user = await User.create(DEMO);
  await Promise.all([Topic.deleteMany({ user: user._id }), Review.deleteMany({ user: user._id })]);

  const { topics, reviews } = buildSeed({ tz });
  const created = await Topic.insertMany(topics.map((t) => ({ ...t, user: user._id })));
  await Review.insertMany(
    reviews.map((r) => ({
      user: user._id,
      topic: created[r.topicIndex]._id,
      rating: r.rating,
      stageBefore: r.stageBefore,
      stageAfter: r.stageAfter,
      reviewedAt: r.reviewedAt,
    }))
  );

  console.log(`Demo data ready: ${created.length} topics, ${reviews.length} reviews.`);
  console.log(`Log in with  ${DEMO.email}  /  ${DEMO.password}`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});

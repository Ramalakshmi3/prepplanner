/**
 * Builds a realistic set of DEMO topics and review history (no database access).
 * Used by `npm run seed` so the dashboard has something meaningful to show
 * for screenshots and demos. It is synthetic data, not real usage.
 */
const { dayNumber, dayStart, nextStage } = require('../services/scheduler');

// dueOffset: days from today until the next review (negative = overdue)
// weak: gets extra "Forgot" reviews so it shows up under "Needs attention"
const TOPICS = [
  { title: 'How closures work', category: 'JavaScript', stage: 3, dueOffset: 14, notes: 'A function remembers variables from the scope where it was created, even after that scope has finished.' },
  { title: 'Promises vs async/await', category: 'JavaScript', stage: 4, dueOffset: 25, notes: 'async/await is syntax over promises. await pauses the function, not the thread. Use try/catch for errors.' },
  { title: 'useEffect and cleanup', category: 'React', stage: 1, dueOffset: 0, notes: 'Runs after render. The dependency array controls re-runs. Return a cleanup function for timers and listeners.' },
  { title: 'State vs props', category: 'React', stage: 5, dueOffset: 45, notes: 'Props are read-only inputs from a parent. State is owned by the component and triggers re-renders.' },
  { title: 'Virtual DOM and reconciliation', category: 'React', stage: 2, dueOffset: 5, notes: 'React compares the new virtual tree with the old one and applies only the changes. Keys help match list items.' },
  { title: 'Node.js event loop phases', category: 'Node.js', stage: 1, dueOffset: -1, weak: true, notes: 'Timers, pending callbacks, poll, check (setImmediate), close. Microtasks run between phases.' },
  { title: 'Express middleware', category: 'Node.js', stage: 3, dueOffset: 9, notes: 'Functions with (req, res, next). Order matters. Error middleware has four arguments.' },
  { title: 'JWT authentication flow', category: 'Node.js', stage: 2, dueOffset: 2, notes: 'Server signs a token at login. Client sends it in the Authorization header. Server verifies the signature on each request.' },
  { title: 'Indexes in MongoDB', category: 'MongoDB', stage: 1, dueOffset: 0, weak: true, notes: 'Speed up reads, slow down writes. Compound indexes follow field order. Use explain() to check usage.' },
  { title: 'Aggregation pipeline', category: 'MongoDB', stage: 0, dueOffset: 0, notes: 'Stages like $match, $group, $sort, $lookup run in order. Put $match early to use indexes.' },
  { title: 'SQL joins', category: 'SQL', stage: 3, dueOffset: 12, notes: 'INNER returns matches only. LEFT keeps all left rows with NULLs where nothing matches.' },
  { title: 'Big-O of common structures', category: 'DSA', stage: 2, dueOffset: 3, notes: 'Array index O(1), search O(n). Hash map average O(1). Balanced tree O(log n). Sorting O(n log n).' },
  { title: 'Two Sum with a hash map', category: 'DSA', stage: 4, dueOffset: 28, notes: 'Store each number seen. For each x, check whether target - x is already stored. O(n) time.' },
  { title: 'Design a URL shortener', category: 'System Design', stage: 0, dueOffset: 1, notes: 'Generate a short code, store code to URL, redirect with 301/302. Discuss collisions, caching and scale.' },
  { title: 'STAR method for answers', category: 'HR & Behavioural', stage: 5, dueOffset: 50, notes: 'Situation, Task, Action, Result. Keep the action specific and end with a measurable result.' },
  { title: 'Tell me about yourself', category: 'HR & Behavioural', stage: 3, dueOffset: 7, notes: 'Present, past, future in about 90 seconds. Finish by linking to why this role.' },
];

// Small deterministic random generator so the demo data is the same every run.
function makeRandom(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function pickRating(rand) {
  const x = rand();
  if (x < 0.1) return 1; // forgot
  if (x < 0.3) return 2; // hard
  if (x < 0.75) return 3; // good
  return 4; // easy
}

function buildSeed({ now = new Date(), tz = 330, seed = 42, historyDays = 70 } = {}) {
  const rand = makeRandom(seed);
  const today = dayNumber(now, tz);

  const topics = TOPICS.map((t) => ({
    title: t.title,
    category: t.category,
    notes: t.notes,
    stage: t.stage,
    nextReviewAt: dayStart(today + t.dueOffset, tz),
    reviewCount: 0,
    lastReviewedAt: undefined,
  }));

  const reviews = [];
  const addReview = (topicIndex, rating, reviewedAt) => {
    const stageBefore = Math.floor(rand() * 5);
    reviews.push({ topicIndex, rating, stageBefore, stageAfter: nextStage(stageBefore, rating), reviewedAt });
  };

  for (let back = historyDays; back >= 0; back -= 1) {
    const day = today - back;
    // The last 9 days are always active, so there is a visible streak.
    const active = back <= 8 || rand() < 0.65;
    if (!active) continue;

    const count = back === 0 ? 2 : 1 + Math.floor(rand() * 5);
    for (let i = 0; i < count; i += 1) {
      const topicIndex = Math.floor(rand() * topics.length);
      const rating = pickRating(rand);
      const startOfDay = dayStart(day, tz).getTime();
      let reviewedAt;
      if (back === 0) {
        // today: somewhere between midnight and now
        reviewedAt = new Date(startOfDay + rand() * Math.max(now.getTime() - startOfDay - 1, 1));
      } else {
        const minutes = (7 + Math.floor(rand() * 14)) * 60 + Math.floor(rand() * 60);
        reviewedAt = new Date(startOfDay + minutes * 60000);
      }
      addReview(topicIndex, rating, reviewedAt);
    }
  }

  // A few extra "Forgot" ratings for the weak topics
  TOPICS.forEach((t, topicIndex) => {
    if (!t.weak) return;
    for (let k = 0; k < 4; k += 1) {
      const back = 2 + Math.floor(rand() * 25);
      const reviewedAt = new Date(dayStart(today - back, tz).getTime() + (10 * 60 + k * 17) * 60000);
      addReview(topicIndex, 1, reviewedAt);
    }
  });

  reviews.sort((a, b) => a.reviewedAt - b.reviewedAt);

  // Fill in per-topic counters from the generated history
  reviews.forEach((r) => {
    topics[r.topicIndex].reviewCount += 1;
    topics[r.topicIndex].lastReviewedAt = r.reviewedAt;
  });

  return { topics, reviews };
}

module.exports = { TOPICS, buildSeed };

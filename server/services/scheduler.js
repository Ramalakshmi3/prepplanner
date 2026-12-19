/**
 * Spaced-repetition scheduling engine (a simplified Leitner system).
 *
 * Every topic sits in a "stage" from 0 to 5. Each stage has a gap (in days)
 * before the topic should be revised again. Good recall moves a topic up a
 * stage (longer gap); forgetting sends it back to stage 0.
 *
 * These functions are pure (no database, no clock of their own) so they are
 * easy to unit test. "Days" are LOCAL days of the user, so every function that
 * touches dates takes `tz`: the user's offset from UTC in minutes
 * (India = +330).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

const INTERVALS = [1, 3, 7, 14, 30, 60]; // days to wait, by stage
const MAX_STAGE = INTERVALS.length - 1;
const MASTERED_STAGE = 4; // 30+ day gap means the topic is well learned

const RATING = { FORGOT: 1, HARD: 2, GOOD: 3, EASY: 4 };

// How confident the user feels when first adding a topic -> starting stage
const INITIAL_STAGE_BY_CONFIDENCE = { 1: 0, 2: 0, 3: 1, 4: 2, 5: 3 };

/* ---------- day helpers (all timezone-aware) ---------- */

// Whole number of local days since 1970-01-01 for the given instant.
function dayNumber(date, tz = 0) {
  return Math.floor((date.getTime() + tz * MINUTE_MS) / DAY_MS);
}

// The instant at which a given local day starts.
function dayStart(dayNum, tz = 0) {
  return new Date(dayNum * DAY_MS - tz * MINUTE_MS);
}

// "+05:30" style string, as MongoDB's $dateToString expects.
function tzToString(tz = 0) {
  const sign = tz < 0 ? '-' : '+';
  const abs = Math.abs(tz);
  const hh = String(Math.floor(abs / 60)).padStart(2, '0');
  const mm = String(abs % 60).padStart(2, '0');
  return `${sign}${hh}:${mm}`;
}

/* ---------- scheduling ---------- */

function initialStage(confidence) {
  const stage = INITIAL_STAGE_BY_CONFIDENCE[confidence];
  if (stage === undefined) throw new RangeError('confidence must be 1-5');
  return stage;
}

function nextStage(stage, rating) {
  switch (rating) {
    case RATING.FORGOT:
      return 0;
    case RATING.HARD:
      return stage;
    case RATING.GOOD:
      return Math.min(stage + 1, MAX_STAGE);
    case RATING.EASY:
      return Math.min(stage + 2, MAX_STAGE);
    default:
      throw new RangeError('rating must be 1-4');
  }
}

// Start of the local day that is INTERVALS[stage] days after `now`.
function nextReviewDate(stage, now, tz = 0) {
  return dayStart(dayNumber(now, tz) + INTERVALS[stage], tz);
}

function scheduleAfterReview({ stage, rating, now, tz = 0 }) {
  const newStage = nextStage(stage, rating);
  return {
    stage: newStage,
    intervalDays: INTERVALS[newStage],
    nextReviewAt: nextReviewDate(newStage, now, tz),
  };
}

// For the UI: "if I press Forgot/Hard/Good/Easy, when will I see this again?"
function previewIntervals(stage) {
  const out = {};
  Object.values(RATING).forEach((r) => {
    out[r] = INTERVALS[nextStage(stage, r)];
  });
  return out;
}

/* ---------- streak & activity ---------- */

// dayNumbers: any iterable of local day numbers on which a review happened.
// A streak counts consecutive days ending today, or ending yesterday (a streak
// is not broken until a whole day passes with no review).
function computeStreak(dayNumbers, today) {
  const days = new Set(dayNumbers);
  let cursor = days.has(today) ? today : today - 1;
  let streak = 0;
  while (days.has(cursor)) {
    streak += 1;
    cursor -= 1;
  }
  return streak;
}

// countsByDay: { [dayNumber]: count }. Returns the last n days, oldest first.
function lastNDays(countsByDay, today, n) {
  const out = [];
  for (let d = today - n + 1; d <= today; d += 1) {
    const date = new Date(d * DAY_MS).toISOString().slice(0, 10); // local date label
    out.push({ date, count: countsByDay[d] || 0 });
  }
  return out;
}

module.exports = {
  DAY_MS,
  INTERVALS,
  MAX_STAGE,
  MASTERED_STAGE,
  RATING,
  dayNumber,
  dayStart,
  tzToString,
  initialStage,
  nextStage,
  nextReviewDate,
  scheduleAfterReview,
  previewIntervals,
  computeStreak,
  lastNDays,
};

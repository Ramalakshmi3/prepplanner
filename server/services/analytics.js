/**
 * Small pure helpers used by the stats endpoint. Kept separate from the
 * database code so they can be unit tested without MongoDB.
 */
const { DAY_MS } = require('./scheduler');

// MongoDB groups come back as [{ _id: '2026-12-19', count: 3 }, ...] (local dates).
// Turn them into { [localDayNumber]: count }.
function rowsToDayCounts(rows) {
  const out = {};
  rows.forEach((row) => {
    out[Date.parse(`${row._id}T00:00:00Z`) / DAY_MS] = row.count;
  });
  return out;
}

// n consecutive local days starting at startDay, oldest first, zeros filled in.
function daysFromCounts(countsByDay, startDay, n) {
  const out = [];
  for (let d = startDay; d < startDay + n; d += 1) {
    out.push({
      date: new Date(d * DAY_MS).toISOString().slice(0, 10),
      count: countsByDay[d] || 0,
    });
  }
  return out;
}

// [{ _id: 3, count: 5 }, ...] -> { forgot, hard, good, easy } (all keys always present)
function normaliseRatings(rows) {
  const names = { 1: 'forgot', 2: 'hard', 3: 'good', 4: 'easy' };
  const out = { forgot: 0, hard: 0, good: 0, easy: 0 };
  rows.forEach((row) => {
    if (names[row._id]) out[names[row._id]] = row.count;
  });
  return out;
}

// Share of reviews rated Good or Easy, as a whole percentage. null if no reviews.
function recallRate(ratings) {
  const total = ratings.forgot + ratings.hard + ratings.good + ratings.easy;
  if (total === 0) return null;
  return Math.round(((ratings.good + ratings.easy) / total) * 100);
}

module.exports = { rowsToDayCounts, daysFromCounts, normaliseRatings, recallRate };

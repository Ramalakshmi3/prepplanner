const { buildSeed, TOPICS } = require('../scripts/seedData');
const { computeStreak, dayNumber } = require('../services/scheduler');

const TZ = 330;
const NOW = new Date('2026-12-19T09:50:00+05:30');

describe('buildSeed (demo data)', () => {
  const { topics, reviews } = buildSeed({ now: NOW, tz: TZ });

  test('creates every demo topic with a valid stage and schedule', () => {
    expect(topics).toHaveLength(TOPICS.length);
    topics.forEach((t) => {
      expect(t.stage >= 0 && t.stage <= 5).toBe(true);
      expect(t.nextReviewAt instanceof Date).toBe(true);
    });
  });

  test('is deterministic', () => {
    const again = buildSeed({ now: NOW, tz: TZ });
    expect(again.reviews.length).toBe(reviews.length);
    expect(again.reviews[0].reviewedAt.getTime()).toBe(reviews[0].reviewedAt.getTime());
  });

  test('has no reviews in the future', () => {
    reviews.forEach((r) => expect(r.reviewedAt.getTime() <= NOW.getTime()).toBe(true));
  });

  test('gives a visible streak that includes today', () => {
    const days = reviews.map((r) => dayNumber(r.reviewedAt, TZ));
    const today = dayNumber(NOW, TZ);
    expect(days.includes(today)).toBe(true);
    expect(computeStreak(days, today) >= 9).toBe(true);
  });

  test('uses every rating and keeps them valid', () => {
    const seen = new Set(reviews.map((r) => r.rating));
    expect([1, 2, 3, 4].every((r) => seen.has(r))).toBe(true);
    reviews.forEach((r) => expect(r.stageAfter >= 0 && r.stageAfter <= 5).toBe(true));
  });

  test('review counters match the history', () => {
    const total = topics.reduce((sum, t) => sum + t.reviewCount, 0);
    expect(total).toBe(reviews.length);
  });

  test('leaves some topics due today or overdue, and some in the coming week', () => {
    const today = dayNumber(NOW, TZ);
    const dueNow = topics.filter((t) => dayNumber(t.nextReviewAt, TZ) <= today).length;
    const thisWeek = topics.filter((t) => {
      const d = dayNumber(t.nextReviewAt, TZ) - today;
      return d >= 1 && d <= 7;
    }).length;
    expect(dueNow >= 3).toBe(true);
    expect(thisWeek >= 3).toBe(true);
  });
});

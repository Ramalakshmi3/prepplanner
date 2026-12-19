const {
  INTERVALS,
  MAX_STAGE,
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
} = require('../services/scheduler');

describe('initialStage', () => {
  test('maps self-rated confidence to a starting stage', () => {
    expect([1, 2, 3, 4, 5].map(initialStage)).toEqual([0, 0, 1, 2, 3]);
  });

  test('rejects out-of-range confidence', () => {
    expect(() => initialStage(0)).toThrow(RangeError);
    expect(() => initialStage(6)).toThrow(RangeError);
  });
});

describe('nextStage', () => {
  test('Forgot always resets to stage 0', () => {
    expect(nextStage(4, RATING.FORGOT)).toBe(0);
  });

  test('Hard keeps the same stage', () => {
    expect(nextStage(2, RATING.HARD)).toBe(2);
  });

  test('Good moves up one stage, Easy moves up two', () => {
    expect(nextStage(1, RATING.GOOD)).toBe(2);
    expect(nextStage(1, RATING.EASY)).toBe(3);
  });

  test('never goes above the highest stage', () => {
    expect(nextStage(MAX_STAGE, RATING.GOOD)).toBe(MAX_STAGE);
    expect(nextStage(MAX_STAGE - 1, RATING.EASY)).toBe(MAX_STAGE);
  });

  test('rejects an invalid rating', () => {
    expect(() => nextStage(1, 9)).toThrow(RangeError);
  });
});

describe('date helpers', () => {
  test('dayStart is the inverse of dayNumber', () => {
    const now = new Date('2026-12-19T10:00:00Z');
    expect(dayStart(dayNumber(now, 0), 0).toISOString()).toBe('2026-12-19T00:00:00.000Z');
  });

  test('tzToString formats offsets for MongoDB', () => {
    expect(tzToString(330)).toBe('+05:30');
    expect(tzToString(0)).toBe('+00:00');
    expect(tzToString(-300)).toBe('-05:00');
  });
});

describe('nextReviewDate', () => {
  test('is the start of the day, N days ahead (UTC)', () => {
    const now = new Date('2026-12-19T10:00:00Z');
    // stage 1 = 3 days
    expect(nextReviewDate(1, now, 0).toISOString()).toBe('2026-12-22T00:00:00.000Z');
  });

  test('respects the user timezone (India, UTC+05:30)', () => {
    // 20:00 UTC on 19 Dec is already 01:30 on 20 Dec in India.
    const now = new Date('2026-12-19T20:00:00Z');
    // stage 0 = 1 day -> 21 Dec 00:00 IST = 20 Dec 18:30 UTC
    expect(nextReviewDate(0, now, 330).toISOString()).toBe('2026-12-20T18:30:00.000Z');
  });
});

describe('scheduleAfterReview', () => {
  const now = new Date('2026-12-19T10:00:00Z');

  test('Good on stage 1 -> stage 2, back in 7 days', () => {
    const r = scheduleAfterReview({ stage: 1, rating: RATING.GOOD, now, tz: 0 });
    expect(r.stage).toBe(2);
    expect(r.intervalDays).toBe(7);
    expect(r.nextReviewAt.toISOString()).toBe('2026-12-26T00:00:00.000Z');
  });

  test('Forgot on stage 4 -> stage 0, back tomorrow', () => {
    const r = scheduleAfterReview({ stage: 4, rating: RATING.FORGOT, now, tz: 0 });
    expect(r.stage).toBe(0);
    expect(r.intervalDays).toBe(1);
    expect(r.nextReviewAt.toISOString()).toBe('2026-12-20T00:00:00.000Z');
  });
});

describe('previewIntervals', () => {
  test('lists the gap for every rating', () => {
    const p = previewIntervals(1);
    expect(p[RATING.FORGOT]).toBe(INTERVALS[0]);
    expect(p[RATING.HARD]).toBe(INTERVALS[1]);
    expect(p[RATING.GOOD]).toBe(INTERVALS[2]);
    expect(p[RATING.EASY]).toBe(INTERVALS[3]);
  });
});

describe('computeStreak', () => {
  test('counts consecutive days ending today', () => {
    expect(computeStreak([10, 9, 8, 6], 10)).toBe(3);
  });

  test('a streak survives until the day ends (yesterday still counts)', () => {
    expect(computeStreak([10, 9], 11)).toBe(2);
  });

  test('is broken after a full missed day', () => {
    expect(computeStreak([10, 9], 12)).toBe(0);
  });

  test('is 0 with no reviews', () => {
    expect(computeStreak([], 10)).toBe(0);
  });
});

describe('lastNDays', () => {
  test('returns n entries, oldest first, with zeros filled in', () => {
    const today = dayNumber(new Date('2026-12-19T10:00:00Z'), 0);
    const out = lastNDays({ [today]: 4, [today - 2]: 1 }, today, 7);
    expect(out).toHaveLength(7);
    expect(out[0].date).toBe('2026-12-13');
    expect(out[6]).toEqual({ date: '2026-12-19', count: 4 });
    expect(out[4]).toEqual({ date: '2026-12-17', count: 1 });
    expect(out[5].count).toBe(0);
  });
});

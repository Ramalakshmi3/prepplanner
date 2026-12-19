const { rowsToDayCounts, daysFromCounts, normaliseRatings, recallRate } = require('../services/analytics');
const { DAY_MS } = require('../services/scheduler');

const dayOf = (iso) => Date.parse(`${iso}T00:00:00Z`) / DAY_MS;

describe('rowsToDayCounts', () => {
  test('converts date strings to day numbers', () => {
    const out = rowsToDayCounts([{ _id: '2026-12-19', count: 3 }, { _id: '2026-12-18', count: 1 }]);
    expect(out[dayOf('2026-12-19')]).toBe(3);
    expect(out[dayOf('2026-12-18')]).toBe(1);
  });

  test('empty input gives an empty object', () => {
    expect(rowsToDayCounts([])).toEqual({});
  });
});

describe('daysFromCounts', () => {
  test('lists n days forward from the start day with zeros filled in', () => {
    const start = dayOf('2026-12-20');
    const out = daysFromCounts({ [start]: 2, [start + 2]: 5 }, start, 4);
    expect(out).toEqual([
      { date: '2026-12-20', count: 2 },
      { date: '2026-12-21', count: 0 },
      { date: '2026-12-22', count: 5 },
      { date: '2026-12-23', count: 0 },
    ]);
  });

  test('can build a window of 84 days', () => {
    expect(daysFromCounts({}, dayOf('2026-10-01'), 84)).toHaveLength(84);
  });
});

describe('normaliseRatings', () => {
  test('maps rating numbers to names and fills missing ones with 0', () => {
    expect(normaliseRatings([{ _id: 3, count: 5 }, { _id: 1, count: 2 }])).toEqual({
      forgot: 2,
      hard: 0,
      good: 5,
      easy: 0,
    });
  });

  test('ignores unknown ratings', () => {
    expect(normaliseRatings([{ _id: 9, count: 4 }])).toEqual({ forgot: 0, hard: 0, good: 0, easy: 0 });
  });
});

describe('recallRate', () => {
  test('is null when there are no reviews', () => {
    expect(recallRate({ forgot: 0, hard: 0, good: 0, easy: 0 })).toBeNull();
  });

  test('is the share of Good and Easy ratings, rounded', () => {
    expect(recallRate({ forgot: 1, hard: 2, good: 5, easy: 2 })).toBe(70);
    expect(recallRate({ forgot: 0, hard: 0, good: 1, easy: 0 })).toBe(100);
  });
});

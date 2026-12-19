const DAY_MS = 24 * 60 * 60 * 1000;

// Whole local days since 1970 (uses the browser's own timezone).
const localDay = (d) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / DAY_MS);

// Returns { text, tone } describing when a topic is next due.
export function describeDue(isoDate) {
  const diff = localDay(new Date(isoDate)) - localDay(new Date());
  if (diff < 0) return { text: `Overdue by ${-diff} day${diff === -1 ? '' : 's'}`, tone: 'late' };
  if (diff === 0) return { text: 'Due today', tone: 'today' };
  if (diff === 1) return { text: 'Tomorrow', tone: 'later' };
  return { text: `In ${diff} days`, tone: 'later' };
}

export const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;

export const todayLabel = () =>
  new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' });

export const formatDate = (isoDate) =>
  new Date(isoDate).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });

// Friendly label for how well a topic is learned, based on its stage (0-5).
export function levelFor(stage) {
  if (stage >= 4) return { key: 'mastered', label: 'Mastered' };
  if (stage === 3) return { key: 'strong', label: 'Strong' };
  if (stage >= 1) return { key: 'learning', label: 'Learning' };
  return { key: 'new', label: 'New' };
}

export const weekday = (isoDay) =>
  new Date(`${isoDay}T00:00:00`).toLocaleDateString(undefined, { weekday: 'short' });

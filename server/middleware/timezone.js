// The browser sends its UTC offset in minutes (India = 330) in X-TZ-Offset.
// We use it to decide where a user's "today" starts and ends.
// Anything missing or out of range falls back to UTC (0).
module.exports = function timezone(req, res, next) {
  const raw = Number(req.headers['x-tz-offset']);
  req.tzOffset = Number.isInteger(raw) && Math.abs(raw) <= 14 * 60 ? raw : 0;
  next();
};

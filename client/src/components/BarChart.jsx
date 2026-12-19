import { weekday } from '../utils/dates.js';

/**
 * Simple SVG bar chart (no chart library).
 *   variant="past"     - last 7 days, today's bar highlighted
 *   variant="upcoming" - next 7 days, first label reads "Tomorrow"
 */
export default function BarChart({ data, variant = 'past', label = 'Chart' }) {
  const W = 560;
  const H = 190;
  const padTop = 24;
  const padBottom = 28;
  const max = Math.max(1, ...data.map((d) => d.count));
  const slot = W / data.length;
  const barW = slot * 0.5;
  const chartH = H - padTop - padBottom;
  const past = variant === 'past';

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="bar-chart" role="img" aria-label={label}>
      <line x1="0" x2={W} y1={H - padBottom} y2={H - padBottom} className="axis" />
      {data.map((d, i) => {
        const h = (d.count / max) * chartH;
        const x = i * slot + (slot - barW) / 2;
        const highlight = past && i === data.length - 1;
        const text = past ? (highlight ? 'Today' : weekday(d.date)) : i === 0 ? 'Tmrw' : weekday(d.date);
        const barClass = past ? (highlight ? 'bar bar-today' : 'bar') : 'bar bar-upcoming';
        return (
          <g key={d.date}>
            <rect x={x} y={H - padBottom - h} width={barW} height={Math.max(h, d.count ? 2 : 0)} rx="6" className={barClass} />
            {d.count > 0 && (
              <text x={x + barW / 2} y={H - padBottom - h - 6} textAnchor="middle" className="bar-value">
                {d.count}
              </text>
            )}
            <text x={x + barW / 2} y={H - 8} textAnchor="middle" className="bar-label">
              {text}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

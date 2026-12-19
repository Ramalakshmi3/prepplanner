const PARTS = [
  { key: 'forgot', label: 'Forgot', cls: 'rb-forgot' },
  { key: 'hard', label: 'Hard', cls: 'rb-hard' },
  { key: 'good', label: 'Good', cls: 'rb-good' },
  { key: 'easy', label: 'Easy', cls: 'rb-easy' },
];

// Stacked bar showing how recent reviews were rated, with a legend underneath.
export default function RecallBar({ ratings }) {
  const total = PARTS.reduce((sum, p) => sum + ratings[p.key], 0);

  if (total === 0) {
    return (
      <div className="chart-empty">
        <strong>No ratings yet</strong>
        <span>Your recall quality will show here after your first reviews.</span>
      </div>
    );
  }

  const pct = (n) => Math.round((n / total) * 100);

  return (
    <>
      <div className="recall-bar" role="img" aria-label="Share of each rating in the last 30 days">
        {PARTS.map((p) =>
          ratings[p.key] > 0 ? (
            <span
              key={p.key}
              className={`recall-seg ${p.cls}`}
              style={{ width: `${(ratings[p.key] / total) * 100}%` }}
              title={`${p.label}: ${ratings[p.key]}`}
            />
          ) : null
        )}
      </div>
      <ul className="recall-legend">
        {PARTS.map((p) => (
          <li key={p.key}>
            <i className={`recall-dot ${p.cls}`} />
            <span>{p.label}</span>
            <b>{ratings[p.key]}</b>
            <small>{pct(ratings[p.key])}%</small>
          </li>
        ))}
      </ul>
    </>
  );
}

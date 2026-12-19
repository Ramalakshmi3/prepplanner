// GitHub-style activity grid: one square per day, columns are weeks (Sunday at the top).
const level = (count) => (count === 0 ? 0 : count < 2 ? 1 : count < 4 ? 2 : count < 7 ? 3 : 4);

export default function Heatmap({ days }) {
  const firstWeekday = new Date(`${days[0].date}T00:00:00`).getDay(); // 0 = Sunday
  const cells = [...Array(firstWeekday).fill(null), ...days];

  return (
    <div className="heatmap-block">
      <div className="heatmap-wrap">
        <div className="heatmap-days" aria-hidden="true">
          <span style={{ gridRow: 2 }}>Mon</span>
          <span style={{ gridRow: 4 }}>Wed</span>
          <span style={{ gridRow: 6 }}>Fri</span>
        </div>
        <div className="heatmap" role="img" aria-label="Reviews per day over the last 12 weeks">
          {cells.map((cell, i) =>
            cell ? (
              <span
                key={cell.date}
                className={`hm hm-${level(cell.count)}`}
                title={`${cell.count} review${cell.count === 1 ? '' : 's'} on ${cell.date}`}
              />
            ) : (
              <span key={`pad-${i}`} className="hm hm-pad" />
            )
          )}
        </div>
      </div>
      <div className="heatmap-legend">
        <span>Less</span>
        {[0, 1, 2, 3, 4].map((l) => <span key={l} className={`hm hm-${l}`} />)}
        <span>More</span>
      </div>
    </div>
  );
}

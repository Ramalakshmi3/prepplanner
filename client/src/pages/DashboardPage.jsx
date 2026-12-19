import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import BarChart from '../components/BarChart.jsx';
import Heatmap from '../components/Heatmap.jsx';
import RecallBar from '../components/RecallBar.jsx';
import { plural } from '../utils/dates.js';

export default function DashboardPage() {
  const [stats, setStats] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.stats().then(setStats).catch((err) => setError(err.message));
  }, []);

  if (error) return <div className="page"><div className="alert">{error}</div></div>;
  if (!stats) return <p className="page-loading">Loading…</p>;

  const weekTotal = stats.last7Days.reduce((sum, d) => sum + d.count, 0);
  const upcomingTotal = stats.upcoming7.reduce((sum, d) => sum + d.count, 0);
  const activeDays = stats.last84Days.filter((d) => d.count > 0).length;

  const cards = [
    { label: 'Current streak', value: plural(stats.streak, 'day'), hint: 'Days in a row with a review', tone: 'warm' },
    {
      label: 'Recall rate',
      value: stats.recallRate === null ? '—' : `${stats.recallRate}%`,
      hint: 'Good or Easy, last 30 days',
    },
    { label: 'Total reviews', value: stats.totalReviews, hint: `${stats.reviewsToday} today` },
    { label: 'Mastered', value: `${stats.mastered} / ${stats.total}`, hint: 'Topics with a 30+ day gap' },
  ];

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Insights</div>
          <h1>Dashboard</h1>
          <p className="muted">Your consistency, recall quality and what is coming up.</p>
        </div>
        <Link to="/" className="btn">Start today's review</Link>
      </header>

      <section className="stat-grid">
        {cards.map((c) => (
          <div key={c.label} className={`stat-card ${c.tone || ''}`}>
            <span>{c.label}</span>
            <strong>{c.value}</strong>
            <small>{c.hint}</small>
          </div>
        ))}
      </section>

      <div className="dash-row">
        <section className="panel">
          <div className="panel-head">
            <h2>Last 7 days</h2>
            <span className="muted small">{plural(weekTotal, 'review')}</span>
          </div>
          {weekTotal === 0 ? (
            <div className="chart-empty">
              <strong>No reviews yet this week</strong>
              <span>Rate a topic on the Today page and your first bar will appear.</span>
            </div>
          ) : (
            <BarChart data={stats.last7Days} variant="past" label="Reviews in the last 7 days" />
          )}
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Next 7 days</h2>
            <span className="muted small">{plural(upcomingTotal, 'topic')} scheduled</span>
          </div>
          {upcomingTotal === 0 ? (
            <div className="chart-empty">
              <strong>Nothing scheduled yet</strong>
              <span>Topics you review will be scheduled for the coming days.</span>
            </div>
          ) : (
            <BarChart data={stats.upcoming7} variant="upcoming" label="Topics due in the next 7 days" />
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Study activity</h2>
          <span className="muted small">{plural(activeDays, 'active day')} in the last 12 weeks</span>
        </div>
        <Heatmap days={stats.last84Days} />
      </section>

      <div className="dash-row">
        <section className="panel">
          <div className="panel-head">
            <h2>Recall quality</h2>
            <span className="muted small">Last 30 days</span>
          </div>
          <RecallBar ratings={stats.ratings} />
        </section>

        <section className="panel">
          <div className="panel-head">
            <h2>Needs attention</h2>
            <span className="muted small">Forgotten most often</span>
          </div>
          {stats.weakTopics.length === 0 ? (
            <div className="chart-empty">
              <strong>Nothing flagged</strong>
              <span>Topics you often forget will appear here so you can focus on them.</span>
            </div>
          ) : (
            <ul className="weak-list">
              {stats.weakTopics.map((w) => (
                <li key={w.id}>
                  <div>
                    <strong>{w.title}</strong>
                    <span className="chip">{w.category}</span>
                  </div>
                  <span className="pill pill-late">Forgot {w.forgotCount}×</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="panel">
        <div className="panel-head">
          <h2>Strength by category</h2>
          <span className="muted small">Higher = longer gaps between reviews</span>
        </div>
        {stats.byCategory.length === 0 ? (
          <p className="muted">Add some topics to see your strengths.</p>
        ) : (
          <ul className="strength-list">
            {stats.byCategory.map((c) => (
              <li key={c.category}>
                <div className="strength-top">
                  <span>{c.category} <small className="muted">({plural(c.count, 'topic')})</small></span>
                  <b>{c.strength}%</b>
                </div>
                <div className="meter"><div style={{ width: `${c.strength}%` }} /></div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

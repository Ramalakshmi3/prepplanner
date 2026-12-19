import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { FlameIcon, PartyIcon } from '../components/Icons.jsx';
import { plural, todayLabel } from '../utils/dates.js';

const RATINGS = [
  { value: 1, label: 'Forgot', cls: 'r-forgot' },
  { value: 2, label: 'Hard', cls: 'r-hard' },
  { value: 3, label: 'Good', cls: 'r-good' },
  { value: 4, label: 'Easy', cls: 'r-easy' },
];

export default function TodayPage() {
  const { user } = useAuth();
  const [queue, setQueue] = useState([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState(null);
  const [revealed, setRevealed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      const [due, summary] = await Promise.all([api.dueTopics(), api.stats()]);
      setQueue(due.items);
      setTotal(due.items.length);
      setStats(summary);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const current = queue[0];
  const done = total - queue.length;

  const rate = async (rating) => {
    setBusy(true);
    setError('');
    try {
      await api.reviewTopic(current._id, rating);
      setQueue((q) => q.slice(1));
      setRevealed(false);
      // Keep the numbers on this page and the sidebar badge up to date
      api.stats().then(setStats).catch(() => {});
      window.dispatchEvent(new Event('pp:stats'));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const greeting = () => {
    const h = new Date().getHours();
    return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  };

  if (loading) return <p className="page-loading">Loading…</p>;

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">{todayLabel()}</div>
          <h1>{greeting()}, {user.name.split(' ')[0]}</h1>
          <p className="muted">
            {total === 0
              ? 'Nothing due today.'
              : `${plural(queue.length, 'topic')} left to revise today.`}
          </p>
        </div>
        {stats && (
          <div className="streak-pill" title="Days in a row with at least one review">
            <FlameIcon /> {plural(stats.streak, 'day')} streak
          </div>
        )}
      </header>

      {error && <div className="alert">{error}</div>}

      {stats && (
        <section className="stat-grid today-stats">
          <div className="stat-card"><span>Due now</span><strong>{stats.dueToday}</strong></div>
          <div className="stat-card"><span>Reviewed today</span><strong>{stats.reviewsToday}</strong></div>
          <div className="stat-card"><span>Topics in library</span><strong>{stats.total}</strong></div>
          <div className="stat-card"><span>Mastered</span><strong>{stats.mastered}</strong></div>
        </section>
      )}

      {total > 0 && (
        <div className="session-progress" aria-label="Session progress">
          <div className="session-bar"><div style={{ width: `${(done / total) * 100}%` }} /></div>
          <span>{done} / {total}</span>
        </div>
      )}

      {current ? (
        <section className="review-card">
          <div className="review-meta">
            <span className="chip">{current.category}</span>
            <span className="muted small">Reviewed {plural(current.reviewCount, 'time')} before</span>
          </div>

          <h2 className="review-title">{current.title}</h2>
          <p className="review-hint">
            {revealed ? 'Compare with what you remembered:' : 'Try to explain this out loud first. Then check your notes.'}
          </p>

          {revealed ? (
            <div className="answer">{current.notes || 'You did not add notes for this topic.'}</div>
          ) : (
            <button className="btn btn-outline" onClick={() => setRevealed(true)}>Show my notes</button>
          )}

          {revealed && (
            <>
              <p className="rate-label">How well did you remember it?</p>
              <div className="rate-row">
                {RATINGS.map((r) => (
                  <button key={r.value} className={`rate-btn ${r.cls}`} onClick={() => rate(r.value)} disabled={busy}>
                    <strong>{r.label}</strong>
                    <small>see again in {plural(current.preview[r.value], 'day')}</small>
                  </button>
                ))}
              </div>
            </>
          )}
        </section>
      ) : (
        <section className="empty-state">
          <span className="empty-art"><PartyIcon /></span>
          <h2>{total > 0 ? 'Session complete!' : 'You are all caught up'}</h2>
          <p>
            {total > 0
              ? `You revised ${plural(total, 'topic')} today. Come back tomorrow to keep your streak alive.`
              : stats?.total
                ? 'Nothing is due right now. Add more topics or check your progress.'
                : 'Add your first topic and PrepPulse will tell you when to revise it.'}
          </p>
          <div className="empty-actions">
            <Link to="/topics" className="btn">Manage topics</Link>
            <Link to="/dashboard" className="btn btn-outline">Open dashboard</Link>
          </div>
        </section>
      )}
    </div>
  );
}

import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import TopicForm, { CATEGORIES } from '../components/TopicForm.jsx';
import { PlusIcon, SearchIcon } from '../components/Icons.jsx';
import { describeDue, formatDate, levelFor } from '../utils/dates.js';

const FILTERS = [
  { value: '', label: 'All' },
  { value: 'due', label: 'Due' },
  { value: 'learning', label: 'Learning' },
  { value: 'mastered', label: 'Mastered' },
];
const STAGES = 6;

export default function TopicsPage() {
  const [data, setData] = useState({ items: [], total: 0, page: 1, pages: 1 });
  const [filter, setFilter] = useState('');
  const [category, setCategory] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState(null); // {} = new, topic = edit
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setError('');
    try {
      setData(await api.listTopics({ filter, category, q, page }));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filter, category, q, page]);

  // Small delay so typing in the search box doesn't call the API for every letter
  useEffect(() => {
    const t = setTimeout(load, 250);
    return () => clearTimeout(t);
  }, [load]);

  // Any change to the filters goes back to page 1
  const changeFilter = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const refreshEverywhere = () => window.dispatchEvent(new Event('pp:stats'));

  const save = async (payload) => {
    if (editing._id) await api.updateTopic(editing._id, payload);
    else await api.createTopic(payload);
    setEditing(null);
    refreshEverywhere();
    load();
  };

  const remove = async (topic) => {
    if (!window.confirm(`Delete "${topic.title}" and its history?`)) return;
    try {
      await api.deleteTopic(topic._id);
      refreshEverywhere();
      // If that was the last item on this page, step back one page
      if (data.items.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      setError(err.message);
    }
  };

  const hasFilters = Boolean(filter || category || q);

  return (
    <div className="page">
      <header className="page-head">
        <div>
          <div className="eyebrow">Library</div>
          <h1>Topics</h1>
          <p className="muted">{data.total} topic{data.total === 1 ? '' : 's'} in your library</p>
        </div>
        <button className="btn" onClick={() => setEditing({})}><PlusIcon /> Add topic</button>
      </header>

      <div className="tabs">
        {FILTERS.map((f) => (
          <button
            key={f.value}
            className={`tab ${filter === f.value ? 'active' : ''}`}
            onClick={() => changeFilter(setFilter)(f.value)}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="toolbar">
        <div className="search">
          <SearchIcon />
          <input placeholder="Search topics…" value={q} onChange={(e) => changeFilter(setQ)(e.target.value)} />
        </div>
        <select className="select" value={category} onChange={(e) => changeFilter(setCategory)(e.target.value)}>
          <option value="">All categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
      </div>

      {error && <div className="alert">{error}</div>}

      {loading ? (
        <p className="page-loading">Loading…</p>
      ) : data.items.length === 0 ? (
        <div className="empty-state compact">
          <h2>{hasFilters ? 'No topics match' : 'No topics yet'}</h2>
          <p>{hasFilters ? 'Try changing the search or filters.' : 'Add the topics you want to remember for interviews.'}</p>
        </div>
      ) : (
        <>
          <div className="table" role="table">
            <div className="t-head" role="row">
              <span>Topic</span>
              <span>Category</span>
              <span>Level</span>
              <span>Next review</span>
              <span />
            </div>

            {data.items.map((t) => {
              const due = describeDue(t.nextReviewAt);
              const level = levelFor(t.stage);
              return (
                <div key={t._id} className="t-row" role="row">
                  <div className="t-topic">
                    <strong>{t.title}</strong>
                    {t.notes && <p className="topic-notes">{t.notes}</p>}
                  </div>

                  <div><span className="chip">{t.category}</span></div>

                  <div className="level-cell" title={`Stage ${t.stage + 1} of ${STAGES}`}>
                    <span className={`level-tag lvl-${level.key}`}>{level.label}</span>
                    <div className="stage">
                      {Array.from({ length: STAGES }, (_, i) => (
                        <span key={i} className={`stage-dot ${i <= t.stage ? 'on' : ''}`} />
                      ))}
                    </div>
                  </div>

                  <div className="due-cell">
                    <span className={`pill pill-${due.tone}`}>{due.text}</span>
                    <small className="muted">{formatDate(t.nextReviewAt)}</small>
                  </div>

                  <div className="row-actions">
                    <button className="btn btn-quiet btn-sm" onClick={() => setEditing(t)}>Edit</button>
                    <button className="btn btn-quiet btn-sm btn-danger" onClick={() => remove(t)}>Delete</button>
                  </div>
                </div>
              );
            })}
          </div>

          {data.pages > 1 && (
            <div className="pager">
              <button className="btn btn-outline btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {data.page} of {data.pages}</span>
              <button className="btn btn-outline btn-sm" disabled={page >= data.pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          )}
        </>
      )}

      {editing && <TopicForm initial={editing} onSave={save} onCancel={() => setEditing(null)} />}
    </div>
  );
}

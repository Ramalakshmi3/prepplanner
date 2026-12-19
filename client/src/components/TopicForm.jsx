import { useState } from 'react';

export const CATEGORIES = [
  'JavaScript', 'React', 'Node.js', 'MongoDB', 'DSA', 'SQL', 'System Design', 'HR & Behavioural', 'Other',
];

const CONFIDENCE_LABELS = {
  1: 'Brand new to me',
  2: 'Shaky',
  3: 'Okay',
  4: 'Pretty good',
  5: 'Confident',
};

export default function TopicForm({ initial, onSave, onCancel }) {
  const isEdit = Boolean(initial._id);
  const [form, setForm] = useState({
    title: initial.title || '',
    category: initial.category || 'JavaScript',
    notes: initial.notes || '',
    confidence: 3,
    reviewNow: true,
  });
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const set = (name, value) => setForm((f) => ({ ...f, [name]: value }));

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.title.trim()) errs.title = 'Give the topic a title';
    if (form.title.length > 120) errs.title = 'Title must be 120 characters or fewer';
    if (form.notes.length > 2000) errs.notes = 'Notes must be 2000 characters or fewer';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setBusy(true);
    setError('');
    try {
      // Editing only changes text; the schedule is controlled by reviews.
      const payload = isEdit
        ? { title: form.title, category: form.category, notes: form.notes }
        : form;
      await onSave(payload);
    } catch (err) {
      setError(err.message);
      const map = {};
      err.fieldErrors?.forEach((f) => (map[f.field] = f.message));
      setErrors(map);
      setBusy(false);
    }
  };

  return (
    <div className="overlay" onClick={onCancel}>
      <form className="dialog" onClick={(e) => e.stopPropagation()} onSubmit={submit} noValidate>
        <h2>{isEdit ? 'Edit topic' : 'Add a topic to revise'}</h2>
        <p className="dialog-sub">
          {isEdit ? 'Update the details. Your revision schedule stays as it is.' : 'Write the topic and a few notes to check yourself against later.'}
        </p>

        <label className={`field ${errors.title ? 'has-error' : ''}`}>
          Topic *
          <input
            value={form.title}
            onChange={(e) => set('title', e.target.value)}
            placeholder="e.g. How closures work in JavaScript"
            autoFocus
          />
          {errors.title && <span className="field-error">{errors.title}</span>}
        </label>

        <label className="field">
          Category
          <select value={form.category} onChange={(e) => set('category', e.target.value)}>
            {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
          </select>
        </label>

        <label className={`field ${errors.notes ? 'has-error' : ''}`}>
          Key points (shown when you reveal the answer)
          <textarea
            rows="4"
            value={form.notes}
            onChange={(e) => set('notes', e.target.value)}
            placeholder="A function remembers variables from where it was created…"
          />
          {errors.notes && <span className="field-error">{errors.notes}</span>}
          <span
            style={{
              display: 'block',
              textAlign: 'right',
              fontSize: 12,
              marginTop: 4,
              color: form.notes.length > 2000 ? 'var(--bad)' : '#6b7280',
            }}
          >
            {form.notes.length} / 2000
          </span>
        </label>

        {!isEdit && (
          <>
            <label className="field">
              How well do you know it now? <b className="conf-label">{CONFIDENCE_LABELS[form.confidence]}</b>
              <input
                type="range"
                min="1"
                max="5"
                value={form.confidence}
                onChange={(e) => set('confidence', Number(e.target.value))}
                className="range"
              />
            </label>
            <label className="check">
              <input type="checkbox" checked={form.reviewNow} onChange={(e) => set('reviewNow', e.target.checked)} />
              Revise it today. Untick to let the schedule decide from your confidence.
            </label>
          </>
        )}

        {error && <div className="alert">{error}</div>}
        <div className="dialog-actions">
          <button type="button" className="btn btn-quiet" onClick={onCancel}>Cancel</button>
          <button className="btn" disabled={busy}>{busy ? 'Saving…' : isEdit ? 'Save changes' : 'Add topic'}</button>
        </div>
      </form>
    </div>
  );
}
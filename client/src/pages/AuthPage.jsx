import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { PulseIcon } from '../components/Icons.jsx';

export default function AuthPage({ mode }) {
  const isRegister = mode === 'register';
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [error, setError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});
  const [busy, setBusy] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setFieldErrors({});

    // Quick checks in the browser; the server validates again.
    const errs = {};
    if (isRegister && !form.name.trim()) errs.name = 'Please enter your name';
    if (!/^\S+@\S+\.\S+$/.test(form.email)) errs.email = 'Enter a valid email address';
    if (form.password.length < 6) errs.password = 'Use at least 6 characters';
    if (Object.keys(errs).length) {
      setFieldErrors(errs);
      return;
    }

    setBusy(true);
    try {
      if (isRegister) await register(form);
      else await login({ email: form.email, password: form.password });
      navigate('/');
    } catch (err) {
      setError(err.message);
      const map = {};
      err.fieldErrors?.forEach((f) => (map[f.field] = f.message));
      setFieldErrors(map);
    } finally {
      setBusy(false);
    }
  };

  // Plain function (not a component) so inputs keep focus while typing.
  const renderField = (name, label, type = 'text') => (
    <label className={`field ${fieldErrors[name] ? 'has-error' : ''}`}>
      {label}
      <input name={name} type={type} value={form[name]} onChange={onChange} />
      {fieldErrors[name] && <span className="field-error">{fieldErrors[name]}</span>}
    </label>
  );

  return (
    <div className="auth-wrap">
      <div className="auth-top">
        <span className="logo-mark"><PulseIcon /></span>
        <span>PrepPulse</span>
      </div>

      <div className="auth-card">
        <h1>{isRegister ? 'Start your prep streak' : 'Welcome back'}</h1>
        <p className="auth-sub">
          {isRegister
            ? 'Revise interview topics right before you forget them.'
            : 'Pick up where you left off.'}
        </p>

        <form onSubmit={onSubmit} noValidate>
          {isRegister && renderField('name', 'Your name')}
          {renderField('email', 'Email', 'email')}
          {renderField('password', 'Password', 'password')}
          {error && <div className="alert">{error}</div>}
          <button className="btn btn-block" disabled={busy}>
            {busy ? 'Please wait…' : isRegister ? 'Create account' : 'Log in'}
          </button>
        </form>

        <p className="auth-switch">
          {isRegister ? (
            <>Already have an account? <Link to="/login">Log in</Link></>
          ) : (
            <>New here? <Link to="/register">Create an account</Link></>
          )}
        </p>
      </div>

      <ul className="auth-chips">
        <li>Spaced revision</li>
        <li>Daily streaks</li>
        <li>Progress charts</li>
      </ul>
    </div>
  );
}

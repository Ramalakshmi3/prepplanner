import { useCallback, useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { ChartIcon, LogoutIcon, PulseIcon, TodayIcon, TopicsIcon } from './Icons.jsx';

const links = [
  { to: '/', label: 'Today', icon: <TodayIcon />, end: true, badge: true },
  { to: '/topics', label: 'Topics', icon: <TopicsIcon /> },
  { to: '/dashboard', label: 'Dashboard', icon: <ChartIcon /> },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const [due, setDue] = useState(0);

  const refreshDue = useCallback(() => {
    api.stats().then((s) => setDue(s.dueToday)).catch(() => {});
  }, []);

  // Refresh the "due" badge when moving between pages, and when a page announces a change
  useEffect(() => {
    refreshDue();
  }, [location.pathname, refreshDue]);

  useEffect(() => {
    window.addEventListener('pp:stats', refreshDue);
    return () => window.removeEventListener('pp:stats', refreshDue);
  }, [refreshDue]);

  return (
    <div className="shell">
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-mark"><PulseIcon /></span>
          PrepPulse
        </div>

        <div className="nav-section">Menu</div>
        <nav className="nav">
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
              {l.icon}
              <span>{l.label}</span>
              {l.badge && due > 0 && <span className="nav-badge">{due}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="side-user">
          <span className="avatar">{user.name.charAt(0).toUpperCase()}</span>
          <div className="side-user-info">
            <strong>{user.name}</strong>
            <small>{user.email}</small>
          </div>
          <button className="icon-btn" onClick={logout} title="Log out" aria-label="Log out">
            <LogoutIcon />
          </button>
        </div>
      </aside>

      <main className="main">
        <Outlet />
      </main>
    </div>
  );
}

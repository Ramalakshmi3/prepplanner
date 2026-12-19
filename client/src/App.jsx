import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext.jsx';
import Layout from './components/Layout.jsx';
import AuthPage from './pages/AuthPage.jsx';
import TodayPage from './pages/TodayPage.jsx';
import TopicsPage from './pages/TopicsPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';

function Gate({ children, requireUser }) {
  const { user, loading } = useAuth();
  if (loading) return <p className="page-loading">Loading…</p>;
  if (requireUser && !user) return <Navigate to="/login" replace />;
  if (!requireUser && user) return <Navigate to="/" replace />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Gate><AuthPage mode="login" /></Gate>} />
      <Route path="/register" element={<Gate><AuthPage mode="register" /></Gate>} />
      <Route element={<Gate requireUser><Layout /></Gate>}>
        <Route path="/" element={<TodayPage />} />
        <Route path="/topics" element={<TopicsPage />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/progress" element={<Navigate to="/dashboard" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

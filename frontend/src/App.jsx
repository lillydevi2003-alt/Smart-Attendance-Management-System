import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './utils/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Attendance from './pages/Attendance';
import Students from './pages/Students';
import Setup from './pages/Setup';
import AbsentReport from './pages/AbsentReport';
import Reports from './pages/Reports';
import AdminPanel from './pages/AdminPanel';

function Protected({ children, adminOnly }) {
  const { user, loading } = useAuth();
  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--slate-50)' }}>
      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 36, marginBottom: 12 }}>🎓</div>
        <p style={{ color: 'var(--slate-400)', fontSize: 13 }}>Loading ATTENDANCES…</p>
      </div>
    </div>
  );
  if (!user) return <Navigate to="/login" replace />;
  if (adminOnly && user.role !== 'admin') return <Navigate to="/" replace />;
  return <Layout>{children}</Layout>;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/"           element={<Protected><Dashboard /></Protected>} />
      <Route path="/attendance" element={<Protected><Attendance /></Protected>} />
      <Route path="/students"   element={<Protected><Students /></Protected>} />
      <Route path="/setup"      element={<Protected><Setup /></Protected>} />
      <Route path="/absent"     element={<Protected><AbsentReport /></Protected>} />
      <Route path="/reports"    element={<Protected><Reports /></Protected>} />
      <Route path="/admin"      element={<Protected adminOnly><AdminPanel /></Protected>} />
      <Route path="*"           element={<Navigate to="/" replace />} />
    </Routes>
  );
}

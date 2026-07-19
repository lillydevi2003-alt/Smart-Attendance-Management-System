import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const navigate  = useNavigate();
  const [form, setForm]   = useState({ username:'', password:'' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      await login(form.username, form.password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Login failed. Check credentials.');
    } finally { setLoading(false); }
  };

  return (
    <div style={{
      minHeight:'100vh', background:'linear-gradient(135deg, #f0f7ff 0%, #e8f3ff 40%, #f5f0ff 100%)',
      display:'flex', alignItems:'center', justifyContent:'center', padding:20
    }}>
      {/* Decorative circles */}
      <div style={{ position:'fixed', top:-80, right:-80, width:320, height:320, borderRadius:'50%', background:'rgba(37,99,235,.06)', pointerEvents:'none' }}/>
      <div style={{ position:'fixed', bottom:-60, left:-60, width:260, height:260, borderRadius:'50%', background:'rgba(13,148,136,.06)', pointerEvents:'none' }}/>

      <div className="card" style={{ width:'100%', maxWidth:420, padding:'40px 36px' }}>
        {/* Logo */}
        <div style={{ textAlign:'center', marginBottom:32 }}>
          <div style={{ width:60, height:60, borderRadius:16, background:'var(--navy)', display:'flex', alignItems:'center', justifyContent:'center', fontSize:28, margin:'0 auto 16px' }}>🎓</div>
          <h1 style={{ fontFamily:"'DM Serif Display', serif", fontSize:26, color:'var(--navy)', fontWeight:400, marginBottom:4 }}>ATTENDANCES</h1>
          <p style={{ color:'var(--slate-400)', fontSize:13 }}>College Attendance Management System</p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{ background:'var(--rose-soft)', border:'1px solid #fecdd3', borderRadius:8, padding:'10px 14px', color:'var(--rose)', fontSize:13, marginBottom:16 }}>
              {error}
            </div>
          )}
          <div className="form-group">
            <label className="form-label">Username</label>
            <input className="input-field" type="text" placeholder="Enter your username"
              value={form.username} onChange={e => setForm({...form, username: e.target.value})} required/>
          </div>
          <div className="form-group" style={{ marginBottom:24 }}>
            <label className="form-label">Password</label>
            <input className="input-field" type="password" placeholder="Enter your password"
              value={form.password} onChange={e => setForm({...form, password: e.target.value})} required/>
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}
            style={{ width:'100%', justifyContent:'center', padding:'11px', fontSize:14 }}>
            {loading ? 'Signing in…' : 'Sign In'}
          </button>
        </form>


      </div>
    </div>
  );
}

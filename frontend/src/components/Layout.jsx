import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../utils/AuthContext';

const navItems = [
  { to:'/',           icon:'⊞',  label:'Dashboard',  roles:['admin','staff'] },
  { to:'/attendance', icon:'✓',  label:'Mark Attendance', roles:['admin','staff'] },
  { to:'/students',   icon:'👥', label:'Students',   roles:['admin','staff'] },
  { to:'/setup',      icon:'⚙',  label:'Academy Setup', roles:['admin','staff'] },
  { to:'/absent',     icon:'⚠',  label:'Absent Report', roles:['admin','staff'] },
  { to:'/reports',    icon:'📊', label:'Reports',    roles:['admin','staff'] },
  { to:'/admin',      icon:'🔒', label:'Admin Panel', roles:['admin'] },
];

export default function Layout({ children }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => { logout(); navigate('/login'); };

  return (
    <div style={{ display:'flex', minHeight:'100vh', background:'var(--bg-app)' }}>
      {/* Sidebar */}
      <aside style={{
        width: 230, background:'var(--white)', color:'var(--slate-700)',
        display:'flex', flexDirection:'column', flexShrink:0,
        borderRight:'1px solid var(--slate-200)',
      }}>
        {/* Logo */}
        <div style={{ padding:'26px 22px 20px', borderBottom:'1px solid var(--slate-100)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <div style={{
              width:36, height:36, borderRadius:10,
              background:'var(--blue-soft)', color:'var(--blue)',
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:18, fontWeight:700
            }}>🎓</div>
            <div>
              <div style={{ fontFamily:"'DM Serif Display', serif", fontSize:16, fontWeight:400, color:'var(--navy)', letterSpacing:'.3px' }}>ATTENDANCES</div>
              <div style={{ fontSize:9, color:'var(--slate-400)', letterSpacing:'1px', textTransform:'uppercase', fontWeight:700 }}>Attendance System</div>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav style={{ flex:1, padding:'16px 12px', overflowY:'auto' }}>
          <div style={{ fontSize:10, fontWeight:700, letterSpacing:'1.5px', color:'var(--slate-400)', padding:'0 10px', marginBottom:8, textTransform:'uppercase' }}>Navigation</div>
          {navItems.filter(n => n.roles.includes(user?.role)).map(item => (
            <NavLink key={item.to} to={item.to} end={item.to==='/'} style={({ isActive }) => ({
              display:'flex', alignItems:'center', gap:10,
              padding:'10px 12px', borderRadius:8, marginBottom:2,
              color: isActive ? 'var(--blue)' : 'var(--slate-600)',
              background: isActive ? 'var(--blue-soft)' : 'transparent',
              fontWeight: isActive ? 600 : 500, fontSize:13,
              transition:'all .15s ease',
            })}>
              {({ isActive }) => (
                <>
                  <span style={{ fontSize:14, width:18, textAlign:'center', color: isActive ? 'var(--blue)' : 'var(--slate-400)' }}>{item.icon}</span>
                  {item.label}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* User */}
        <div style={{ padding:'16px 20px', borderTop:'1px solid var(--slate-100)' }}>
          <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:12 }}>
            <div style={{
              width:32, height:32, borderRadius:'50%',
              background:'var(--blue-soft)', color:'var(--blue)',
              display:'flex', alignItems:'center', justifyContent:'center', fontSize:13, fontWeight:700
            }}>
              {user?.name?.[0]?.toUpperCase()}
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize:12, fontWeight:600, color:'var(--slate-800)', overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{user?.name}</div>
              <div style={{ fontSize:10, color:'var(--slate-400)', textTransform:'capitalize' }}>{user?.role}</div>
            </div>
          </div>
          <button onClick={handleLogout} style={{
            width:'100%', padding:'7px', borderRadius:8, border:'1.5px solid var(--slate-200)',
            background:'var(--white)', color:'var(--slate-600)', fontSize:12, cursor:'pointer',
            fontWeight:600, transition:'all .15s ease',
          }}
            onMouseOver={e => { e.target.style.background='var(--slate-50)'; e.target.style.borderColor='var(--slate-300)'; }}
            onMouseOut={e => { e.target.style.background='var(--white)'; e.target.style.borderColor='var(--slate-200)'; }}>
            Sign Out
          </button>
        </div>
      </aside>

      {/* Main */}
      <main style={{ flex:1, overflow:'auto', display:'flex', flexDirection:'column' }}>
        <div style={{ flex:1, padding:'28px 32px' }}>{children}</div>
      </main>
    </div>
  );
}

import { useEffect, useState } from 'react';
import api from '../utils/api';
import { useAuth } from '../utils/AuthContext';

export default function Dashboard() {
  const { user } = useAuth();
  const [summary, setSummary] = useState([]);
  const [classes, setClasses] = useState([]);
  const [loading, setLoading] = useState(true);
  const today = new Date().toISOString().split('T')[0];
  
  // Monthly tracker state
  const [selectedClassId, setSelectedClassId] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  });
  const [availableMonths, setAvailableMonths] = useState([]);
  const [monthlyAttendance, setMonthlyAttendance] = useState([]);
  const [loadingMonthly, setLoadingMonthly] = useState(false);

  useEffect(() => {
    Promise.all([
      api.get('/attendance/summary'),
      api.get('/classes'),
      api.get('/attendance/months'),
    ]).then(([s, c, m]) => {
      setSummary(s.data);
      setClasses(c.data);
      if (c.data.length > 0) setSelectedClassId(String(c.data[0].id));
      if (m.data.length > 0) {
        setAvailableMonths(m.data);
        setSelectedMonth(m.data[0].month);
      } else {
        const cur = new Date();
        const mStr = `${cur.getFullYear()}-${String(cur.getMonth() + 1).padStart(2, '0')}`;
        setAvailableMonths([{ month: mStr }]);
        setSelectedMonth(mStr);
      }
    }).finally(() => setLoading(false));
  }, []);

  // Fetch monthly class summary
  useEffect(() => {
    if (!selectedClassId || !selectedMonth) return;
    setLoadingMonthly(true);
    api.get(`/attendance/monthly-class-summary?class_id=${selectedClassId}&month=${selectedMonth}`)
      .then(res => setMonthlyAttendance(res.data))
      .catch(() => setMonthlyAttendance([]))
      .finally(() => setLoadingMonthly(false));
  }, [selectedClassId, selectedMonth]);

  const totalStudents = [...new Set(summary.map(s => s.reg_no))].length;
  const avgPct = summary.length ? (summary.reduce((a,b) => a+(b.percentage||0),0)/summary.length).toFixed(1) : '—';
  const lowCount = [...new Set(summary.filter(s=>(s.percentage||0)<75).map(s=>s.reg_no))].length;
  const goodCount = [...new Set(summary.filter(s=>(s.percentage||0)>=75).map(s=>s.reg_no))].length;

  const StatCard = ({ label, value, icon, color, softColor, sub }) => (
    <div className="card" style={{ padding:'20px 22px', display:'flex', alignItems:'flex-start', gap:14 }}>
      <div style={{ width:44, height:44, borderRadius:12, background:softColor, display:'flex', alignItems:'center', justifyContent:'center', fontSize:20, flexShrink:0 }}>{icon}</div>
      <div>
        <p style={{ fontSize:12, color:'var(--slate-400)', fontWeight:600, marginBottom:3 }}>{label}</p>
        <p style={{ fontSize:26, fontWeight:700, color, lineHeight:1 }}>{value}</p>
        {sub && <p style={{ fontSize:11, color:'var(--slate-400)', marginTop:3 }}>{sub}</p>}
      </div>
    </div>
  );

  if (loading) return <div style={{ color:'var(--slate-400)', paddingTop:40, textAlign:'center' }}>Loading dashboard…</div>;

  return (
    <div>
      {/* Header */}
      <div style={{ marginBottom:28 }}>
        <h1 style={{ fontFamily:"'DM Serif Display',serif", fontSize:28, color:'var(--navy)', fontWeight:400 }}>Good {new Date().getHours()<12?'Morning':'Afternoon'}, {user?.name?.split(' ')[0]} 👋</h1>
        <p style={{ color:'var(--slate-400)', fontSize:13, marginTop:3 }}>{new Date().toLocaleDateString('en-IN',{weekday:'long',year:'numeric',month:'long',day:'numeric'})}</p>
      </div>

      {/* Stats */}
      <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(200px,1fr))', gap:16, marginBottom:28 }}>
        <StatCard label="Total Students"   value={totalStudents} icon="👥" color="var(--navy)"   softColor="var(--blue-soft)"  sub={`Across ${classes.length} class(es)`}/>
        <StatCard label="Avg Attendance"   value={`${avgPct}%`}  icon="📈" color="var(--teal)"   softColor="var(--teal-soft)"  sub="Overall average"/>
        <StatCard label="Good Attendance"  value={goodCount}     icon="✅" color="var(--green)"  softColor="var(--green-soft)" sub="≥ 75%"/>
        <StatCard label="Low Attendance"   value={lowCount}      icon="⚠️" color="var(--rose)"   softColor="var(--rose-soft)"  sub="Below 75%"/>
      </div>

      {/* Classes */}
      <div style={{ marginBottom:28 }}>
        <h2 style={{ fontSize:16, fontWeight:700, color:'var(--slate-700)', marginBottom:14 }}>Classes Overview</h2>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(260px,1fr))', gap:14 }}>
          {classes.map(cls => (
            <div key={cls.id} className="card" style={{ padding:'18px 20px' }}>
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:10 }}>
                <div>
                  <p style={{ fontWeight:700, color:'var(--slate-800)', marginBottom:2 }}>{cls.name}</p>
                  <p style={{ fontSize:11, color:'var(--slate-400)' }}>{cls.dept_name} · Sem {cls.semester}{cls.section}</p>
                </div>
                <span className="badge badge-blue">{cls.student_count} students</span>
              </div>
              <div style={{ fontSize:12, color:'var(--slate-500)' }}>
                Incharge: <b style={{ color:'var(--slate-700)' }}>{cls.incharge_name || '—'}</b>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Quick summary table */}
      {summary.length > 0 && (
        <div>
          <h2 style={{ fontSize:16, fontWeight:700, color:'var(--slate-700)', marginBottom:14 }}>Attendance Summary</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reg. No</th><th>Student Name</th><th>Subject</th>
                  <th>Present</th><th>Absent</th><th>Total</th><th>Percentage</th>
                </tr>
              </thead>
              <tbody>
                {summary.slice(0,20).map((s,i) => (
                  <tr key={i}>
                    <td><span style={{ fontWeight:600, color:'var(--navy)', fontSize:12 }}>{s.reg_no}</span></td>
                    <td>{s.student_name}</td>
                    <td><span className="badge badge-slate">{s.code||s.subject_name||'—'}</span></td>
                    <td><span className="status-present">{s.present||0}</span></td>
                    <td><span className="status-absent">{s.absent||0}</span></td>
                    <td>{s.total||0}</td>
                    <td>
                      <div style={{ display:'flex', alignItems:'center', gap:8 }}>
                        <div style={{ width:60, height:6, borderRadius:3, background:'var(--slate-200)', overflow:'hidden' }}>
                          <div style={{ height:'100%', borderRadius:3, width:`${s.percentage||0}%`, background: (s.percentage||0)>=75 ? 'var(--teal)':'var(--rose)', transition:'width .4s' }}/>
                        </div>
                        <span style={{ fontSize:12, fontWeight:700, color:(s.percentage||0)>=75?'var(--teal)':'var(--rose)' }}>{s.percentage||0}%</span>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Monthly Attendance Tracker */}
      <div style={{ marginTop: 28, marginBottom: 20 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-700)', margin: 0 }}>Monthly Class Attendance</h2>
          
          <div style={{ display: 'flex', gap: 10 }}>
            <select 
              className="input-field" 
              style={{ width: 160, padding: '6px 12px', height: 34 }}
              value={selectedClassId} 
              onChange={e => setSelectedClassId(e.target.value)}
            >
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            
            <select 
              className="input-field" 
              style={{ width: 140, padding: '6px 12px', height: 34 }}
              value={selectedMonth} 
              onChange={e => setSelectedMonth(e.target.value)}
            >
              {availableMonths.map(m => {
                const [year, monthNum] = m.month.split('-');
                const monthName = new Date(year, monthNum - 1).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
                return <option key={m.month} value={m.month}>{monthName}</option>;
              })}
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reg. No</th>
                <th>Student Name</th>
                <th>Present Periods</th>
                <th>Absent Periods</th>
                <th>Total Periods</th>
                <th>Attendance %</th>
              </tr>
            </thead>
            <tbody>
              {loadingMonthly ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--slate-400)', padding: 30 }}>Loading monthly statistics…</td></tr>
              ) : monthlyAttendance.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--slate-400)', padding: 30 }}>No attendance records found for this class and month</td></tr>
              ) : (
                monthlyAttendance.map(s => {
                  const pct = s.total > 0 ? Math.round((s.present / s.total) * 100) : 0;
                  const hasMin = pct >= 75;
                  return (
                    <tr key={s.reg_no}>
                      <td><span style={{ fontWeight: 600, color: 'var(--navy)', fontSize: 12 }}>{s.reg_no}</span></td>
                      <td style={{ fontWeight: 500 }}>{s.student_name}</td>
                      <td><span className="status-present">{s.present}</span></td>
                      <td><span className="status-absent">{s.absent}</span></td>
                      <td>{s.total}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <div style={{ width: 60, height: 6, borderRadius: 3, background: 'var(--slate-200)', overflow: 'hidden' }}>
                            <div style={{ height: '100%', borderRadius: 3, width: `${pct}%`, background: hasMin ? 'var(--teal)' : 'var(--rose)', transition: 'width .4s' }}/>
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 700, color: hasMin ? 'var(--teal)' : 'var(--rose)' }}>
                            {s.total > 0 ? `${pct}%` : '—'}
                          </span>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

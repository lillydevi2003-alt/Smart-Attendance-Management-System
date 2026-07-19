import { useEffect, useState } from 'react';
import api from '../utils/api';

export default function AbsentReport() {
  const [classes, setClasses]   = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classId, setClassId]   = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [date, setDate]         = useState(new Date().toISOString().split('T')[0]);
  const [data, setData]         = useState([]);
  const [daily, setDaily]       = useState([]);
  const [loading, setLoading]   = useState(false);
  const [view, setView]         = useState('daily'); // 'daily' | 'subject'

  useEffect(() => { api.get('/classes').then(r => setClasses(r.data)); }, []);
  useEffect(() => {
    if (classId) api.get(`/classes/${classId}/subjects`).then(r => setSubjects(r.data));
  }, [classId]);

  const fetch = async () => {
    setLoading(true);
    try {
      const q = new URLSearchParams({ date });
      if (classId)   q.set('class_id', classId);
      if (subjectId) q.set('subject_id', subjectId);
      const [absentRes, dailyRes] = await Promise.all([
        api.get(`/attendance/absent-report?${q}`),
        api.get(`/attendance/daily-summary?${q}`),
      ]);
      setData(absentRes.data);
      setDaily(dailyRes.data);
    } finally { setLoading(false); }
  };

  const downloadPdf = () => {
    const q = new URLSearchParams({ date });
    if (classId) q.set('class_id', classId);
    const token = localStorage.getItem('token');
    if (token) q.set('token', token);
    window.open(`/api/reports/daily-pdf?${q}`, '_blank');
  };

  const absentStudents = daily.filter(s => s.absent_periods > 0);

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: 26, color: 'var(--navy)', fontWeight: 400 }}>Absent Report</h1>
          <p style={{ color: 'var(--slate-400)', fontSize: 13 }}>View absent students with registration numbers and periods</p>
        </div>
        {daily.length > 0 && (
          <button onClick={downloadPdf} className="btn btn-primary" style={{ gap: 8 }}>
            ⬇ Download PDF Report
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '18px 22px', marginBottom: 20 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14, marginBottom: 14 }}>
          <div>
            <label className="form-label">Date</label>
            <input type="date" className="input-field" value={date} onChange={e => setDate(e.target.value)} />
          </div>
          <div>
            <label className="form-label">Class</label>
            <select className="input-field" value={classId} onChange={e => { setClassId(e.target.value); setSubjectId(''); }}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Subject (optional)</label>
            <select className="input-field" value={subjectId} onChange={e => setSubjectId(e.target.value)} disabled={!classId}>
              <option value="">All Subjects</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button onClick={fetch} className="btn btn-primary" style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? 'Loading…' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>

      {daily.length > 0 && (
        <>
          {/* Summary cards */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14, marginBottom: 20 }}>
            {[
              { label: 'Total Students', value: daily.length, color: 'var(--navy)', bg: 'var(--blue-soft)' },
              { label: 'Present All',    value: daily.filter(s=>s.absent_periods===0).length, color: 'var(--green)', bg: 'var(--green-soft)' },
              { label: 'Absent (any)',   value: absentStudents.length, color: 'var(--rose)', bg: 'var(--rose-soft)' },
              { label: 'Late/OD',        value: daily.filter(s=>s.late_periods>0||s.od_periods>0).length, color: 'var(--amber)', bg: 'var(--amber-soft)' },
            ].map(x => (
              <div key={x.label} className="card" style={{ padding: '14px 18px', display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ fontSize: 24, fontWeight: 700, color: x.color }}>{x.value}</span>
                <span style={{ fontSize: 11, fontWeight: 600, color: x.color }}>{x.label}</span>
              </div>
            ))}
          </div>

          {/* Tab toggle */}
          <div style={{ display: 'flex', gap: 8, marginBottom: 14 }}>
            {[['daily','Daily Summary'],['subject','By Subject']].map(([v,l]) => (
              <button key={v} onClick={() => setView(v)} className={`btn ${view===v?'btn-primary':'btn-ghost'}`}>{l}</button>
            ))}
          </div>

          {/* Daily summary view */}
          {view === 'daily' && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Reg. No</th><th>Student Name</th>
                    <th>Present Periods</th><th>Absent Periods</th>
                    <th>Absent Period Nos.</th><th>Late</th><th>OD</th><th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {daily.map((s, i) => (
                    <tr key={s.reg_no} style={{ background: s.absent_periods > 0 ? '#fff8f8' : undefined }}>
                      <td style={{ color: 'var(--slate-400)', fontSize: 12 }}>{i + 1}</td>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy)', background: s.absent_periods > 0 ? 'var(--rose-soft)' : 'var(--blue-soft)', padding: '2px 8px', borderRadius: 5, fontSize: 12 }}>
                          {s.reg_no}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{s.student_name}</td>
                      <td><span className="status-present">{s.present_periods || 0}</span></td>
                      <td><span className="status-absent">{s.absent_periods || 0}</span></td>
                      <td>
                        {s.absent_period_list ? (
                          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                            {s.absent_period_list.split(',').map(p => (
                              <span key={p} style={{ background: 'var(--rose-soft)', color: 'var(--rose)', borderRadius: 4, padding: '1px 7px', fontSize: 11, fontWeight: 700 }}>P{p}</span>
                            ))}
                          </div>
                        ) : <span style={{ color: 'var(--slate-300)' }}>—</span>}
                      </td>
                      <td><span className="status-late">{s.late_periods || 0}</span></td>
                      <td><span className="status-od">{s.od_periods || 0}</span></td>
                      <td>
                        <span className={`badge ${s.absent_periods > 0 ? 'badge-rose' : 'badge-green'}`}>
                          {s.absent_periods > 0 ? 'ABSENT' : 'PRESENT'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* By subject view */}
          {view === 'subject' && (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th><th>Reg. No</th><th>Student Name</th>
                    <th>Subject</th><th>Absent Periods</th><th>Class</th>
                  </tr>
                </thead>
                <tbody>
                  {data.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', padding: 30, color: 'var(--slate-400)' }}>No absent records for this date</td></tr>
                  ) : data.map((s, i) => (
                    <tr key={i}>
                      <td style={{ color: 'var(--slate-400)', fontSize: 12 }}>{i + 1}</td>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--rose)', background: 'var(--rose-soft)', padding: '2px 8px', borderRadius: 5, fontSize: 12 }}>
                          {s.reg_no}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{s.student_name}</td>
                      <td><span className="badge badge-blue">{s.subject_code} — {s.subject_name}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 4 }}>
                          {String(s.periods).split(',').map(p => (
                            <span key={p} style={{ background: 'var(--rose-soft)', color: 'var(--rose)', borderRadius: 4, padding: '2px 8px', fontSize: 11, fontWeight: 700 }}>Period {p}</span>
                          ))}
                        </div>
                      </td>
                      <td style={{ fontSize: 12, color: 'var(--slate-500)' }}>{s.class_name}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}

      {!loading && daily.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📋</div>
          <p style={{ color: 'var(--slate-600)', fontWeight: 600, fontSize: 15 }}>Select filters and click "Generate Report"</p>
          <p style={{ color: 'var(--slate-400)', fontSize: 13, marginTop: 6 }}>Absent students will be listed with their registration numbers and period details.</p>
        </div>
      )}
    </div>
  );
}

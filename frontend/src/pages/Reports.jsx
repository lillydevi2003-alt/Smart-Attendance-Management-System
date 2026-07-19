import { useEffect, useState } from 'react';
import api from '../utils/api';

export default function Reports() {
  const [classes, setClasses]   = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [classId, setClassId]   = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate]     = useState('');
  const [data, setData]         = useState([]);
  const [loading, setLoading]   = useState(false);

  useEffect(() => { api.get('/classes').then(r => setClasses(r.data)); }, []);
  useEffect(() => {
    if (classId) api.get(`/classes/${classId}/subjects`).then(r => setSubjects(r.data));
  }, [classId]);

  const generate = async () => {
    setLoading(true);
    const q = new URLSearchParams();
    if (classId)   q.set('class_id', classId);
    if (subjectId) q.set('subject_id', subjectId);
    if (fromDate)  q.set('from_date', fromDate);
    if (toDate)    q.set('to_date', toDate);
    try {
      const r = await api.get(`/attendance/summary?${q}`);
      setData(r.data);
    } finally { setLoading(false); }
  };

  const downloadPdf = () => {
    const q = new URLSearchParams();
    if (classId) q.set('class_id', classId);
    const date = toDate || fromDate || new Date().toISOString().split('T')[0];
    q.set('date', date);
    const token = localStorage.getItem('token');
    if (token) q.set('token', token);
    window.open(`/api/reports/daily-pdf?${q}`, '_blank');
  };

  // Group by student for display
  const byStudent = {};
  data.forEach(row => {
    if (!byStudent[row.reg_no]) byStudent[row.reg_no] = { name: row.student_name, subjects: [] };
    if (row.subject_name) byStudent[row.reg_no].subjects.push(row);
  });

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: 26, color: 'var(--navy)', fontWeight: 400 }}>Attendance Reports</h1>
          <p style={{ color: 'var(--slate-400)', fontSize: 13 }}>Generate and download detailed attendance reports</p>
        </div>
        <button onClick={downloadPdf} className="btn btn-primary">⬇ Download Daily PDF</button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '20px 22px', marginBottom: 22 }}>
        <h3 style={{ fontSize: 13, fontWeight: 700, color: 'var(--slate-700)', marginBottom: 14 }}>Filter Options</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14, marginBottom: 14 }}>
          <div>
            <label className="form-label">Class</label>
            <select className="input-field" value={classId} onChange={e => { setClassId(e.target.value); setSubjectId(''); }}>
              <option value="">All Classes</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">Subject</label>
            <select className="input-field" value={subjectId} onChange={e => setSubjectId(e.target.value)} disabled={!classId}>
              <option value="">All Subjects</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="form-label">From Date</label>
            <input type="date" className="input-field" value={fromDate} onChange={e => setFromDate(e.target.value)} />
          </div>
          <div>
            <label className="form-label">To Date</label>
            <input type="date" className="input-field" value={toDate} onChange={e => setToDate(e.target.value)} />
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button onClick={generate} className="btn btn-success" style={{ width: '100%', justifyContent: 'center' }}>
              {loading ? 'Generating…' : 'Generate Report'}
            </button>
          </div>
        </div>
      </div>

      {data.length > 0 && (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Reg. No</th><th>Student Name</th><th>Subject</th>
                  <th>Present</th><th>Absent</th><th>Late</th><th>OD</th><th>Total</th><th>Attendance %</th>
                </tr>
              </thead>
              <tbody>
                {data.map((row, i) => {
                  const pct = row.percentage || 0;
                  return (
                    <tr key={i} style={{ background: pct < 75 ? '#fff8f8' : undefined }}>
                      <td>
                        <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy)', background: 'var(--blue-soft)', padding: '2px 8px', borderRadius: 5, fontSize: 12 }}>
                          {row.reg_no}
                        </span>
                      </td>
                      <td style={{ fontWeight: 600 }}>{row.student_name}</td>
                      <td><span className="badge badge-slate">{row.code || '—'}</span></td>
                      <td><span className="status-present">{row.present || 0}</span></td>
                      <td><span className="status-absent">{row.absent || 0}</span></td>
                      <td><span className="status-late">{row.late || 0}</span></td>
                      <td><span className="status-od">{row.od || 0}</span></td>
                      <td style={{ color: 'var(--slate-500)' }}>{row.total || 0}</td>
                      <td>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                          <div style={{ width: 70, height: 7, borderRadius: 4, background: 'var(--slate-200)', overflow: 'hidden' }}>
                            <div style={{ height: '100%', borderRadius: 4, width: `${pct}%`, background: pct >= 75 ? 'var(--teal)' : 'var(--rose)' }} />
                          </div>
                          <span style={{ fontSize: 12, fontWeight: 700, color: pct >= 75 ? 'var(--teal)' : 'var(--rose)', minWidth: 36 }}>{pct}%</span>
                          {pct < 75 && <span className="badge badge-rose" style={{ fontSize: 10 }}>LOW</span>}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <p style={{ fontSize: 12, color: 'var(--slate-400)', marginTop: 10 }}>
            Showing {data.length} record(s). Students below 75% are highlighted.
          </p>
        </>
      )}

      {!loading && data.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px' }}>
          <div style={{ fontSize: 48, marginBottom: 16 }}>📊</div>
          <p style={{ color: 'var(--slate-600)', fontWeight: 600, fontSize: 15 }}>Configure filters and generate a report</p>
          <p style={{ color: 'var(--slate-400)', fontSize: 13, marginTop: 6 }}>You can also download the daily PDF report using the button above.</p>
        </div>
      )}
    </div>
  );
}

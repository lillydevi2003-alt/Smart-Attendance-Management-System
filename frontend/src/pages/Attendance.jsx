import { useEffect, useState } from 'react';
import api from '../utils/api';
import { toast } from '../components/Toast';

export default function Attendance() {
  const [classes, setClasses]   = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [students, setStudents] = useState([]);
  const [periods, setPeriods]   = useState([]);
  const [classId, setClassId]   = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [period, setPeriod]     = useState(1);
  const [date, setDate]         = useState(new Date().toISOString().split('T')[0]);
  const [statuses, setStatuses] = useState({});
  const [saving, setSaving]     = useState(false);
  const [saved, setSaved]       = useState(false);
  const [existing, setExisting] = useState([]);

  useEffect(() => {
    api.get('/classes').then(r => setClasses(r.data));
    api.get('/classes/meta/periods').then(r => setPeriods(r.data));
  }, []);

  useEffect(() => {
    if (!classId) return;
    api.get(`/classes/${classId}/subjects`).then(r => setSubjects(r.data));
    api.get(`/students?class_id=${classId}`).then(r => {
      setStudents(r.data);
      const init = {};
      r.data.forEach(s => { init[s.id] = 'present'; });
      setStatuses(init);
    });
  }, [classId]);

  // Load existing attendance for this period/subject/date
  useEffect(() => {
    if (!subjectId || !date || !period) return;
    api.get(`/attendance?subject_id=${subjectId}&date=${date}&period=${period}`)
      .then(r => {
        setExisting(r.data);
        if (r.data.length > 0) {
          const map = {};
          r.data.forEach(a => { map[a.student_id] = a.status; });
          setStatuses(prev => ({ ...prev, ...map }));
        }
      });
  }, [subjectId, date, period]);

  const markAll = status => {
    const updated = {};
    students.forEach(s => { updated[s.id] = status; });
    setStatuses(updated);
  };

  const submit = async () => {
    if (!subjectId || !classId) { toast.show('Please select class and subject', 'error'); return; }
    setSaving(true);
    const records = students.map(s => ({
      student_id: s.id, subject_id: parseInt(subjectId),
      date, period: parseInt(period), status: statuses[s.id] || 'absent'
    }));
    try {
      await api.post('/attendance', records);
      setSaved(true);
      toast.show(`Attendance saved for Period ${period}`, 'success');
      setTimeout(() => setSaved(false), 3000);
    } catch { toast.show('Failed to save attendance', 'error'); }
    finally { setSaving(false); }
  };

  const statusBtn = (id, val, label, color, bg) => (
    <button onClick={() => setStatuses(p => ({ ...p, [id]: val }))} style={{
      padding: '4px 11px', borderRadius: 5, border: 'none', cursor: 'pointer',
      fontSize: 11, fontWeight: 700, transition: 'all .12s',
      background: statuses[id] === val ? color : 'var(--slate-100)',
      color: statuses[id] === val ? '#fff' : 'var(--slate-400)',
      boxShadow: statuses[id] === val ? `0 2px 6px ${bg}` : 'none',
    }}>{label}</button>
  );

  const presentCount = Object.values(statuses).filter(v => v === 'present').length;
  const absentCount  = Object.values(statuses).filter(v => v === 'absent').length;

  return (
    <div>
      <div style={{ marginBottom: 24 }}>
        <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: 26, color: 'var(--navy)', fontWeight: 400 }}>Mark Attendance</h1>
        <p style={{ color: 'var(--slate-400)', fontSize: 13 }}>Period-wise attendance entry for each subject</p>
      </div>

      {/* Controls */}
      <div className="card" style={{ padding: '20px 22px', marginBottom: 22 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(160px,1fr))', gap: 14, marginBottom: 16 }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Class</label>
            <select className="input-field" value={classId} onChange={e => { setClassId(e.target.value); setSubjectId(''); }}>
              <option value="">— Select Class —</option>
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Subject</label>
            <select className="input-field" value={subjectId} onChange={e => setSubjectId(e.target.value)} disabled={!classId}>
              <option value="">— Select Subject —</option>
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name} ({s.code})</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Period</label>
            <select className="input-field" value={period} onChange={e => setPeriod(e.target.value)}>
              {periods.map(p => (
                <option key={p.period} value={p.period}>Period {p.period} — {p.time_range}</option>
              ))}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Date</label>
            <input type="date" className="input-field" value={date} onChange={e => setDate(e.target.value)} />
          </div>
        </div>

        {existing.length > 0 && (
          <div style={{ background: 'var(--amber-soft)', border: '1px solid #fde68a', borderRadius: 7, padding: '8px 14px', fontSize: 12, color: 'var(--amber)', marginBottom: 10 }}>
            ⚠ Attendance already exists for this period. Values loaded — saving will overwrite.
          </div>
        )}

        {students.length > 0 && (
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
            <span style={{ fontSize: 12, color: 'var(--slate-400)', marginRight: 4 }}>Mark All:</span>
            {[['present','Present','var(--teal)','rgba(13,148,136,.3)'],
              ['absent','Absent','var(--rose)','rgba(225,29,72,.25)'],
              ['late','Late','var(--amber)','rgba(217,119,6,.25)'],
              ['od','OD','var(--purple)','rgba(124,58,237,.25)']
            ].map(([v,l,c,b]) => (
              <button key={v} onClick={() => markAll(v)} className="btn btn-ghost btn-sm">{l}</button>
            ))}
          </div>
        )}
      </div>

      {/* Students table */}
      {students.length > 0 && (
        <>
          {/* Summary bar */}
          <div style={{ display: 'flex', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
            {[
              { label: 'Present', count: presentCount, color: 'var(--green)', bg: 'var(--green-soft)' },
              { label: 'Absent',  count: absentCount,  color: 'var(--rose)',  bg: 'var(--rose-soft)' },
              { label: 'Late',    count: Object.values(statuses).filter(v=>v==='late').length, color:'var(--amber)', bg:'var(--amber-soft)' },
              { label: 'OD',      count: Object.values(statuses).filter(v=>v==='od').length,   color:'var(--purple)', bg:'var(--purple-soft)' },
            ].map(x => (
              <div key={x.label} style={{ background: x.bg, borderRadius: 8, padding: '8px 16px', display: 'flex', gap: 8, alignItems: 'center' }}>
                <span style={{ fontSize: 18, fontWeight: 700, color: x.color }}>{x.count}</span>
                <span style={{ fontSize: 11, color: x.color, fontWeight: 600 }}>{x.label}</span>
              </div>
            ))}
            <div style={{ marginLeft: 'auto', display: 'flex', gap: 8, alignItems: 'center' }}>
              <span style={{ fontSize: 12, color: 'var(--slate-400)' }}>{students.length} students</span>
            </div>
          </div>

          <div className="table-wrap" style={{ marginBottom: 18 }}>
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Reg. No</th>
                  <th>Student Name</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={s.id} style={{ background: statuses[s.id] === 'absent' ? '#fff5f5' : undefined }}>
                    <td style={{ color: 'var(--slate-400)', width: 40 }}>{i + 1}</td>
                    <td>
                      <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy)', fontSize: 13, background: 'var(--blue-soft)', padding: '2px 8px', borderRadius: 5 }}>
                        {s.reg_no}
                      </span>
                    </td>
                    <td style={{ fontWeight: 500 }}>{s.name}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6 }}>
                        {statusBtn(s.id, 'present', 'P', 'var(--teal)',   'rgba(13,148,136,.35)')}
                        {statusBtn(s.id, 'absent',  'A', 'var(--rose)',   'rgba(225,29,72,.3)')}
                        {statusBtn(s.id, 'late',    'L', 'var(--amber)',  'rgba(217,119,6,.3)')}
                        {statusBtn(s.id, 'od',      'OD','var(--purple)', 'rgba(124,58,237,.3)')}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={submit} disabled={saving} className="btn btn-success" style={{ padding: '10px 28px' }}>
              {saving ? 'Saving…' : saved ? '✓ Saved!' : `Save Period ${period} Attendance`}
            </button>
          </div>
        </>
      )}

      {classId && students.length === 0 && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--slate-400)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>👥</div>
          <p>No students found for this class.</p>
        </div>
      )}

      {!classId && (
        <div style={{ textAlign: 'center', padding: '60px 20px', color: 'var(--slate-400)' }}>
          <div style={{ fontSize: 40, marginBottom: 12 }}>✏️</div>
          <p style={{ fontWeight: 600, color: 'var(--slate-600)' }}>Select a class and subject to begin</p>
          <p style={{ fontSize: 12, marginTop: 6 }}>Choose the period and date, then mark each student's attendance.</p>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import api from '../utils/api';
import { toast } from '../components/Toast';
import { useAuth } from '../utils/AuthContext';

const blank = { reg_no: '', name: '', class_id: '', email: '', phone: '' };

export default function Students() {
  const { isAdmin, user } = useAuth();
  const [students, setStudents] = useState([]);
  const [classes, setClasses]   = useState([]);
  const [form, setForm]         = useState(blank);
  const [editing, setEditing]   = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch]     = useState('');
  const [filterClass, setFilterClass] = useState('');
  const [loading, setLoading]   = useState(true);

  const load = () => {
    const q = filterClass ? `?class_id=${filterClass}` : '';
    api.get(`/students${q}`).then(r => setStudents(r.data)).finally(() => setLoading(false));
  };

  useEffect(() => {
    api.get('/classes').then(r => setClasses(r.data));
    load();
  }, []);

  useEffect(() => { load(); }, [filterClass]);

  const openAdd = () => { setForm(blank); setEditing(null); setShowModal(true); };
  const openEdit = s => { setForm({ reg_no: s.reg_no, name: s.name, class_id: s.class_id, email: s.email || '', phone: s.phone || '' }); setEditing(s.id); setShowModal(true); };

  const save = async () => {
    if (!form.reg_no || !form.name || !form.class_id) { toast.show('Reg No, Name and Class are required', 'error'); return; }
    try {
      if (editing) {
        await api.put(`/students/${editing}`, form);
        toast.show('Student updated successfully', 'success');
      } else {
        await api.post('/students', form);
        toast.show('Student added successfully', 'success');
      }
      setShowModal(false); setForm(blank); setEditing(null); load();
    } catch (e) {
      toast.show(e.response?.data?.error || 'Error saving student', 'error');
    }
  };

  const del = async id => {
    if (!window.confirm('Remove this student from the system?')) return;
    try {
      await api.delete(`/students/${id}`);
      toast.show('Student removed', 'success');
      load();
    } catch { toast.show('Failed to remove student', 'error'); }
  };

  const filtered = students.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.reg_no.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: 26, color: 'var(--navy)', fontWeight: 400 }}>Students</h1>
          <p style={{ color: 'var(--slate-400)', fontSize: 13 }}>Manage student records — {students.length} enrolled</p>
        </div>
        <button onClick={openAdd} className="btn btn-primary">+ Add Student</button>
      </div>

      {/* Filters */}
      <div className="card" style={{ padding: '14px 18px', marginBottom: 18, display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <input className="input-field" style={{ maxWidth: 240 }} placeholder="🔍  Search by name or reg. no…" value={search} onChange={e => setSearch(e.target.value)} />
        <select className="input-field" style={{ maxWidth: 220 }} value={filterClass} onChange={e => setFilterClass(e.target.value)}>
          <option value="">All Classes</option>
          {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <span style={{ fontSize: 12, color: 'var(--slate-400)', marginLeft: 'auto' }}>{filtered.length} student{filtered.length !== 1 ? 's' : ''} shown</span>
      </div>

      {/* Table */}
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>#</th><th>Reg. No</th><th>Student Name</th>
              <th>Class</th><th>Department</th><th>Email</th><th>Phone</th><th>Added By</th>
              {isAdmin && <th>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--slate-400)' }}>Loading…</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={9} style={{ textAlign: 'center', padding: 40, color: 'var(--slate-400)' }}>No students found</td></tr>
            ) : filtered.map((s, i) => (
              <tr key={s.id}>
                <td style={{ color: 'var(--slate-400)', fontSize: 12 }}>{i + 1}</td>
                <td>
                  <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy)', background: 'var(--blue-soft)', padding: '2px 8px', borderRadius: 5, fontSize: 12 }}>
                    {s.reg_no}
                  </span>
                </td>
                <td style={{ fontWeight: 600, color: 'var(--slate-800)' }}>{s.name}</td>
                <td>{s.class_name}</td>
                <td style={{ fontSize: 12, color: 'var(--slate-500)' }}>{s.dept_name}</td>
                <td style={{ fontSize: 12, color: 'var(--slate-500)' }}>{s.email || '—'}</td>
                <td style={{ fontSize: 12, color: 'var(--slate-500)' }}>{s.phone || '—'}</td>
                <td style={{ fontSize: 12 }}><span className="badge badge-slate">{s.added_by || '—'}</span></td>
                {isAdmin && (
                  <td>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button onClick={() => openEdit(s)} className="btn btn-ghost btn-sm">Edit</button>
                      <button onClick={() => del(s.id)} className="btn btn-sm" style={{ background: 'var(--rose-soft)', color: 'var(--rose)', border: 'none' }}>Remove</button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>{editing ? 'Edit Student' : 'Add New Student'}</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Registration Number *</label>
                  <input className="input-field" placeholder="e.g. 21CS001" value={form.reg_no}
                    onChange={e => setForm({ ...form, reg_no: e.target.value.toUpperCase() })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Full Name *</label>
                  <input className="input-field" placeholder="Student full name" value={form.name}
                    onChange={e => setForm({ ...form, name: e.target.value })} />
                </div>
                <div className="form-group" style={{ gridColumn: '1/-1' }}>
                  <label className="form-label">Class *</label>
                  <select className="input-field" value={form.class_id} onChange={e => setForm({ ...form, class_id: e.target.value })}>
                    <option value="">— Select Class —</option>
                    {classes.map(c => <option key={c.id} value={c.id}>{c.name} ({c.dept_code})</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input className="input-field" type="email" placeholder="student@college.edu" value={form.email}
                    onChange={e => setForm({ ...form, email: e.target.value })} />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input className="input-field" placeholder="Mobile number" value={form.phone}
                    onChange={e => setForm({ ...form, phone: e.target.value })} />
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={save} className="btn btn-primary">{editing ? 'Update Student' : 'Add Student'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

import { useEffect, useState } from 'react';
import api from '../utils/api';
import { toast } from '../components/Toast';
import { useAuth } from '../utils/AuthContext';
import { useNavigate } from 'react-router-dom';

export default function AdminPanel() {
  const { isAdmin, user } = useAuth();
  const navigate = useNavigate();
  const [staff, setStaff]       = useState([]);
  const [tab, setTab]           = useState('staff');
  const [showModal, setShowModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [form, setForm]         = useState({ username: '', password: '', full_name: '' });
  const [editForm, setEditForm] = useState({ username: '', password: '', full_name: '' });
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (!isAdmin) { navigate('/'); return; }
    loadStaff();
  }, []);

  const loadStaff = () => api.get('/auth/staff').then(r => setStaff(r.data));

  const addStaff = async () => {
    if (!form.username || !form.password || !form.full_name) { toast.show('All fields required', 'error'); return; }
    setLoading(true);
    try {
      await api.post('/auth/staff', form);
      toast.show('Staff member added', 'success');
      setShowModal(false); setForm({ username: '', password: '', full_name: '' }); loadStaff();
    } catch (e) { toast.show(e.response?.data?.error || 'Error adding staff', 'error'); }
    finally { setLoading(false); }
  };

  const delStaff = async id => {
    if (!window.confirm('Remove this staff member?')) return;
    try { await api.delete(`/auth/staff/${id}`); toast.show('Staff removed', 'success'); loadStaff(); }
    catch (e) { toast.show(e.response?.data?.error || 'Error', 'error'); }
  };

  const editStaff = async () => {
    if (!editForm.username || !editForm.full_name) {
      toast.show('Username and Full Name are required', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.put(`/auth/staff/${selectedStaff.id}`, editForm);
      toast.show('Staff member updated successfully', 'success');
      setShowEditModal(false);
      setSelectedStaff(null);
      setEditForm({ username: '', password: '', full_name: '' });
      loadStaff();
    } catch (e) {
      toast.show(e.response?.data?.error || 'Error updating staff', 'error');
    } finally {
      setLoading(false);
    }
  };

  if (!isAdmin) return null;

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: 26, color: 'var(--navy)', fontWeight: 400 }}>Admin Panel</h1>
          <p style={{ color: 'var(--slate-400)', fontSize: 13 }}>Manage staff accounts and system settings</p>
        </div>
        <button onClick={() => setShowModal(true)} className="btn btn-primary">+ Add Staff Member</button>
      </div>

      {/* Admin notice */}
      <div style={{ background: 'var(--amber-soft)', border: '1px solid #fde68a', borderRadius: 10, padding: '12px 18px', marginBottom: 22, display: 'flex', gap: 10, alignItems: 'flex-start' }}>
        <span style={{ fontSize: 18 }}>🔒</span>
        <div>
          <p style={{ fontWeight: 700, color: 'var(--amber)', fontSize: 13, marginBottom: 2 }}>Admin-Only Access</p>
          <p style={{ color: 'var(--amber)', fontSize: 12 }}>
            Only Admins can add/remove staff. Staff (Class Incharges) can add students and mark attendance for their assigned class.
            Deletion of student records is restricted to Admins only.
          </p>
        </div>
      </div>

      {/* Role permissions table */}
      <div className="card" style={{ padding: '20px 22px', marginBottom: 22 }}>
        <h3 style={{ fontSize: 14, fontWeight: 700, color: 'var(--slate-700)', marginBottom: 14 }}>Permission Matrix</h3>
        <div className="table-wrap" style={{ boxShadow: 'none', border: '1px solid var(--slate-200)' }}>
          <table>
            <thead>
              <tr>
                <th>Action</th>
                <th>Admin</th>
                <th>Staff (Class Incharge)</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Mark Attendance', '✓', '✓'],
                ['View Students',   '✓', '✓ (own class)'],
                ['Add Students',    '✓', '✓ (own class)'],
                ['Edit Students',   '✓', '✗'],
                ['Delete Students', '✓', '✗'],
                ['Add Staff',       '✓', '✗'],
                ['Remove Staff',    '✓', '✗'],
                ['Download Reports','✓', '✓'],
                ['View Admin Panel','✓', '✗'],
              ].map(([action, admin, staff]) => (
                <tr key={action}>
                  <td style={{ fontWeight: 500 }}>{action}</td>
                  <td><span className="badge badge-green">{admin}</span></td>
                  <td><span className={`badge ${staff.startsWith('✓') ? 'badge-blue' : 'badge-slate'}`}>{staff}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staff list */}
      <h2 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-700)', marginBottom: 14 }}>
        Staff & Admin Accounts ({staff.length})
      </h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>#</th><th>Full Name</th><th>Username</th><th>Role</th><th>Added On</th><th>Actions</th></tr>
          </thead>
          <tbody>
            {staff.map((s, i) => (
              <tr key={s.id}>
                <td style={{ color: 'var(--slate-400)', fontSize: 12 }}>{i + 1}</td>
                <td style={{ fontWeight: 600 }}>{s.full_name}</td>
                <td><code style={{ background: 'var(--slate-100)', padding: '2px 8px', borderRadius: 4, fontSize: 12 }}>{s.username}</code></td>
                <td>
                  <span className={`badge ${s.role === 'admin' ? 'badge-rose' : 'badge-blue'}`}>
                    {s.role === 'admin' ? '🔒 Admin' : '👨‍🏫 Staff'}
                  </span>
                </td>
                <td style={{ fontSize: 12, color: 'var(--slate-400)' }}>
                  {new Date(s.created_at).toLocaleDateString('en-IN')}
                </td>
                <td>
                  {s.role !== 'admin' ? (
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        onClick={() => {
                          setSelectedStaff(s);
                          setEditForm({ username: s.username, password: '', full_name: s.full_name });
                          setShowEditModal(true);
                        }}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 10px', fontSize: 11 }}
                      >
                        ✏️ Edit
                      </button>
                      <button
                        onClick={() => delStaff(s.id)}
                        className="btn btn-ghost btn-sm"
                        style={{ padding: '4px 10px', fontSize: 11, color: 'var(--rose)', borderColor: 'rgba(225,29,72,.2)' }}
                      >
                        🗑️ Remove
                      </button>
                    </div>
                  ) : String(s.id) === String(user?.id) ? (
                    <button
                      onClick={() => {
                        setSelectedStaff(s);
                        setEditForm({ username: s.username, password: '', full_name: s.full_name });
                        setShowEditModal(true);
                      }}
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '4px 10px', fontSize: 11 }}
                    >
                      ✏️ Edit Profile
                    </button>
                  ) : (
                    <span style={{ fontSize: 12, color: 'var(--slate-300)' }}>—</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add Staff Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Add Staff Member</h3>
              <button className="modal-close" onClick={() => setShowModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'var(--blue-soft)', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 12, color: 'var(--blue)' }}>
                Staff members can log in and mark attendance for their assigned class. Only admins can add/remove staff.
              </div>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="input-field" placeholder="Dr. / Prof. / Mr. / Ms. Full Name"
                  value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Username *</label>
                <input className="input-field" placeholder="e.g. dr.smith (used for login)"
                  value={form.username} onChange={e => setForm({ ...form, username: e.target.value.toLowerCase() })} />
              </div>
              <div className="form-group">
                <label className="form-label">Password *</label>
                <input type="password" className="input-field" placeholder="Set a secure password"
                  value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={addStaff} disabled={loading} className="btn btn-primary">
                {loading ? 'Adding…' : 'Add Staff Member'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Modal */}
      {showEditModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Edit Staff Member Details</h3>
              <button className="modal-close" onClick={() => {
                setShowEditModal(false);
                setSelectedStaff(null);
                setEditForm({ username: '', password: '', full_name: '' });
              }}>×</button>
            </div>
            <div className="modal-body">
              <div style={{ background: 'var(--blue-soft)', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', marginBottom: 16, fontSize: 12, color: 'var(--blue)' }}>
                Leave the password field blank if you do not wish to update the staff member's password.
              </div>
              <div className="form-group">
                <label className="form-label">Full Name *</label>
                <input className="input-field" placeholder="Dr. / Prof. / Mr. / Ms. Full Name"
                  value={editForm.full_name} onChange={e => setEditForm({ ...editForm, full_name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Username *</label>
                <input className="input-field" placeholder="e.g. dr.smith (used for login)"
                  value={editForm.username} onChange={e => setEditForm({ ...editForm, username: e.target.value.toLowerCase() })} />
              </div>
              <div className="form-group">
                <label className="form-label">New Password (optional)</label>
                <input type="password" className="input-field" placeholder="Leave blank to keep current password"
                  value={editForm.password} onChange={e => setEditForm({ ...editForm, password: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => {
                setShowEditModal(false);
                setSelectedStaff(null);
                setEditForm({ username: '', password: '', full_name: '' });
              }} className="btn btn-ghost">Cancel</button>
              <button onClick={editStaff} disabled={loading} className="btn btn-primary">
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

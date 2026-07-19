import { useEffect, useState } from 'react';
import api from '../utils/api';
import { toast } from '../components/Toast';
import { useAuth } from '../utils/AuthContext';

export default function Setup() {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin';

  const [activeTab, setActiveTab] = useState('classes');
  
  // Lists
  const [classes, setClasses] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [periods, setPeriods] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [staff, setStaff] = useState([]);
  
  // Modals
  const [showClassModal, setShowClassModal] = useState(false);
  const [showClassEditModal, setShowClassEditModal] = useState(false);
  const [showSubjModal, setShowSubjModal] = useState(false);
  const [showSubjEditModal, setShowSubjEditModal] = useState(false);
  const [showPeriodModal, setShowPeriodModal] = useState(false);
  const [showDeptEditModal, setShowDeptEditModal] = useState(false);
  const [showDeptAddModal, setShowDeptAddModal] = useState(false);
  
  // Forms
  const [classForm, setClassForm] = useState({ name: '', department_id: '', semester: 1, section: 'A', incharge_id: '' });
  const [classEditForm, setClassEditForm] = useState({ name: '', department_id: '', semester: 1, section: 'A', incharge_id: '' });
  const [subjForm, setSubjForm] = useState({ name: '', code: '', class_id: '', staff_id: '' });
  const [subjEditForm, setSubjEditForm] = useState({ name: '', code: '', class_id: '', staff_id: '' });
  const [deptEditForm, setDeptEditForm] = useState({ name: '', code: '' });
  const [deptAddForm, setDeptAddForm] = useState({ name: '', code: '' });
  
  // Selections
  const [selectedClass, setSelectedClass] = useState(null);
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedPeriod, setSelectedPeriod] = useState({ period: 1, time_range: '' });
  const [selectedDept, setSelectedDept] = useState(null);
  
  // Subject filtering and creation modes
  const [subjDeptFilter, setSubjDeptFilter] = useState('');
  const [subjSemFilter, setSubjSemFilter] = useState('');
  const [subjCreationMode, setSubjCreationMode] = useState('single'); // 'single' or 'dept_sem'
  const [subjDeptId, setSubjDeptId] = useState('');
  const [subjSemester, setSubjSemester] = useState('1');
  const [subjSectionTeachers, setSubjSectionTeachers] = useState({}); // { classId: staffId }

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [clsRes, subjRes, periodsRes, deptRes, staffRes] = await Promise.all([
        api.get('/classes'),
        api.get('/classes/meta/subjects'),
        api.get('/classes/meta/periods'),
        api.get('/classes/meta/departments'),
        api.get('/auth/staff'),
      ]);
      setClasses(clsRes.data);
      setSubjects(subjRes.data);
      setPeriods(periodsRes.data);
      setDepartments(deptRes.data);
      setStaff(staffRes.data);
    } catch (err) {
      toast.show('Failed to load setup configuration', 'error');
    }
  };

  const handleAddClass = async () => {
    const { name, department_id, semester, section, incharge_id } = classForm;
    if (!name || !department_id || !semester || !section || !incharge_id) {
      toast.show('All fields are required', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.post('/classes', {
        name,
        department_id: parseInt(department_id),
        semester: parseInt(semester),
        section,
        incharge_id: parseInt(incharge_id)
      });
      toast.show('Class added successfully', 'success');
      setShowClassModal(false);
      setClassForm({ name: '', department_id: '', semester: 1, section: 'A', incharge_id: '' });
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to add class', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddSubject = async () => {
    if (subjCreationMode === 'single') {
      const { name, code, class_id, staff_id } = subjForm;
      if (!name || !code || !class_id || !staff_id) {
        toast.show('All fields are required', 'error');
        return;
      }
      setLoading(true);
      try {
        await api.post('/classes/subjects', {
          name,
          code,
          class_id: parseInt(class_id),
          staff_id: parseInt(staff_id)
        });
        toast.show('Subject added successfully', 'success');
        setShowSubjModal(false);
        setSubjForm({ name: '', code: '', class_id: '', staff_id: '' });
        loadData();
      } catch (err) {
        toast.show(err.response?.data?.error || 'Failed to add subject', 'error');
      } finally {
        setLoading(false);
      }
    } else {
      const { name, code } = subjForm;
      if (!name || !code || !subjDeptId || !subjSemester) {
        toast.show('Subject Name, Code, Department, and Semester are required', 'error');
        return;
      }
      const matchingClasses = classes.filter(c => String(c.department_id) === String(subjDeptId) && String(c.semester) === String(subjSemester));
      if (matchingClasses.length === 0) {
        toast.show('No classes found matching the selected department and semester', 'error');
        return;
      }
      const sections = [];
      for (const cls of matchingClasses) {
        const staffId = subjSectionTeachers[cls.id];
        if (!staffId) {
          toast.show(`Please assign a teacher for section ${cls.section}`, 'error');
          return;
        }
        sections.push({ class_id: cls.id, staff_id: parseInt(staffId) });
      }
      setLoading(true);
      try {
        await api.post('/classes/subjects', {
          name,
          code,
          sections
        });
        toast.show('Subject created for all sections successfully', 'success');
        setShowSubjModal(false);
        setSubjForm({ name: '', code: '', class_id: '', staff_id: '' });
        setSubjSectionTeachers({});
        loadData();
      } catch (err) {
        toast.show(err.response?.data?.error || 'Failed to add subjects', 'error');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleEditSubject = async () => {
    const { name, code, class_id, staff_id } = subjEditForm;
    if (!name || !code || !class_id || !staff_id) {
      toast.show('All fields are required', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.put(`/classes/subjects/${selectedSubject.id}`, {
        name,
        code,
        class_id: parseInt(class_id),
        staff_id: parseInt(staff_id)
      });
      toast.show('Subject updated successfully', 'success');
      setShowSubjEditModal(false);
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to update subject', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteSubject = async (id) => {
    if (!window.confirm('Are you sure you want to delete this subject? All associated attendance logs will be permanently deleted.')) return;
    setLoading(true);
    try {
      await api.delete(`/classes/subjects/${id}`);
      toast.show('Subject deleted', 'success');
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to delete subject', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePeriod = async () => {
    const { period, time_range } = selectedPeriod;
    if (!time_range) {
      toast.show('Time range is required', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.put(`/classes/meta/periods/${period}`, { time_range });
      toast.show(`Period ${period} time updated`, 'success');
      setShowPeriodModal(false);
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to update period time', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEditDept = async () => {
    const { name, code } = deptEditForm;
    if (!name || !code) {
      toast.show('All fields are required', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.put(`/classes/meta/departments/${selectedDept.id}`, { name, code });
      toast.show('Department updated successfully', 'success');
      setShowDeptEditModal(false);
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to update department', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDept = async () => {
    const { name, code } = deptAddForm;
    if (!name || !code) {
      toast.show('Name and Code are required', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.post('/classes/meta/departments', { name, code });
      toast.show('Department added successfully', 'success');
      setShowDeptAddModal(false);
      setDeptAddForm({ name: '', code: '' });
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to add department', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteDept = async (id) => {
    if (!window.confirm('Warning: Deleting this department will permanently delete all associated classes, subjects, students, and attendance records. Are you sure you want to proceed?')) return;
    setLoading(true);
    try {
      await api.delete(`/classes/meta/departments/${id}`);
      toast.show('Department and all associated data deleted', 'success');
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to delete department', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleEditClass = async () => {
    const { name, department_id, semester, section, incharge_id } = classEditForm;
    if (!name || !department_id || !semester || !section || !incharge_id) {
      toast.show('All fields are required', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.put(`/classes/${selectedClass.id}`, {
        name,
        department_id: parseInt(department_id),
        semester: parseInt(semester),
        section,
        incharge_id: parseInt(incharge_id)
      });
      toast.show('Class updated successfully', 'success');
      setShowClassEditModal(false);
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to update class', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteClass = async (id) => {
    if (!window.confirm('Warning: Deleting this class will permanently delete all associated subjects, student profiles, and marked attendance records. Are you sure you want to proceed?')) return;
    setLoading(true);
    try {
      await api.delete(`/classes/${id}`);
      toast.show('Class and associated data deleted', 'success');
      loadData();
    } catch (err) {
      toast.show(err.response?.data?.error || 'Failed to delete class', 'error');
    } finally {
      setLoading(false);
    }
  };


  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontFamily: "'DM Serif Display',serif", fontSize: 26, color: 'var(--navy)', fontWeight: 400 }}>Academy Setup</h1>
          <p style={{ color: 'var(--slate-400)', fontSize: 13 }}>Configure classes, academic subjects, and scheduled period times</p>
        </div>
        
        <div style={{ display: 'flex', gap: 10 }}>
          {activeTab === 'classes' && (
            <button onClick={() => setShowClassModal(true)} className="btn btn-primary">+ Add Class</button>
          )}
          {activeTab === 'subjects' && (
            <button onClick={() => setShowSubjModal(true)} className="btn btn-primary">+ Add Subject</button>
          )}
          {activeTab === 'departments' && isAdmin && (
            <button onClick={() => setShowDeptAddModal(true)} className="btn btn-primary">+ Add Department</button>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
        {[
          ['classes', '🏫 Classes'],
          ['subjects', '📚 Subjects'],
          ['periods', '🕒 Class Times'],
          ['departments', '🏢 Departments']
        ].map(([tab, label]) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`btn ${activeTab === tab ? 'btn-primary' : 'btn-ghost'}`}
            style={{ padding: '8px 16px', borderRadius: 8 }}
          >
            {label}
          </button>
        ))}
      </div>

      {/* Classes Tab */}
      {activeTab === 'classes' && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Class Name</th>
                <th>Department</th>
                <th>Semester</th>
                <th>Section</th>
                <th>Incharge</th>
                <th>Students</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>
            <tbody>
              {classes.length === 0 ? (
                <tr><td colSpan={isAdmin ? 8 : 7} style={{ textAlign: 'center', color: 'var(--slate-400)', padding: 20 }}>No classes registered</td></tr>
              ) : (
                classes.map((c, idx) => (
                  <tr key={c.id}>
                    <td style={{ color: 'var(--slate-400)', fontSize: 12 }}>{idx + 1}</td>
                    <td style={{ fontWeight: 600, color: 'var(--blue)' }}>{c.name}</td>
                    <td><span className="badge badge-blue">{c.dept_code}</span></td>
                    <td>Sem {c.semester}</td>
                    <td>Section {c.section}</td>
                    <td style={{ fontWeight: 500 }}>{c.incharge_name || '—'}</td>
                    <td>
                       <span className="badge badge-slate">{c.student_count} Students</span>
                    </td>
                    {isAdmin && (
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button
                            onClick={() => {
                              setSelectedClass(c);
                              setClassEditForm({
                                name: c.name,
                                department_id: c.department_id,
                                semester: c.semester,
                                section: c.section,
                                incharge_id: c.incharge_id || ''
                              });
                              setShowClassEditModal(true);
                            }}
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 10px', fontSize: 11 }}
                          >
                            ✏️ Edit
                          </button>
                          <button
                            onClick={() => handleDeleteClass(c.id)}
                            className="btn btn-ghost btn-sm"
                            style={{ padding: '4px 10px', fontSize: 11, color: 'var(--rose)', borderColor: 'rgba(225,29,72,.2)' }}
                          >
                            🗑️ Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Subjects Tab */}
      {activeTab === 'subjects' && (() => {
        const filteredSubjects = subjects.filter(s => {
          const deptMatch = !subjDeptFilter || String(s.department_id) === String(subjDeptFilter);
          const semMatch = !subjSemFilter || String(s.semester) === String(subjSemFilter);
          return deptMatch && semMatch;
        });

        return (
          <div>
            <div style={{ display: 'flex', gap: 10, marginBottom: 14 }}>
              <select 
                className="input-field" 
                style={{ width: 180, padding: '6px 12px', height: 34 }}
                value={subjDeptFilter} 
                onChange={e => setSubjDeptFilter(e.target.value)}
              >
                <option value="">— All Departments —</option>
                {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
              </select>

              <select 
                className="input-field" 
                style={{ width: 140, padding: '6px 12px', height: 34 }}
                value={subjSemFilter} 
                onChange={e => setSubjSemFilter(e.target.value)}
              >
                <option value="">— All Semesters —</option>
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Subject Code</th>
                    <th>Subject Name</th>
                    <th>Class</th>
                    <th>Teacher</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredSubjects.length === 0 ? (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--slate-400)', padding: 20 }}>No subjects registered</td></tr>
                  ) : (
                    filteredSubjects.map((s, idx) => (
                      <tr key={s.id}>
                        <td style={{ color: 'var(--slate-400)', fontSize: 12 }}>{idx + 1}</td>
                        <td>
                          <span style={{ fontFamily: 'monospace', fontWeight: 700, color: 'var(--navy)', background: 'var(--blue-soft)', padding: '2px 8px', borderRadius: 5, fontSize: 12 }}>
                            {s.code}
                          </span>
                        </td>
                        <td style={{ fontWeight: 600 }}>{s.name}</td>
                        <td><span className="badge badge-purple">{s.class_name}</span></td>
                        <td style={{ fontWeight: 500 }}>{s.staff_name || '—'}</td>
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={() => {
                                setSelectedSubject(s);
                                setSubjEditForm({ name: s.name, code: s.code, class_id: s.class_id, staff_id: s.staff_id || '' });
                                setShowSubjEditModal(true);
                              }}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '4px 10px', fontSize: 11 }}
                            >
                              ✏️ Edit
                            </button>
                            {isAdmin && (
                              <button
                                onClick={() => handleDeleteSubject(s.id)}
                                className="btn btn-ghost btn-sm"
                                style={{ padding: '4px 10px', fontSize: 11, color: 'var(--rose)', borderColor: 'rgba(225,29,72,.2)' }}
                              >
                                🗑️ Delete
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        );
      })()}

      {/* Periods Tab */}
      {activeTab === 'periods' && (
        <div style={{ maxWidth: 600 }}>
          <div style={{ background: 'var(--blue-soft)', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 18px', marginBottom: 18, fontSize: 13, color: 'var(--blue)' }}>
            <strong>💡 Period Management:</strong> Attendance in this system is tracked for periods 1 to 8. 
            {isAdmin ? ' As an administrator, you can update the time ranges below.' : ' These times are managed by administrators.'}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Time Range</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {periods.map(p => (
                  <tr key={p.period}>
                    <td style={{ fontWeight: 700, color: 'var(--navy)' }}>Period {p.period}</td>
                    <td style={{ fontSize: 14, fontFamily: 'monospace', fontWeight: 600 }}>{p.time_range}</td>
                    {isAdmin && (
                      <td>
                        <button
                          onClick={() => { setSelectedPeriod(p); setShowPeriodModal(true); }}
                          className="btn btn-ghost btn-sm"
                          style={{ padding: '4px 10px', fontSize: 11 }}
                        >
                          ✏️ Edit Time
                        </button>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Departments Tab */}
      {activeTab === 'departments' && (
        <div style={{ maxWidth: 800 }}>
          <div style={{ background: 'var(--blue-soft)', border: '1px solid #bfdbfe', borderRadius: 8, padding: '12px 18px', marginBottom: 18, fontSize: 13, color: 'var(--blue)' }}>
            <strong>🏢 Department Management:</strong> View and manage academic departments.
            {isAdmin ? ' As an administrator, you can edit the department names and codes below.' : ' Department configuration is managed by administrators.'}
          </div>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Department Name</th>
                  <th>Code</th>
                  {isAdmin && <th>Actions</th>}
                </tr>
              </thead>
              <tbody>
                {departments.length === 0 ? (
                  <tr><td colSpan={isAdmin ? 4 : 3} style={{ textAlign: 'center', color: 'var(--slate-400)', padding: 20 }}>No departments found</td></tr>
                ) : (
                  departments.map((d, idx) => (
                    <tr key={d.id}>
                      <td style={{ color: 'var(--slate-400)', fontSize: 12 }}>{idx + 1}</td>
                      <td style={{ fontWeight: 600, color: 'var(--navy)' }}>{d.name}</td>
                      <td><span className="badge badge-purple">{d.code}</span></td>
                      {isAdmin && (
                        <td>
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button
                              onClick={() => {
                                setSelectedDept(d);
                                setDeptEditForm({ name: d.name, code: d.code });
                                setShowDeptEditModal(true);
                              }}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '4px 10px', fontSize: 11 }}
                            >
                              ✏️ Edit
                            </button>
                            <button
                              onClick={() => handleDeleteDept(d.id)}
                              className="btn btn-ghost btn-sm"
                              style={{ padding: '4px 10px', fontSize: 11, color: 'var(--rose)', borderColor: 'rgba(225,29,72,.2)' }}
                            >
                              🗑️ Delete
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Class Modal */}
      {showClassModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowClassModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Create New Class</h3>
              <button className="modal-close" onClick={() => setShowClassModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Class Name *</label>
                <input className="input-field" placeholder="e.g. III Year CSE"
                  value={classForm.name} onChange={e => setClassForm({ ...classForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <select className="input-field" value={classForm.department_id}
                  onChange={e => setClassForm({ ...classForm, department_id: e.target.value })}>
                  <option value="">— Select Department —</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Semester *</label>
                <select className="input-field" value={classForm.semester}
                  onChange={e => setClassForm({ ...classForm, semester: parseInt(e.target.value) })}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <input className="input-field" placeholder="e.g. A"
                  value={classForm.section} onChange={e => setClassForm({ ...classForm, section: e.target.value.toUpperCase() })} />
              </div>
              <div className="form-group">
                <label className="form-label">Class Incharge (Teacher) *</label>
                <select className="input-field" value={classForm.incharge_id}
                  onChange={e => setClassForm({ ...classForm, incharge_id: e.target.value })}>
                  <option value="">— Select Teacher —</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowClassModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleAddClass} disabled={loading} className="btn btn-primary">
                {loading ? 'Creating…' : 'Create Class'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Subject Modal */}
      {showSubjModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowSubjModal(false)}>
          <div className="modal" style={{ maxWidth: 550 }}>
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Create Academic Subject</h3>
              <button className="modal-close" onClick={() => {
                setShowSubjModal(false);
                setSubjSectionTeachers({});
              }}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Subject Name *</label>
                <input className="input-field" placeholder="e.g. Database Management Systems"
                  value={subjForm.name} onChange={e => setSubjForm({ ...subjForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Subject Code *</label>
                <input className="input-field" placeholder="e.g. CS302"
                  value={subjForm.code} onChange={e => setSubjForm({ ...subjForm, code: e.target.value })} />
              </div>

              {/* Mode Toggle */}
              <div className="form-group">
                <label className="form-label">Assign To *</label>
                <div style={{ display: 'flex', gap: 16, marginTop: 4 }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>
                    <input type="radio" checked={subjCreationMode === 'single'} onChange={() => setSubjCreationMode('single')} />
                    Single Class Section
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, cursor: 'pointer', fontWeight: 500 }}>
                    <input type="radio" checked={subjCreationMode === 'dept_sem'} onChange={() => setSubjCreationMode('dept_sem')} />
                    Entire Dept & Semester
                  </label>
                </div>
              </div>

              {subjCreationMode === 'single' ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Assigned Class *</label>
                    <select className="input-field" value={subjForm.class_id}
                      onChange={e => setSubjForm({ ...subjForm, class_id: e.target.value })}>
                      <option value="">— Select Class —</option>
                      {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Subject Teacher *</label>
                    <select className="input-field" value={subjForm.staff_id}
                      onChange={e => setSubjForm({ ...subjForm, staff_id: e.target.value })}>
                      <option value="">— Select Teacher —</option>
                      {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                    </select>
                  </div>
                </>
              ) : (
                <>
                  <div className="form-group" style={{ display: 'flex', gap: 12 }}>
                    <div style={{ flex: 1 }}>
                      <label className="form-label">Department *</label>
                      <select className="input-field" value={subjDeptId}
                        onChange={e => { setSubjDeptId(e.target.value); setSubjSectionTeachers({}); }}>
                        <option value="">— Select —</option>
                        {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                      </select>
                    </div>
                    <div style={{ flex: 1 }}>
                      <label className="form-label">Semester *</label>
                      <select className="input-field" value={subjSemester}
                        onChange={e => { setSubjSemester(e.target.value); setSubjSectionTeachers({}); }}>
                        {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={String(s)}>Semester {s}</option>)}
                      </select>
                    </div>
                  </div>

                  {subjDeptId && subjSemester && (() => {
                    const matchingClasses = classes.filter(c => String(c.department_id) === String(subjDeptId) && String(c.semester) === String(subjSemester));
                    if (matchingClasses.length === 0) {
                      return <div style={{ fontSize: 12, color: 'var(--rose)', marginTop: 8 }}>⚠️ No classes/sections found for this department and semester.</div>;
                    }
                    return (
                      <div style={{ background: 'var(--slate-50)', padding: '12px 14px', borderRadius: 8, border: '1px solid var(--slate-200)', marginTop: 12 }}>
                        <p style={{ fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--slate-700)' }}>Assign Teachers for Sections:</p>
                        {matchingClasses.map(cls => (
                          <div key={cls.id} className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
                            <span style={{ fontSize: 13, fontWeight: 600, width: 140 }}>Section {cls.section}:</span>
                            <select 
                              className="input-field" 
                              style={{ flex: 1, padding: '4px 8px', height: 30 }}
                              value={subjSectionTeachers[cls.id] || ''}
                              onChange={e => setSubjSectionTeachers({ ...subjSectionTeachers, [cls.id]: e.target.value })}
                            >
                              <option value="">— Select Teacher —</option>
                              {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                            </select>
                          </div>
                        ))}
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
            <div className="modal-footer">
              <button onClick={() => {
                setShowSubjModal(false);
                setSubjSectionTeachers({});
              }} className="btn btn-ghost">Cancel</button>
              <button onClick={handleAddSubject} disabled={loading} className="btn btn-primary">
                {loading ? 'Creating…' : 'Create Subject'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Period Time Modal */}
      {showPeriodModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowPeriodModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Edit Class Period Time</h3>
              <button className="modal-close" onClick={() => setShowPeriodModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Period Number</label>
                <input className="input-field" value={`Period ${selectedPeriod.period}`} disabled />
              </div>
              <div className="form-group">
                <label className="form-label">Time Range *</label>
                <input className="input-field" placeholder="e.g. 8:00–8:50"
                  value={selectedPeriod.time_range} onChange={e => setSelectedPeriod({ ...selectedPeriod, time_range: e.target.value })} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowPeriodModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleUpdatePeriod} disabled={loading} className="btn btn-primary">
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Subject Modal */}
      {showSubjEditModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowSubjEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Edit Academic Subject</h3>
              <button className="modal-close" onClick={() => setShowSubjEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Subject Name *</label>
                <input className="input-field" placeholder="e.g. Database Management Systems"
                  value={subjEditForm.name} onChange={e => setSubjEditForm({ ...subjEditForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Subject Code *</label>
                <input className="input-field" placeholder="e.g. CS302"
                  value={subjEditForm.code} onChange={e => setSubjEditForm({ ...subjEditForm, code: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Assigned Class *</label>
                <select className="input-field" value={subjEditForm.class_id}
                  onChange={e => setSubjEditForm({ ...subjEditForm, class_id: e.target.value })}>
                  <option value="">— Select Class —</option>
                  {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Subject Teacher *</label>
                <select className="input-field" value={subjEditForm.staff_id}
                  onChange={e => setSubjEditForm({ ...subjEditForm, staff_id: e.target.value })}>
                  <option value="">— Select Teacher —</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowSubjEditModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleEditSubject} disabled={loading} className="btn btn-primary">
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Department Modal */}
      {showDeptEditModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowDeptEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Edit Academic Department</h3>
              <button className="modal-close" onClick={() => setShowDeptEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Department Name *</label>
                <input className="input-field" placeholder="e.g. Computer Science Engineering"
                  value={deptEditForm.name} onChange={e => setDeptEditForm({ ...deptEditForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department Code *</label>
                <input className="input-field" placeholder="e.g. CSE"
                  value={deptEditForm.code} onChange={e => setDeptEditForm({ ...deptEditForm, code: e.target.value.toUpperCase() })} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowDeptEditModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleEditDept} disabled={loading} className="btn btn-primary">
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Department Modal */}
      {showDeptAddModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowDeptAddModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Create Academic Department</h3>
              <button className="modal-close" onClick={() => setShowDeptAddModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Department Name *</label>
                <input className="input-field" placeholder="e.g. Computer Science Engineering"
                  value={deptAddForm.name} onChange={e => setDeptAddForm({ ...deptAddForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department Code *</label>
                <input className="input-field" placeholder="e.g. CSE"
                  value={deptAddForm.code} onChange={e => setDeptAddForm({ ...deptAddForm, code: e.target.value.toUpperCase() })} />
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowDeptAddModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleAddDept} disabled={loading} className="btn btn-primary">
                {loading ? 'Creating…' : 'Create Department'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Class Modal */}
      {showClassEditModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowClassEditModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--slate-800)' }}>Edit Class Details</h3>
              <button className="modal-close" onClick={() => setShowClassEditModal(false)}>×</button>
            </div>
            <div className="modal-body">
              <div className="form-group">
                <label className="form-label">Class Name *</label>
                <input className="input-field" placeholder="e.g. III Year CSE"
                  value={classEditForm.name} onChange={e => setClassEditForm({ ...classEditForm, name: e.target.value })} />
              </div>
              <div className="form-group">
                <label className="form-label">Department *</label>
                <select className="input-field" value={classEditForm.department_id}
                  onChange={e => setClassEditForm({ ...classEditForm, department_id: e.target.value })}>
                  <option value="">— Select Department —</option>
                  {departments.map(d => <option key={d.id} value={d.id}>{d.name} ({d.code})</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Semester *</label>
                <select className="input-field" value={classEditForm.semester}
                  onChange={e => setClassEditForm({ ...classEditForm, semester: parseInt(e.target.value) })}>
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Section *</label>
                <input className="input-field" placeholder="e.g. A"
                  value={classEditForm.section} onChange={e => setClassEditForm({ ...classEditForm, section: e.target.value.toUpperCase() })} />
              </div>
              <div className="form-group">
                <label className="form-label">Class Incharge (Teacher) *</label>
                <select className="input-field" value={classEditForm.incharge_id}
                  onChange={e => setClassEditForm({ ...classEditForm, incharge_id: e.target.value })}>
                  <option value="">— Select Teacher —</option>
                  {staff.map(s => <option key={s.id} value={s.id}>{s.full_name}</option>)}
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button onClick={() => setShowClassEditModal(false)} className="btn btn-ghost">Cancel</button>
              <button onClick={handleEditClass} disabled={loading} className="btn btn-primary">
                {loading ? 'Saving…' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

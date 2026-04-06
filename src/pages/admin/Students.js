import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../components/common/ConfirmDialog';
import SearchSelect from '../../components/common/SearchSelect';
import '../../styles/dashboard.css';

const EMPTY_FORM = {
  name: '', admissionNo: '', medium: 'english', phone: '',
  parentName: '', parentPhone: '', section: '', gender: '', dob: '', address: '',
};

const Students = ({ readOnly = false }) => {
  const { user }    = useAuth();
  const { toast }   = useToast();
  const { confirm } = useConfirm();
  const navigate    = useNavigate();

  // collegeadmin and clerk are always scoped to their own college
  const isScoped   = ['collegeadmin', 'clerk'].includes(user?.role);
  const myCollege  = user?.college; // ObjectId string

  const [students, setStudents]     = useState([]);
  const [meta, setMeta]             = useState({});
  const [page, setPage]             = useState(1);
  const [search, setSearch]         = useState('');
  const [showModal, setShowModal]   = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm]             = useState(EMPTY_FORM);
  const [formError, setFormError]   = useState('');
  const [saving, setSaving]         = useState(false);

  const [sessions, setSessions] = useState([]);
  const [classes, setClasses]   = useState([]);
  const [colleges, setColleges] = useState([]);

  // For scoped roles, college is fixed to their own. For admin/superadmin, it's selectable.
  const [selCollege, setSelCollege] = useState(isScoped ? myCollege : '');
  const [selSession, setSelSession] = useState('');
  const [selClass, setSelClass]     = useState('');

  const [importFile, setImportFile]       = useState(null);
  const [importSession, setImportSession] = useState('');
  const [importResult, setImportResult]   = useState(null);
  const [importing, setImporting]         = useState(false);

  const load = () => {
    const params = { page, limit: 10 };
    if (search)     params.search  = search;
    if (selCollege) params.college = selCollege;
    if (selSession) params.session = selSession;
    if (selClass)   params.class   = selClass;
    api.get('/students', { params })
      .then(r => { setStudents(r.data.data || []); setMeta(r.data.meta || {}); })
      .catch(() => {});
  };

  useEffect(() => { load(); }, [page, search, selCollege, selSession, selClass]);

  useEffect(() => {
    // Only load colleges list for admin/superadmin — scoped roles don't need it
    if (!isScoped) api.get('/colleges').then(r => setColleges(r.data.data || [])).catch(() => {});
    api.get('/sessions').then(r => setSessions(r.data.data || [])).catch(() => {});
    api.get('/classes').then(r  => setClasses(r.data.data  || [])).catch(() => {});
  }, []);

  const openAdd = () => {
    setEditTarget(null);
    setForm(EMPTY_FORM);
    setFormError('');
    // reset session/class but keep college fixed for scoped roles
    setSelSession('');
    setSelClass('');
    if (!isScoped) setSelCollege('');
    setShowModal('add');
  };

  const openEdit = (student) => {
    setEditTarget(student);
    setForm({
      name:        student.name        || '',
      admissionNo: student.admissionNo || '',
      medium:      student.medium      || 'english',
      phone:       student.phone       || '',
      parentName:  student.parentName  || '',
      parentPhone: student.parentPhone || '',
      section:     student.section     || '',
      gender:      student.gender      || '',
      dob:         student.dob ? student.dob.split('T')[0] : '',
      address:     student.address     || '',
    });
    setSelSession(student.session?._id || student.session || '');
    setSelClass(student.class?._id     || student.class   || '');
    if (!isScoped) setSelCollege(student.college?._id || student.college || '');
    setFormError('');
    setShowModal('edit');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return setFormError('Student name is required');
    if (!isScoped && !selCollege) return setFormError('Please select a college');
    if (!selSession) return setFormError('Please select a session');
    if (!selClass)   return setFormError('Please select a class');
    setFormError('');
    setSaving(true);
    try {
      // For scoped roles, backend will enforce their college — we still send it for clarity
      const body = { ...form, session: selSession, class: selClass };
      if (!isScoped) body.college = selCollege; // only send college for admin
      if (!body.admissionNo) delete body.admissionNo;

      if (showModal === 'edit') {
        await api.put(`/students/${editTarget._id}`, body);
        toast('Student updated successfully', 'success');
      } else {
        await api.post('/students', body);
        toast('Student added successfully', 'success');
      }
      setShowModal(false);
      load();
    } catch (err) {
      setFormError(err.response?.data?.message || 'Failed to save student');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (student) => {
    const ok = await confirm(`Delete "${student.name}"? This cannot be undone.`, {
      title: 'Delete Student', confirmText: 'Delete', type: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/students/${student._id}`);
      toast('Student deleted', 'success');
      load();
    } catch {
      toast('Failed to delete student', 'error');
    }
  };

  const handleApplyFees = async (student) => {
    try {
      const res = await api.post(`/students/${student._id}/apply-fees`);
      toast(`${res.data.message} from "${res.data.feeStructure}"`, 'success');
    } catch (err) {
      toast(err.response?.data?.message || 'No fee structure found for this student', 'error');
    }
  };

  const handleImport = async (e) => {
    e.preventDefault();
    if (!importFile) return;
    setImporting(true);
    setImportResult(null);
    try {
      const fd = new FormData();
      fd.append('file', importFile);
      fd.append('session', importSession);
      // backend enforces college for scoped roles, but send it anyway
      if (!isScoped && selCollege) fd.append('college', selCollege);
      const res = await api.post('/students/import', fd, { headers: { 'Content-Type': 'multipart/form-data' } });
      setImportResult({ success: true, count: res.data.inserted });
      toast(`Imported ${res.data.inserted} students`, 'success');
      load();
    } catch (err) {
      setImportResult({ success: false, msg: err.response?.data?.message || 'Import failed' });
      toast('Import failed', 'error');
    } finally {
      setImporting(false);
    }
  };

  const handleExport = () => {
    const base  = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    window.open(`${base}/students/export?session=${selSession}&token=${token}`, '_blank');
  };

  const clearFilters = () => {
    setSearch('');
    setSelSession('');
    setSelClass('');
    if (!isScoped) setSelCollege('');
    setPage(1);
  };

  const collegeOpts = colleges.map(c => ({ value: c._id, label: c.name }));
  const sessionOpts = sessions.map(s => ({ value: s._id, label: s.name }));
  const classOpts   = classes.map(c  => ({ value: c._id, label: c.name }));

  // College display name for scoped roles
  const myCollegeName = colleges.find(c => c._id === myCollege)?.name || 'Your College';

  return (
    <div className="dashboard">
      <h1>Students</h1>

      {/* ── Scoped college banner ── */}
      {isScoped && (
        <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: '0.85rem', color: '#1d4ed8' }}>
          🏫 Showing students for: <strong>{myCollegeName}</strong>
        </div>
      )}

      {/* ── Filters ── */}
      <div className="card" style={{ marginBottom: 14 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 10 }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>Search</label>
            <input placeholder="Name..." value={search} onChange={e => { setSearch(e.target.value); setPage(1); }} />
          </div>
          {/* College filter — only for admin/superadmin */}
          {!isScoped && (
            <div className="form-group" style={{ margin: 0 }}>
              <label style={{ fontSize: '0.78rem', color: '#64748b' }}>College</label>
              <SearchSelect options={collegeOpts} value={selCollege}
                onChange={v => { setSelCollege(v); setPage(1); }} placeholder="All Colleges" />
            </div>
          )}
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>Session</label>
            <SearchSelect options={sessionOpts} value={selSession}
              onChange={v => { setSelSession(v); setPage(1); }} placeholder="All Sessions" />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>Class</label>
            <SearchSelect options={classOpts} value={selClass}
              onChange={v => { setSelClass(v); setPage(1); }} placeholder="All Classes" />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
          <button className="btn btn-gray btn-sm" onClick={clearFilters}>✕ Clear</button>
          {!readOnly && (
            <>
              <button className="btn btn-blue btn-sm"  onClick={openAdd}>+ Add Student</button>
              <button className="btn btn-green btn-sm" onClick={() => setShowModal('import')}>⬆ Import</button>
              <button className="btn btn-gray btn-sm"  onClick={handleExport}>⬇ Export</button>
            </>
          )}
        </div>
      </div>

      {/* ── Table ── */}
      <div className="card">
        <div style={{ marginBottom: 8, fontSize: '0.82rem', color: '#64748b' }}>
          Total: <strong>{meta.total || 0}</strong> students
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th><th>Name</th><th>Adm. No</th><th>Class</th>
                <th>Section</th><th>Medium</th><th>Phone</th><th>Backlog</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s, i) => (
                <tr key={s._id}>
                  <td style={{ color: '#94a3b8' }}>{(page - 1) * 10 + i + 1}</td>
                  <td>
                    <button className="btn-link" onClick={() => navigate(`/students/${s._id}`)}>
                      <strong>{s.name}</strong>
                    </button>
                  </td>
                  <td>{s.admissionNo || '-'}</td>
                  <td>{s.class?.name || '-'}</td>
                  <td>{s.section || '-'}</td>
                  <td><span className="badge badge-blue">{s.medium}</span></td>
                  <td>{s.phone || '-'}</td>
                  <td>
                    {s.hasBacklog
                      ? <span className="badge badge-red" title={s.backlogSubjects?.join(', ')}>⚠ Backlog</span>
                      : <span className="badge badge-green">Clear</span>}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-sm btn-blue" onClick={() => navigate(`/students/${s._id}`)}>View</button>
                      {!readOnly && (
                        <>
                          <button className="btn btn-sm btn-gray" onClick={() => openEdit(s)}>Edit</button>
                          <button className="btn btn-sm btn-green" title="Apply fee structure to this student" onClick={() => handleApplyFees(s)}>Fees</button>
                          <button className="btn btn-sm btn-red"  onClick={() => handleDelete(s)}>Del</button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>No students found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
          <span>Page {page} of {meta.pages || 1}</span>
          <button disabled={page >= (meta.pages || 1)} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      </div>

      {/* ── ADD / EDIT MODAL ── */}
      {(showModal === 'add' || showModal === 'edit') && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{showModal === 'edit' ? 'Edit Student' : 'Add Student'}</h3>
            {formError && <div className="error-msg">⚠ {formError}</div>}
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[['name','Name',true],['admissionNo','Adm. No',false],['phone','Phone',false],
                  ['parentName','Parent Name',false],['parentPhone','Parent Phone',false],
                  ['section','Section',false],['address','Address',false]
                ].map(([k, l, req]) => (
                  <div className="form-group" key={k}
                    style={{ margin: 0, gridColumn: k === 'address' ? '1/-1' : undefined }}>
                    <label>{l}</label>
                    <input value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} required={req} />
                  </div>
                ))}
                <div className="form-group" style={{ margin: 0 }}>
                  <label>Gender</label>
                  <select value={form.gender} onChange={e => setForm({ ...form, gender: e.target.value })}>
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>Date of Birth</label>
                  <input type="date" value={form.dob} onChange={e => setForm({ ...form, dob: e.target.value })} />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>Medium</label>
                  <select value={form.medium} onChange={e => setForm({ ...form, medium: e.target.value })}>
                    <option value="english">English</option>
                    <option value="hindi">Hindi</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: isScoped ? '1fr 1fr' : '1fr 1fr 1fr', gap: 10, marginTop: 10 }}>
                {/* College selector — hidden for scoped roles */}
                {!isScoped && (
                  <div className="form-group" style={{ margin: 0 }}>
                    <label>College</label>
                    <SearchSelect options={collegeOpts} value={selCollege}
                      onChange={setSelCollege} placeholder="Select College" />
                  </div>
                )}
                <div className="form-group" style={{ margin: 0 }}>
                  <label>Session</label>
                  <SearchSelect options={sessionOpts} value={selSession}
                    onChange={setSelSession} placeholder="Select Session" />
                </div>
                <div className="form-group" style={{ margin: 0 }}>
                  <label>Class</label>
                  <SearchSelect options={classOpts} value={selClass}
                    onChange={setSelClass} placeholder="Select Class" />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue" disabled={saving}>
                  {saving ? 'Saving...' : 'Save'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── IMPORT MODAL ── */}
      {showModal === 'import' && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Import Students from Excel</h3>
            <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '10px 12px', marginBottom: 14, fontSize: '0.8rem', color: '#0369a1' }}>
              Columns: name, admissionNo, phone, parentName, parentPhone, section, medium, gender, dob, address
            </div>
            {isScoped && (
              <div style={{ background: '#eff6ff', border: '1px solid #bfdbfe', borderRadius: 8, padding: '8px 12px', marginBottom: 12, fontSize: '0.82rem', color: '#1d4ed8' }}>
                🏫 Students will be imported into: <strong>{myCollegeName}</strong>
              </div>
            )}
            {importResult && (
              <div style={{ padding: '10px 12px', borderRadius: 8, marginBottom: 12,
                background: importResult.success ? '#f0fdf4' : '#fef2f2',
                color: importResult.success ? '#16a34a' : '#dc2626',
                border: `1px solid ${importResult.success ? '#bbf7d0' : '#fecaca'}` }}>
                {importResult.success ? `✅ Imported ${importResult.count} students!` : `❌ ${importResult.msg}`}
              </div>
            )}
            <form onSubmit={handleImport}>
              {/* College selector only for admin */}
              {!isScoped && (
                <div className="form-group">
                  <label>College</label>
                  <SearchSelect options={collegeOpts} value={selCollege}
                    onChange={setSelCollege} placeholder="Select College" />
                </div>
              )}
              <div className="form-group">
                <label>Session</label>
                <SearchSelect options={sessionOpts} value={importSession}
                  onChange={setImportSession} placeholder="Select Session" />
              </div>
              <div className="form-group">
                <label>Excel File (.xlsx)</label>
                <input type="file" accept=".xlsx,.xls" onChange={e => setImportFile(e.target.files[0])} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-green" disabled={importing}>
                  {importing ? 'Importing...' : 'Import'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Students;

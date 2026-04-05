import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useToast } from '../../context/ToastContext';
import '../../styles/dashboard.css';

const Backlogs = () => {
  const { toast }  = useToast();
  const navigate   = useNavigate();
  const [students, setStudents] = useState([]);
  const [meta, setMeta]         = useState({});
  const [page, setPage]         = useState(1);
  const [search, setSearch]     = useState('');
  const [filterOnly, setFilterOnly] = useState(true);
  const [modal, setModal]       = useState(null); // { student, subjects }
  const [newSubject, setNewSubject] = useState('');
  const [saving, setSaving]     = useState(false);

  const load = () => {
    const params = { page, limit: 10 };
    if (search)     params.search     = search;
    if (filterOnly) params.hasBacklog = true;
    api.get('/students', { params })
      .then(r => { setStudents(r.data.data || []); setMeta(r.data.meta || {}); })
      .catch(() => {});
  };

  useEffect(() => { load(); }, [page, search, filterOnly]);

  const openModal = (s) => setModal({ student: s, subjects: [...(s.backlogSubjects || [])] });

  const addSubject = () => {
    const t = newSubject.trim();
    if (!t || modal.subjects.includes(t)) return;
    setModal({ ...modal, subjects: [...modal.subjects, t] });
    setNewSubject('');
  };

  const removeSubject = (sub) =>
    setModal({ ...modal, subjects: modal.subjects.filter(s => s !== sub) });

  const handleSave = async () => {
    setSaving(true);
    try {
      await api.put(`/students/${modal.student._id}`, {
        hasBacklog:      modal.subjects.length > 0,
        backlogSubjects: modal.subjects,
      });
      toast('Backlog updated', 'success');
      setModal(null);
      load();
    } catch {
      toast('Failed to update backlog', 'error');
    } finally {
      setSaving(false);
    }
  };

  const clearAll = async (s) => {
    if (!window.confirm(`Clear all backlogs for ${s.name}?`)) return;
    try {
      await api.put(`/students/${s._id}`, { hasBacklog: false, backlogSubjects: [] });
      toast('Backlogs cleared', 'success');
      load();
    } catch {
      toast('Failed to clear backlog', 'error');
    }
  };

  return (
    <div className="dashboard">
      <h1>Backlog Management</h1>

      <div className="toolbar">
        <input placeholder="Search student..." value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }} />
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem', cursor: 'pointer' }}>
          <input type="checkbox" checked={filterOnly} onChange={e => { setFilterOnly(e.target.checked); setPage(1); }} />
          Show backlog students only
        </label>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Student</th><th>Adm. No</th><th>Class</th><th>Backlog Subjects</th><th>Actions</th></tr>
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
                  <td>
                    {s.hasBacklog && s.backlogSubjects?.length > 0
                      ? <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                          {s.backlogSubjects.map(sub => (
                            <span key={sub} className="badge badge-red">{sub}</span>
                          ))}
                        </div>
                      : <span className="badge badge-green">Clear</span>}
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-sm btn-blue" onClick={() => openModal(s)}>Manage</button>
                      {s.hasBacklog && (
                        <button className="btn btn-sm btn-green" onClick={() => clearAll(s)}>Clear All</button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {students.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>
                  {filterOnly ? 'No students with backlogs' : 'No students found'}
                </td></tr>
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

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Manage Backlogs — {modal.student.name}</h3>

            <div style={{ marginBottom: 14 }}>
              <div style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: 8 }}>Current backlog subjects:</div>
              {modal.subjects.length === 0
                ? <div style={{ color: '#94a3b8', fontSize: '0.85rem' }}>No backlog subjects</div>
                : <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {modal.subjects.map(sub => (
                      <span key={sub} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
                        className="badge badge-red">
                        {sub}
                        <button onClick={() => removeSubject(sub)}
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#dc2626', padding: 0, lineHeight: 1 }}>✕</button>
                      </span>
                    ))}
                  </div>}
            </div>

            <div className="form-group">
              <label>Add Subject</label>
              <div style={{ display: 'flex', gap: 8 }}>
                <input placeholder="e.g. Mathematics, Physics..."
                  value={newSubject}
                  onChange={e => setNewSubject(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addSubject())} />
                <button type="button" className="btn btn-blue" onClick={addSubject}>Add</button>
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-gray" onClick={() => setModal(null)}>Cancel</button>
              <button className="btn btn-blue" onClick={handleSave} disabled={saving}>
                {saving ? 'Saving...' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Backlogs;

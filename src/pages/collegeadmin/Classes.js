import { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import '../../styles/dashboard.css';

const CollegeAdminClasses = () => {
  const { user } = useAuth();
  const myCollege = user?.college;

  const [classes, setClasses]           = useState([]);
  const [sessions, setSessions]         = useState([]);
  const [showModal, setShowModal]       = useState(false);
  const [sectionModal, setSectionModal] = useState(null);
  const [sectionName, setSectionName]   = useState('');
  const [error, setError]               = useState('');
  const [filterSession, setFilterSession] = useState('');
  const [form, setForm] = useState({ name: '', session: '', order: '' });

  const load = () => {
    const params = { college: myCollege };
    if (filterSession) params.session = filterSession;
    api.get('/classes', { params }).then(r => setClasses(r.data.data || []));
  };

  useEffect(() => { load(); }, [filterSession]);
  useEffect(() => { api.get('/sessions').then(r => setSessions(r.data.data || [])); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/classes', { ...form, college: myCollege });
      setShowModal(false);
      setForm({ name: '', session: '', order: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create class');
    }
  };

  const handleAddSection = async (e) => {
    e.preventDefault();
    await api.post(`/classes/${sectionModal}/sections`, { name: sectionName });
    setSectionModal(null);
    setSectionName('');
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this class?')) return;
    await api.delete(`/classes/${id}`);
    load();
  };

  return (
    <div className="dashboard">
      <h1>Classes & Sections</h1>

      <div className="toolbar">
        <select value={filterSession} onChange={e => setFilterSession(e.target.value)}>
          <option value="">All Sessions</option>
          {sessions.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
        </select>
        <button className="btn btn-blue" onClick={() => { setError(''); setShowModal(true); }}>+ Add Class</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Class Name</th><th>Session</th><th>Order</th><th>Sections</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {classes.map(c => (
                <tr key={c._id}>
                  <td><strong>{c.name}</strong></td>
                  <td>{c.session?.name || '-'}</td>
                  <td><span className="badge badge-blue">{c.order}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {c.sections.length === 0 && <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>No sections</span>}
                      {c.sections.map(s => <span key={s._id} className="badge badge-green">{s.name}</span>)}
                      <button className="btn btn-sm btn-blue" onClick={() => setSectionModal(c._id)}>+ Section</button>
                    </div>
                  </td>
                  <td><button className="btn btn-sm btn-red" onClick={() => handleDelete(c._id)}>Delete</button></td>
                </tr>
              ))}
              {classes.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8' }}>No classes found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Add Class</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Class Name</label>
                <input placeholder="e.g. Class 1, Year 1"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Session</label>
                <select value={form.session} onChange={e => setForm({ ...form, session: e.target.value })} required>
                  <option value="">Select Session</option>
                  {sessions.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Order</label>
                <input type="number" min="1" placeholder="e.g. 1, 2 ... 12"
                  value={form.order} onChange={e => setForm({ ...form, order: e.target.value })} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {sectionModal && (
        <div className="modal-overlay" onClick={() => setSectionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Add Section</h3>
            <form onSubmit={handleAddSection}>
              <div className="form-group">
                <label>Section Name</label>
                <input placeholder="e.g. A, B, C"
                  value={sectionName} onChange={e => setSectionName(e.target.value)} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setSectionModal(null)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Add</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollegeAdminClasses;

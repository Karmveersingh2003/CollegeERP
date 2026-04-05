import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const Classes = () => {
  const [classes, setClasses]           = useState([]);
  const [sessions, setSessions]         = useState([]);
  const [colleges, setColleges]         = useState([]);
  const [showModal, setShowModal]       = useState(false);
  const [sectionModal, setSectionModal] = useState(null);
  const [sectionName, setSectionName]   = useState('');
  const [error, setError]               = useState('');
  const [filterCollege, setFilterCollege] = useState('');
  const [filterSession, setFilterSession] = useState('');
  const [form, setForm] = useState({ name: '', college: '', session: '', order: '' });

  const load = () => {
    const params = {};
    if (filterCollege) params.college = filterCollege;
    if (filterSession) params.session = filterSession;
    api.get('/classes', { params }).then(r => setClasses(r.data.data));
  };

  useEffect(() => { load(); }, [filterCollege, filterSession]);

  useEffect(() => {
    api.get('/colleges').then(r => setColleges(r.data.data));
    api.get('/sessions').then(r => setSessions(r.data.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/classes', form);
      setShowModal(false);
      setForm({ name: '', college: '', session: '', order: '' });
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
        <select value={filterCollege} onChange={e => setFilterCollege(e.target.value)}>
          <option value="">All Colleges</option>
          {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
        </select>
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
                  <td>
                    <span className="badge badge-blue">{c.order}</span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', alignItems: 'center' }}>
                      {c.sections.length === 0 && <span style={{ color: '#94a3b8', fontSize: '0.82rem' }}>No sections</span>}
                      {c.sections.map(s => (
                        <span key={s._id} className="badge badge-green">{s.name}</span>
                      ))}
                      <button className="btn btn-sm btn-blue" onClick={() => setSectionModal(c._id)}>+ Section</button>
                    </div>
                  </td>
                  <td>
                    <button className="btn btn-sm btn-red" onClick={() => handleDelete(c._id)}>Delete</button>
                  </td>
                </tr>
              ))}
              {classes.length === 0 && (
                <tr><td colSpan={5} style={{ textAlign: 'center', color: '#94a3b8' }}>No classes found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Class Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Add Class</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Class Name</label>
                <input placeholder="e.g. Class 1, Class 10, Year 1"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>College</label>
                <select value={form.college} onChange={e => setForm({ ...form, college: e.target.value })} required>
                  <option value="">Select College</option>
                  {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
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
                <input type="number" min="1"
                  placeholder="Enter class number e.g. 1, 2, 3 ... 12"
                  value={form.order} onChange={e => setForm({ ...form, order: e.target.value })} required />
                <small style={{ color: '#64748b', fontSize: '0.78rem', marginTop: 4, display: 'block' }}>
                  Used for auto-promotion. Enter the class number: Class 1 → 1, Class 2 → 2 ... Class 12 → 12
                </small>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Section Modal */}
      {sectionModal && (
        <div className="modal-overlay" onClick={() => setSectionModal(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Add Section to Class</h3>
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

export default Classes;

import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const Sessions = () => {
  const [sessions, setSessions]   = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [promoting, setPromoting] = useState(null);
  const [form, setForm] = useState({ name: '', startDate: '', endDate: '', college: '' });
  const [colleges, setColleges]   = useState([]);
  const [msg, setMsg]             = useState('');
  const [error, setError]          = useState('');

  const load = () => api.get('/sessions').then(r => setSessions(r.data.data));

  useEffect(() => {
    load();
    api.get('/colleges').then(r => setColleges(r.data.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/sessions', form);
      setShowModal(false);
      setForm({ name: '', startDate: '', endDate: '', college: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to create session');
    }
  };

  const handleActivate = async (session) => {
    if (!window.confirm(
      `Activate "${session.name}"?\n\nThis will:\n• Deactivate the current session\n• Auto-promote all students to next class\n• Students with backlogs will be promoted but keep backlog tags`
    )) return;
    setPromoting(session._id);
    try {
      const res = await api.put(`/sessions/${session._id}/activate`);
      setMsg(res.data.message);
      load();
    } catch (err) {
      setMsg(err.response?.data?.message || 'Error activating session');
    } finally {
      setPromoting(null);
    }
  };

  return (
    <div className="dashboard">
      <h1>Sessions</h1>
      {msg && (
        <div className="alert-success" onClick={() => setMsg('')}>
          ✅ {msg} <span style={{ float: 'right', cursor: 'pointer' }}>✕</span>
        </div>
      )}
      <div className="toolbar">
        <button className="btn btn-blue" onClick={() => setShowModal(true)}>+ New Session</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>College</th><th>Start</th><th>End</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {sessions.map(s => (
                <tr key={s._id}>
                  <td><strong>{s.name}</strong></td>
                  <td>{s.college?.name || '-'}</td>
                  <td>{s.startDate ? new Date(s.startDate).toLocaleDateString() : '-'}</td>
                  <td>{s.endDate   ? new Date(s.endDate).toLocaleDateString()   : '-'}</td>
                  <td>
                    <span className={`badge ${s.isActive ? 'badge-green' : 'badge-yellow'}`}>
                      {s.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    {!s.isActive && (
                      <button
                        className="btn btn-sm btn-blue"
                        disabled={promoting === s._id}
                        onClick={() => handleActivate(s)}
                      >
                        {promoting === s._id ? 'Promoting...' : 'Activate & Promote'}
                      </button>
                    )}
                    {s.isActive && <span style={{ color: '#16a34a', fontSize: '0.85rem' }}>✓ Current</span>}
                  </td>
                </tr>
              ))}
              {sessions.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8' }}>No sessions yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Create Session</h3>
            <form onSubmit={handleSubmit}>
              {error && <div className="error-msg">⚠ {error}</div>}
              <div className="form-group">
                <label>Session Name</label>
                <input placeholder="e.g. 2025-2026" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>College</label>
                <select value={form.college} onChange={e => setForm({ ...form, college: e.target.value })} required>
                  <option value="">Select College</option>
                  {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>Start Date</label>
                <input type="date" value={form.startDate}
                  onChange={e => setForm({ ...form, startDate: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>End Date</label>
                <input type="date" value={form.endDate}
                  onChange={e => setForm({ ...form, endDate: e.target.value })} required />
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Create</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Sessions;

import { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useAuth } from '../../context/AuthContext';
import '../../styles/dashboard.css';

const CollegeAdminDepartments = () => {
  const { user } = useAuth();
  const myCollege = user?.college;

  const [depts, setDepts]         = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ name: '', type: 'teaching' });

  const load = () => api.get('/departments', { params: { college: myCollege } })
    .then(r => setDepts(r.data.data || []));

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/departments', { ...form, college: myCollege });
    setShowModal(false);
    setForm({ name: '', type: 'teaching' });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete department?')) return;
    await api.delete(`/departments/${id}`);
    load();
  };

  return (
    <div className="dashboard">
      <h1>Departments</h1>
      <div className="toolbar">
        <button className="btn btn-blue" onClick={() => setShowModal(true)}>+ Add Department</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead><tr><th>Name</th><th>Type</th><th>Actions</th></tr></thead>
            <tbody>
              {depts.map(d => (
                <tr key={d._id}>
                  <td>{d.name}</td>
                  <td>
                    <span className={`badge ${d.type === 'teaching' ? 'badge-blue' : 'badge-yellow'}`}>{d.type}</span>
                  </td>
                  <td><button className="btn btn-sm btn-red" onClick={() => handleDelete(d._id)}>Delete</button></td>
                </tr>
              ))}
              {depts.length === 0 && <tr><td colSpan={3} style={{ textAlign: 'center', color: '#94a3b8' }}>No departments</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Add Department</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Department Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Type</label>
                <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}>
                  <option value="teaching">Teaching</option>
                  <option value="non-teaching">Non-Teaching</option>
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollegeAdminDepartments;

import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [depts, setDepts]         = useState([]);
  const [colleges, setColleges]   = useState([]);
  const [meta, setMeta]           = useState({});
  const [page, setPage]           = useState(1);
  const [search, setSearch]       = useState('');
  const [showModal, setShowModal] = useState(false);
  const [error, setError]         = useState('');
  const [form, setForm] = useState({
    name: '', employeeId: '', email: '', phone: '',
    designation: '', department: '', college: '', salary: '', joiningDate: '',
  });

  const load = () => {
    api.get('/employees', { params: { page, limit: 10, search } })
      .then(r => { setEmployees(r.data.data); setMeta(r.data.meta); });
  };

  useEffect(() => { load(); }, [page, search]);

  useEffect(() => {
    api.get('/departments').then(r => setDepts(r.data.data));
    api.get('/colleges').then(r => setColleges(r.data.data));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/employees', form);
      setShowModal(false);
      setForm({ name: '', employeeId: '', email: '', phone: '', designation: '', department: '', college: '', salary: '', joiningDate: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add employee');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete employee?')) return;
    await api.delete(`/employees/${id}`);
    load();
  };

  return (
    <div className="dashboard">
      <h1>Employees</h1>
      <div className="toolbar">
        <input placeholder="Search name..." value={search}
          onChange={e => { setSearch(e.target.value); setPage(1); }} />
        <button className="btn btn-blue" onClick={() => { setError(''); setShowModal(true); }}>+ Add Employee</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>ID</th><th>Designation</th><th>Department</th><th>Phone</th><th>Salary</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {employees.map(e => (
                <tr key={e._id}>
                  <td>{e.name}</td>
                  <td>{e.employeeId || '-'}</td>
                  <td>{e.designation || '-'}</td>
                  <td>
                    {e.department && (
                      <span className={`badge ${e.department.type === 'teaching' ? 'badge-blue' : 'badge-yellow'}`}>
                        {e.department.name}
                      </span>
                    )}
                  </td>
                  <td>{e.phone || '-'}</td>
                  <td>{e.salary ? `₹${Number(e.salary).toLocaleString()}` : '-'}</td>
                  <td><button className="btn btn-sm btn-red" onClick={() => handleDelete(e._id)}>Delete</button></td>
                </tr>
              ))}
              {employees.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8' }}>No employees</td></tr>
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

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Add Employee</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleSubmit}>
              {[
                ['name',        'Name',        true],
                ['employeeId',  'Employee ID', false],
                ['email',       'Email',       false],
                ['phone',       'Phone',       false],
                ['designation', 'Designation', false],
                ['salary',      'Salary',      false],
              ].map(([k, l, req]) => (
                <div className="form-group" key={k}>
                  <label>{l}</label>
                  <input type={k === 'salary' ? 'number' : 'text'}
                    value={form[k]}
                    onChange={e => setForm({ ...form, [k]: e.target.value })}
                    required={req} />
                </div>
              ))}

              <div className="form-group">
                <label>Joining Date</label>
                <input type="date" value={form.joiningDate}
                  onChange={e => setForm({ ...form, joiningDate: e.target.value })} />
              </div>

              <div className="form-group">
                <label>College</label>
                <select value={form.college} onChange={e => setForm({ ...form, college: e.target.value })}>
                  <option value="">Select College (optional)</option>
                  {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label>Department</label>
                <select value={form.department} onChange={e => setForm({ ...form, department: e.target.value })} required>
                  <option value="">Select Department</option>
                  {depts.map(d => <option key={d._id} value={d._id}>{d.name} ({d.type})</option>)}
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

export default Employees;

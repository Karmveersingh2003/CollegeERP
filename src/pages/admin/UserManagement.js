import { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useToast }   from '../../context/ToastContext';
import { useConfirm } from '../../components/common/ConfirmDialog';
import '../../styles/dashboard.css';

const ROLES = ['admin', 'clerk', 'collegeadmin'];
const EMPTY = { name: '', email: '', password: '', role: 'clerk', college: '' };

const UserManagement = () => {
  const { toast }   = useToast();
  const { confirm } = useConfirm();
  const [users, setUsers]       = useState([]);
  const [colleges, setColleges] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm]   = useState(EMPTY);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [filterRole, setFilterRole] = useState('');

  const load = () => {
    api.get('/auth/users').then(r => setUsers(r.data.data || [])).catch(() => {});
  };

  useEffect(() => {
    load();
    api.get('/colleges').then(r => setColleges(r.data.data || [])).catch(() => {});
  }, []);

  const openAdd = () => {
    setEditTarget(null);
    setForm(EMPTY);
    setError('');
    setShowModal(true);
  };

  const openEdit = (u) => {
    setEditTarget(u);
    setForm({ name: u.name, email: u.email, password: '', role: u.role, college: u.college?._id || u.college || '' });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const body = { ...form };
      if (!body.college) delete body.college;
      if (editTarget) {
        if (!body.password) delete body.password;
        await api.put(`/auth/users/${editTarget._id}`, body);
        toast('User updated', 'success');
      } else {
        await api.post('/auth/users', body);
        toast('User created', 'success');
      }
      setShowModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleToggle = async (u) => {
    const action = u.isActive ? 'deactivate' : 'activate';
    const ok = await confirm(`${action.charAt(0).toUpperCase() + action.slice(1)} "${u.name}"?`, {
      title: `${action.charAt(0).toUpperCase() + action.slice(1)} User`,
      confirmText: action.charAt(0).toUpperCase() + action.slice(1),
      type: u.isActive ? 'danger' : 'info',
    });
    if (!ok) return;
    try {
      await api.put(`/auth/users/${u._id}`, { isActive: !u.isActive });
      toast(`User ${action}d`, 'success');
      load();
    } catch {
      toast('Failed to update user', 'error');
    }
  };

  const roleBadge = (role) => {
    const map = { superadmin: 'badge-red', admin: 'badge-blue', clerk: 'badge-yellow', collegeadmin: 'badge-green' };
    return <span className={`badge ${map[role] || 'badge-gray'}`}>{role}</span>;
  };

  const filtered = users.filter(u => {
    const matchSearch = !search || u.name.toLowerCase().includes(search.toLowerCase()) || u.email.toLowerCase().includes(search.toLowerCase());
    const matchRole   = !filterRole || u.role === filterRole;
    return matchSearch && matchRole;
  });

  return (
    <div className="dashboard">
      <h1>User Management</h1>

      <div className="toolbar">
        <input placeholder="Search name or email..." value={search}
          onChange={e => setSearch(e.target.value)} />
        <select value={filterRole} onChange={e => setFilterRole(e.target.value)}>
          <option value="">All Roles</option>
          {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
        <button className="btn btn-blue" onClick={openAdd}>+ Add User</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Name</th><th>Email</th><th>Role</th><th>College</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {filtered.map((u, i) => (
                <tr key={u._id}>
                  <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                  <td><strong>{u.name}</strong></td>
                  <td style={{ fontSize: '0.82rem', color: '#64748b' }}>{u.email}</td>
                  <td>{roleBadge(u.role)}</td>
                  <td>{u.college?.name || '-'}</td>
                  <td>
                    <span className={`badge ${u.isActive ? 'badge-green' : 'badge-red'}`}>
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-sm btn-gray" onClick={() => openEdit(u)}>Edit</button>
                      <button className={`btn btn-sm ${u.isActive ? 'btn-red' : 'btn-green'}`}
                        onClick={() => handleToggle(u)}>
                        {u.isActive ? 'Disable' : 'Enable'}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>No users found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{editTarget ? 'Edit User' : 'Add User'}</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Full Name</label>
                <input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>Email</label>
                <input type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>{editTarget ? 'New Password (leave blank to keep)' : 'Password'}</label>
                <input type="password" value={form.password}
                  onChange={e => setForm({ ...form, password: e.target.value })}
                  required={!editTarget} minLength={6} />
              </div>
              <div className="form-group">
                <label>Role</label>
                <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })}>
                  {ROLES.map(r => <option key={r} value={r}>{r}</option>)}
                </select>
              </div>
              {(form.role === 'collegeadmin' || form.role === 'clerk') && (
                <div className="form-group">
                  <label>College</label>
                  <select value={form.college} onChange={e => setForm({ ...form, college: e.target.value })}
                    required={form.role === 'collegeadmin'}>
                    <option value="">Select College</option>
                    {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
              )}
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
    </div>
  );
};

export default UserManagement;

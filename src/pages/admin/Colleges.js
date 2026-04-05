import { useEffect, useState } from 'react';
import api from '../../utils/api';
import { useToast }   from '../../context/ToastContext';
import { useConfirm } from '../../components/common/ConfirmDialog';
import '../../styles/dashboard.css';

const EMPTY = { name: '', code: '', address: '', phone: '', email: '', principal: '', isActive: true };

const Colleges = () => {
  const { toast }   = useToast();
  const { confirm } = useConfirm();
  const [colleges, setColleges]   = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [editTarget, setEditTarget] = useState(null);
  const [form, setForm]   = useState(EMPTY);
  const [adminForm, setAdminForm] = useState({ adminName: '', adminEmail: '', adminPassword: '' });
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/colleges').then(r => setColleges(r.data.data || [])).catch(() => {});
  useEffect(() => { load(); }, []);

  const openAdd = () => {
    setEditTarget(null);
    setForm(EMPTY);
    setAdminForm({ adminName: '', adminEmail: '', adminPassword: '' });
    setError('');
    setShowModal(true);
  };

  const openEdit = (c) => {
    setEditTarget(c);
    setForm({ name: c.name, code: c.code, address: c.address || '', phone: c.phone || '', email: c.email || '', principal: c.principal || '', isActive: c.isActive });
    setAdminForm({ adminName: '', adminEmail: '', adminPassword: '' });
    setError('');
    setShowModal(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (editTarget) {
        await api.put(`/colleges/${editTarget._id}`, form);
        toast('College updated', 'success');
      } else {
        await api.post('/colleges', { ...form, ...adminForm });
        toast('College created', 'success');
      }
      setShowModal(false);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to save');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (c) => {
    const ok = await confirm(`Delete "${c.name}"? All associated data may be affected.`, {
      title: 'Delete College', confirmText: 'Delete', type: 'danger',
    });
    if (!ok) return;
    try {
      await api.delete(`/colleges/${c._id}`);
      toast('College deleted', 'success');
      load();
    } catch { toast('Failed to delete', 'error'); }
  };

  return (
    <div className="dashboard">
      <h1>Colleges</h1>
      <div className="toolbar">
        <button className="btn btn-blue" onClick={openAdd}>+ Add College</button>
      </div>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>#</th><th>Name</th><th>Code</th><th>Principal</th><th>Phone</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {colleges.map((c, i) => (
                <tr key={c._id}>
                  <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                  <td><strong>{c.name}</strong></td>
                  <td><span className="badge badge-blue">{c.code}</span></td>
                  <td>{c.principal || '-'}</td>
                  <td>{c.phone || '-'}</td>
                  <td><span className={`badge ${c.isActive ? 'badge-green' : 'badge-red'}`}>{c.isActive ? 'Active' : 'Inactive'}</span></td>
                  <td>
                    <div style={{ display: 'flex', gap: 4 }}>
                      <button className="btn btn-sm btn-gray" onClick={() => openEdit(c)}>Edit</button>
                      <button className="btn btn-sm btn-red"  onClick={() => handleDelete(c)}>Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
              {colleges.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8' }}>No colleges</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>{editTarget ? 'Edit College' : 'Add College'}</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleSubmit}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                {[['name','College Name',true],['code','Code',true],['address','Address',false],
                  ['phone','Phone',false],['email','Email',false],['principal','Principal',false]
                ].map(([k, l, req]) => (
                  <div className="form-group" key={k} style={{ margin: 0, gridColumn: k === 'address' ? '1/-1' : undefined }}>
                    <label>{l}</label>
                    <input value={form[k]} onChange={e => setForm({ ...form, [k]: e.target.value })} required={req} />
                  </div>
                ))}
              </div>
              {editTarget && (
                <div className="form-group" style={{ marginTop: 10 }}>
                  <label>Status</label>
                  <select value={form.isActive} onChange={e => setForm({ ...form, isActive: e.target.value === 'true' })}>
                    <option value="true">Active</option>
                    <option value="false">Inactive</option>
                  </select>
                </div>
              )}
              {!editTarget && (
                <>
                  <hr style={{ margin: '14px 0', borderColor: '#e2e8f0' }} />
                  <p style={{ fontSize: '0.82rem', color: '#64748b', marginBottom: 10 }}>College Admin Login (optional)</p>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                    {[['adminName','Admin Name'],['adminEmail','Admin Email'],['adminPassword','Admin Password']].map(([k, l]) => (
                      <div className="form-group" key={k} style={{ margin: 0 }}>
                        <label>{l}</label>
                        <input type={k === 'adminPassword' ? 'password' : 'text'}
                          value={adminForm[k]} onChange={e => setAdminForm({ ...adminForm, [k]: e.target.value })} />
                      </div>
                    ))}
                  </div>
                </>
              )}
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue" disabled={saving}>{saving ? 'Saving...' : 'Save'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Colleges;

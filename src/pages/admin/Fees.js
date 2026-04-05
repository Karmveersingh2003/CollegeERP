import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const FEE_TYPES = ['admission', 'tuition', 'transport', 'library', 'sports', 'other'];

const emptyItem = () => ({ type: 'tuition', amount: '', dueDate: '' });

const Fees = () => {
  const [fees, setFees]           = useState([]);
  const [sessions, setSessions]   = useState([]);
  const [classes, setClasses]     = useState([]);
  const [colleges, setColleges]   = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [expanded, setExpanded]   = useState(null);
  const [form, setForm] = useState({
    name: '', college: '', session: '', class: '',
    plan: 'yearly', lateFeePerDay: 0, items: [emptyItem()],
  });

  const load = () => api.get('/fees').then(r => setFees(r.data.data));

  useEffect(() => {
    load();
    api.get('/colleges').then(r => setColleges(r.data.data));
    api.get('/sessions').then(r => setSessions(r.data.data));
    api.get('/classes').then(r => setClasses(r.data.data));
  }, []);

  const updateItem = (i, field, val) => {
    const items = [...form.items];
    items[i] = { ...items[i], [field]: val };
    setForm({ ...form, items });
  };

  const addItem    = () => setForm({ ...form, items: [...form.items, emptyItem()] });
  const removeItem = (i) => setForm({ ...form, items: form.items.filter((_, idx) => idx !== i) });

  const totalAmount = form.items.reduce((sum, it) => sum + (Number(it.amount) || 0), 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await api.post('/fees', form);
    setShowModal(false);
    setForm({ name: '', college: '', session: '', class: '', plan: 'yearly', lateFeePerDay: 0, items: [emptyItem()] });
    load();
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete fee structure?')) return;
    await api.delete(`/fees/${id}`);
    load();
  };

  return (
    <div className="dashboard">
      <h1>Fee Structures</h1>
      <div className="toolbar">
        <button className="btn btn-blue" onClick={() => setShowModal(true)}>+ Create Fee Structure</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Name</th><th>Session</th><th>Class</th><th>Plan</th><th>Total Amount</th><th>Late Fee/Day</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {fees.map(f => {
                const total = f.items.reduce((s, i) => s + i.amount, 0);
                return (
                  <tr key={f._id}>
                    <td>
                      <button className="btn btn-sm btn-gray" style={{ marginRight: 8 }}
                        onClick={() => setExpanded(expanded === f._id ? null : f._id)}>
                        {expanded === f._id ? '▲' : '▼'}
                      </button>
                      <strong>{f.name}</strong>
                      {expanded === f._id && (
                        <div style={{ marginTop: 8, paddingLeft: 8 }}>
                          {f.items.map((it, i) => (
                            <div key={i} style={{ fontSize: '0.82rem', color: '#475569', marginBottom: 4 }}>
                              <span className="badge badge-blue" style={{ marginRight: 6 }}>{it.type}</span>
                              ₹{it.amount}
                              {it.dueDate && <span style={{ marginLeft: 8, color: '#94a3b8' }}>Due: {new Date(it.dueDate).toLocaleDateString()}</span>}
                            </div>
                          ))}
                        </div>
                      )}
                    </td>
                    <td>{f.session?.name || '-'}</td>
                    <td>{f.class?.name  || 'All'}</td>
                    <td><span className="badge badge-blue">{f.plan}</span></td>
                    <td><strong>₹{total.toLocaleString()}</strong></td>
                    <td>{f.lateFeePerDay ? `₹${f.lateFeePerDay}/day` : '-'}</td>
                    <td><button className="btn btn-sm btn-red" onClick={() => handleDelete(f._id)}>Delete</button></td>
                  </tr>
                );
              })}
              {fees.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', color: '#94a3b8' }}>No fee structures</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 560 }} onClick={e => e.stopPropagation()}>
            <h3>Create Fee Structure</h3>
            <form onSubmit={handleSubmit}>
              <div className="form-group">
                <label>Structure Name</label>
                <input placeholder="e.g. Class 10 Annual Fees 2025"
                  value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>College</label>
                  <select value={form.college} onChange={e => setForm({ ...form, college: e.target.value })} required>
                    <option value="">Select</option>
                    {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Session</label>
                  <select value={form.session} onChange={e => setForm({ ...form, session: e.target.value })} required>
                    <option value="">Select</option>
                    {sessions.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Class (optional)</label>
                  <select value={form.class} onChange={e => setForm({ ...form, class: e.target.value })}>
                    <option value="">All Classes</option>
                    {classes.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label>Plan</label>
                  <select value={form.plan} onChange={e => setForm({ ...form, plan: e.target.value })}>
                    <option value="monthly">Monthly</option>
                    <option value="quarterly">Quarterly</option>
                    <option value="yearly">Yearly</option>
                  </select>
                </div>
              </div>
              <div className="form-group">
                <label>Late Fee Per Day (₹)</label>
                <input type="number" value={form.lateFeePerDay}
                  onChange={e => setForm({ ...form, lateFeePerDay: e.target.value })} />
              </div>

              {/* Fee Items Builder */}
              <div style={{ margin: '16px 0 8px', fontWeight: 600, color: '#1e293b', fontSize: '0.9rem' }}>
                Fee Items
              </div>
              {form.items.map((item, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr auto', gap: 8, marginBottom: 8, alignItems: 'end' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    {i === 0 && <label>Type</label>}
                    <select value={item.type} onChange={e => updateItem(i, 'type', e.target.value)}>
                      {FEE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    {i === 0 && <label>Amount (₹)</label>}
                    <input type="number" placeholder="0" value={item.amount}
                      onChange={e => updateItem(i, 'amount', e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    {i === 0 && <label>Due Date</label>}
                    <input type="date" value={item.dueDate}
                      onChange={e => updateItem(i, 'dueDate', e.target.value)} />
                  </div>
                  <button type="button" className="btn btn-sm btn-red"
                    style={{ marginBottom: 0 }} onClick={() => removeItem(i)}
                    disabled={form.items.length === 1}>✕</button>
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-gray" onClick={addItem}>+ Add Fee Item</button>

              <div style={{ marginTop: 12, padding: '10px 14px', background: '#f0fdf4', borderRadius: 8, color: '#16a34a', fontWeight: 600 }}>
                Total: ₹{totalAmount.toLocaleString()}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Save Structure</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Fees;

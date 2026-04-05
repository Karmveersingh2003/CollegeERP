import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const SuperAdminDefaulters = () => {
  const [defaulters, setDefaulters] = useState([]);
  const [colleges, setColleges]     = useState([]);
  const [filterCollege, setFilterCollege] = useState('');
  const [filterFeeType, setFilterFeeType] = useState('');
  const [search, setSearch]         = useState('');
  const [loading, setLoading]       = useState(true);

  const load = () => {
    setLoading(true);
    const params = {};
    if (filterCollege) params.college = filterCollege;
    api.get('/payments/defaulters', { params })
      .then(r => setDefaulters(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  };

  useEffect(() => { load(); }, [filterCollege]);
  useEffect(() => {
    api.get('/colleges').then(r => setColleges(r.data.data || [])).catch(() => {});
  }, []);

  const downloadExcel = () => {
    const base  = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    const q     = filterCollege ? `&college=${filterCollege}` : '';
    window.open(`${base}/payments/export/defaulters?token=${token}${q}`, '_blank');
  };

  const downloadPDF = () => {
    const base  = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    const q     = filterCollege ? `&college=${filterCollege}` : '';
    window.open(`${base}/payments/export/defaulters/pdf?token=${token}${q}`, '_blank');
  };

  const filtered = defaulters.filter(d => {
    const matchFee    = !filterFeeType || d.feeType === filterFeeType;
    const matchSearch = !search ||
      d.student?.name?.toLowerCase().includes(search.toLowerCase()) ||
      d.student?.admissionNo?.toLowerCase().includes(search.toLowerCase());
    return matchFee && matchSearch;
  });

  // group by college for summary
  const byCollege = filtered.reduce((acc, d) => {
    const name = d.college?.name || 'Unknown';
    if (!acc[name]) acc[name] = { count: 0, pending: 0 };
    acc[name].count++;
    acc[name].pending += d.balance;
    return acc;
  }, {});

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Fee Defaulters — All Colleges</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-green" onClick={downloadExcel}>⬇ Excel</button>
          <button className="btn btn-blue"  onClick={downloadPDF}>⬇ PDF</button>
        </div>
      </div>

      {/* ── Summary cards by college ── */}
      {Object.keys(byCollege).length > 0 && (
        <div className="stats-grid" style={{ marginBottom: 20 }}>
          {Object.entries(byCollege).map(([name, data]) => (
            <div className="stat-card" key={name}>
              <h3>{name}</h3>
              <div className="value" style={{ color: '#ef4444' }}>{data.count}</div>
              <div className="sub">Pending: ₹{data.pending.toLocaleString()}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Filters ── */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>Search Student</label>
            <input placeholder="Name or Adm. No..." value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>College</label>
            <select value={filterCollege} onChange={e => setFilterCollege(e.target.value)}>
              <option value="">All Colleges</option>
              {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ margin: 0 }}>
            <label style={{ fontSize: '0.78rem', color: '#64748b' }}>Fee Type</label>
            <select value={filterFeeType} onChange={e => setFilterFeeType(e.target.value)}>
              <option value="">All Types</option>
              {['admission','tuition','transport','library','sports','other'].map(t => (
                <option key={t} value={t}>{t}</option>
              ))}
            </select>
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end' }}>
            <button className="btn btn-gray btn-sm"
              onClick={() => { setSearch(''); setFilterCollege(''); setFilterFeeType(''); }}>
              ✕ Clear
            </button>
          </div>
        </div>
      </div>

      {/* ── Defaulters Table ── */}
      <div className="card">
        <div style={{ marginBottom: 8, fontSize: '0.85rem', color: '#64748b' }}>
          Showing <strong>{filtered.length}</strong> defaulters
          {filtered.length > 0 && (
            <span style={{ marginLeft: 12, color: '#ef4444', fontWeight: 600 }}>
              Total Pending: ₹{filtered.reduce((s, d) => s + d.balance, 0).toLocaleString()}
            </span>
          )}
        </div>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>College</th>
                <th>Student</th>
                <th>Adm. No</th>
                <th>Fee Type</th>
                <th>Amount Due</th>
                <th>Paid</th>
                <th>Late Fee</th>
                <th>Discount</th>
                <th>Balance</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={11} style={{ textAlign: 'center', color: '#94a3b8' }}>Loading...</td></tr>
              ) : filtered.map((d, i) => (
                <tr key={d._id}>
                  <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                  <td><span className="badge badge-blue">{d.college?.name || '-'}</span></td>
                  <td><strong>{d.student?.name || '-'}</strong></td>
                  <td>{d.student?.admissionNo || '-'}</td>
                  <td><span className="badge badge-yellow">{d.feeType}</span></td>
                  <td>₹{d.amountDue}</td>
                  <td>₹{d.amountPaid}</td>
                  <td>{d.lateFee > 0 ? <span className="badge badge-red">₹{d.lateFee}</span> : '-'}</td>
                  <td>{d.discount > 0 ? <span className="badge badge-green">₹{d.discount}</span> : '-'}</td>
                  <td><strong style={{ color: '#ef4444' }}>₹{d.balance}</strong></td>
                  <td>
                    <span className={`badge ${d.status === 'partial' ? 'badge-yellow' : 'badge-red'}`}>
                      {d.status}
                    </span>
                  </td>
                </tr>
              ))}
              {!loading && filtered.length === 0 && (
                <tr><td colSpan={11} style={{ textAlign: 'center', color: '#94a3b8', padding: 32 }}>No defaulters found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDefaulters;

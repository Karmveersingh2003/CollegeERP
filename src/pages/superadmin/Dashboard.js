import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const SuperAdminDashboard = () => {
  const [report, setReport]   = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/colleges/report')
      .then(r => setReport(r.data.data || []))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const totals = report.reduce((acc, c) => ({
    students:  acc.students  + c.totalStudents,
    defaulters:acc.defaulters+ c.defaulterCount,
    collected: acc.collected + c.totalCollected,
    pending:   acc.pending   + c.totalPending,
  }), { students: 0, defaulters: 0, collected: 0, pending: 0 });

  const downloadExcel = () => {
    const base  = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    window.open(`${base}/payments/export/defaulters?token=${token}`, '_blank');
  };

  const downloadPDF = () => {
    const base  = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    window.open(`${base}/payments/export/defaulters/pdf?token=${token}`, '_blank');
  };

  if (loading) return <div className="loading">Loading...</div>;

  return (
    <div className="dashboard">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <h1 style={{ margin: 0 }}>Super Admin Dashboard</h1>
        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-green" onClick={downloadExcel}>⬇ Export Excel</button>
          <button className="btn btn-blue"  onClick={downloadPDF}>⬇ Download PDF</button>
        </div>
      </div>

      {/* ── Global Stats ── */}
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Total Colleges</h3>
          <div className="value">{report.length}</div>
        </div>
        <div className="stat-card">
          <h3>Total Students</h3>
          <div className="value">{totals.students.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <h3>Total Defaulters</h3>
          <div className="value" style={{ color: '#ef4444' }}>{totals.defaulters.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <h3>Total Collected</h3>
          <div className="value" style={{ color: '#16a34a' }}>₹{totals.collected.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <h3>Total Pending</h3>
          <div className="value" style={{ color: '#f59e0b' }}>₹{totals.pending.toLocaleString()}</div>
        </div>
      </div>

      {/* ── Per College Report ── */}
      <div className="card">
        <h2>College-wise Report</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>College</th>
                <th>Code</th>
                <th>Principal</th>
                <th>Students</th>
                <th>Defaulters</th>
                <th>Collected</th>
                <th>Pending</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {report.map((c, i) => (
                <tr key={c._id}>
                  <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                  <td><strong>{c.name}</strong></td>
                  <td><span className="badge badge-blue">{c.code}</span></td>
                  <td>{c.principal}</td>
                  <td>{c.totalStudents}</td>
                  <td>
                    {c.defaulterCount > 0
                      ? <span className="badge badge-red">{c.defaulterCount}</span>
                      : <span className="badge badge-green">0</span>}
                  </td>
                  <td style={{ color: '#16a34a', fontWeight: 600 }}>₹{c.totalCollected.toLocaleString()}</td>
                  <td style={{ color: c.totalPending > 0 ? '#ef4444' : '#16a34a', fontWeight: 600 }}>
                    ₹{c.totalPending.toLocaleString()}
                  </td>
                  <td>
                    <span className={`badge ${c.isActive ? 'badge-green' : 'badge-red'}`}>
                      {c.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
              {report.length === 0 && (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: '#94a3b8' }}>No colleges found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default SuperAdminDashboard;

import { useEffect, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, Legend } from 'recharts';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const COLORS = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

const AdminDashboard = () => {
  const [stats, setStats]     = useState({ students: 0, employees: 0, defaulters: 0 });
  const [report, setReport]   = useState({ totalCollected: 0, totalPending: 0, transportFees: 0 });
  const [feeData, setFeeData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get('/students?limit=1'),
      api.get('/employees?limit=1'),
      api.get('/payments/defaulters'),
      api.get('/payments/report/summary'),
      api.get('/payments?limit=200'),
    ]).then(([s, e, d, r, p]) => {
      if (s.status === 'fulfilled') setStats(prev => ({ ...prev, students:   s.value.data.meta?.total || 0 }));
      if (e.status === 'fulfilled') setStats(prev => ({ ...prev, employees:  e.value.data.meta?.total || 0 }));
      if (d.status === 'fulfilled') setStats(prev => ({ ...prev, defaulters: d.value.data.data?.length || 0 }));
      if (r.status === 'fulfilled') setReport(r.value.data.data);
      if (p.status === 'fulfilled') {
        // build fee breakdown by type
        const payments = p.value.data.data || [];
        const byType   = {};
        payments.forEach(pay => {
          if (!byType[pay.feeType]) byType[pay.feeType] = { collected: 0, pending: 0 };
          if (pay.status === 'paid')    byType[pay.feeType].collected += pay.amountPaid;
          else                          byType[pay.feeType].pending   += pay.balance;
        });
        setFeeData(Object.entries(byType).map(([name, v]) => ({ name, ...v })));
      }
      setLoading(false);
    });
  }, []);

  const pieData = [
    { name: 'Collected', value: report.totalCollected },
    { name: 'Pending',   value: report.totalPending   },
  ];

  if (loading) return <div className="loading">Loading dashboard...</div>;

  return (
    <div className="dashboard">
      <h1>Admin Dashboard</h1>

      {/* ── Stats ── */}
      <div className="stats-grid">
        {[
          { label: 'Total Students',  value: stats.students,                color: '#3b82f6' },
          { label: 'Total Employees', value: stats.employees,               color: '#8b5cf6' },
          { label: 'Fee Defaulters',  value: stats.defaulters,              color: '#ef4444' },
          { label: 'Total Collected', value: `₹${report.totalCollected.toLocaleString()}`, color: '#16a34a' },
          { label: 'Total Pending',   value: `₹${report.totalPending.toLocaleString()}`,   color: '#f59e0b' },
          { label: 'Transport Fees',  value: `₹${report.transportFees.toLocaleString()}`,  color: '#06b6d4' },
        ].map(s => (
          <div className="stat-card" key={s.label}>
            <h3>{s.label}</h3>
            <div className="value" style={{ color: s.color }}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* ── Charts ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 16, marginBottom: 16 }}>

        {/* Bar chart — fee by type */}
        <div className="card">
          <h2>Fee Collection by Type</h2>
          {feeData.length > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={feeData} margin={{ top: 5, right: 10, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis tick={{ fontSize: 11 }} tickFormatter={v => `₹${v}`} />
                <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="collected" name="Collected" fill="#22c55e" radius={[4,4,0,0]} />
                <Bar dataKey="pending"   name="Pending"   fill="#f87171" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
              No payment data yet
            </div>
          )}
        </div>

        {/* Pie chart — collected vs pending */}
        <div className="card">
          <h2>Collection Overview</h2>
          {(report.totalCollected + report.totalPending) > 0 ? (
            <ResponsiveContainer width="100%" height={220}>
              <PieChart>
                <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={85}
                  dataKey="value" label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  labelLine={false}>
                  {pieData.map((_, i) => <Cell key={i} fill={['#22c55e','#f87171'][i]} />)}
                </Pie>
                <Tooltip formatter={v => `₹${v.toLocaleString()}`} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          ) : (
            <div style={{ height: 220, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8' }}>
              No payment data yet
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;

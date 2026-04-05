import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const CollegeAdminDashboard = () => {
  const [stats, setStats] = useState({ students: 0, employees: 0 });

  useEffect(() => {
    Promise.all([
      api.get('/students?limit=1'),
      api.get('/employees?limit=1'),
    ]).then(([s, e]) => setStats({
      students:  s.data.meta?.total || 0,
      employees: e.data.meta?.total || 0,
    }));
  }, []);

  return (
    <div className="dashboard">
      <h1>College Admin Dashboard</h1>
      <div className="stats-grid">
        <div className="stat-card"><h3>Students</h3><div className="value">{stats.students}</div></div>
        <div className="stat-card"><h3>Staff</h3><div className="value">{stats.employees}</div></div>
      </div>
    </div>
  );
};

export default CollegeAdminDashboard;

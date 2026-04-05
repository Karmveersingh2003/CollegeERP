import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const Reports = () => {
  const [report, setReport] = useState({ totalCollected: 0, totalPending: 0, transportFees: 0 });

  useEffect(() => {
    api.get('/payments/report/summary').then(r => setReport(r.data.data));
  }, []);

  return (
    <div className="dashboard">
      <h1>Fee Reports</h1>
      <div className="stats-grid">
        <div className="stat-card"><h3>Total Collected</h3><div className="value">₹{report.totalCollected.toLocaleString()}</div></div>
        <div className="stat-card"><h3>Total Pending</h3><div className="value">₹{report.totalPending.toLocaleString()}</div></div>
        <div className="stat-card"><h3>Transport Fees</h3><div className="value">₹{report.transportFees.toLocaleString()}</div></div>
      </div>
    </div>
  );
};

export default Reports;

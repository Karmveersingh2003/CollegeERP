import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const Defaulters = () => {
  const [defaulters, setDefaulters] = useState([]);

  useEffect(() => {
    api.get('/payments/defaulters').then(r => setDefaulters(r.data.data));
  }, []);

  return (
    <div className="dashboard">
      <h1>Fee Defaulters</h1>
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Student</th><th>Adm. No</th><th>Class</th><th>Fee Type</th><th>Balance</th><th>Status</th></tr>
            </thead>
            <tbody>
              {defaulters.map(d => (
                <tr key={d._id}>
                  <td>{d.student?.name}</td>
                  <td>{d.student?.admissionNo}</td>
                  <td>{d.student?.class}</td>
                  <td>{d.feeType}</td>
                  <td>₹{d.balance}</td>
                  <td><span className={`badge ${d.status === 'partial' ? 'badge-yellow' : 'badge-red'}`}>{d.status}</span></td>
                </tr>
              ))}
              {defaulters.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8' }}>No defaulters</td></tr>}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Defaulters;

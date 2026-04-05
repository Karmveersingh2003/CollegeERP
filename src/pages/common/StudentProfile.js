import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const StudentProfile = () => {
  const { id }   = useParams();
  const navigate = useNavigate();

  const [student,   setStudent]   = useState(null);
  const [payments,  setPayments]  = useState([]);
  const [transport, setTransport] = useState(null);
  const [loading,   setLoading]   = useState(true);

  useEffect(() => {
    Promise.allSettled([
      api.get(`/students/${id}`),
      api.get('/payments', { params: { student: id, limit: 50 } }),
      api.get('/transport/allocations'),
    ]).then(([stuRes, payRes, transRes]) => {
      if (stuRes.status   === 'fulfilled') setStudent(stuRes.value.data.data);
      if (payRes.status   === 'fulfilled') setPayments(payRes.value.data.data || []);
      if (transRes.status === 'fulfilled') {
        const allocs = transRes.value.data.data || [];
        setTransport(allocs.find(a => a.student?._id === id || a.student === id) || null);
      }
      setLoading(false);
    });
  }, [id]);

  if (loading) return <div className="loading">⏳ Loading profile...</div>;
  if (!student) return <div className="loading">Student not found</div>;

  const totalDue  = payments.reduce((s, p) => s + (p.amountDue  || 0), 0);
  const totalPaid = payments.reduce((s, p) => s + (p.amountPaid || 0), 0);
  const totalBal  = payments.reduce((s, p) => s + (p.balance    || 0), 0);

  const initials = student.name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';

  const statusBadge = (s) => {
    const map = { paid: 'badge-green', partial: 'badge-yellow', pending: 'badge-red' };
    return <span className={`badge ${map[s] || 'badge-gray'}`}>{s}</span>;
  };

  const downloadReceipt = (pid) => {
    const base  = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    window.open(`${base}/payments/${pid}/receipt?token=${token}`, '_blank');
  };

  const InfoRow = ({ label, value }) => (
    <div className="profile-row">
      <span className="profile-label">{label}</span>
      <span className="profile-value">{value || '-'}</span>
    </div>
  );

  return (
    <div className="dashboard">

      {/* ── Header ── */}
      <div className="page-header">
        <button className="btn btn-gray btn-sm" onClick={() => navigate(-1)}>← Back</button>
      </div>

      {/* ── Profile banner ── */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
          <div className="profile-avatar">{initials}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h1 style={{ margin: '0 0 4px', fontSize: '1.4rem', color: '#1e293b' }}>{student.name}</h1>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
              {student.admissionNo && (
                <span className="badge badge-blue">Adm: {student.admissionNo}</span>
              )}
              {student.class?.name && (
                <span className="badge badge-yellow">{student.class.name}</span>
              )}
              {student.section && (
                <span className="badge badge-yellow">Sec: {student.section}</span>
              )}
              <span className={`badge ${student.medium === 'hindi' ? 'badge-green' : 'badge-blue'}`}>
                {student.medium}
              </span>
              {student.hasBacklog
                ? <span className="badge badge-red">⚠ Backlog</span>
                : <span className="badge badge-green">✓ No Backlog</span>}
            </div>
            {student.college?.name && (
              <p style={{ margin: '6px 0 0', fontSize: '0.85rem', color: '#64748b' }}>
                🏫 {student.college.name}
                {student.session?.name && ` · 📅 ${student.session.name}`}
              </p>
            )}
          </div>
        </div>
      </div>

      {/* ── Fee Summary Stats ── */}
      <div className="stats-grid" style={{ marginBottom: 16 }}>
        <div className="stat-card">
          <h3>Total Billed</h3>
          <div className="value">₹{totalDue.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <h3>Total Paid</h3>
          <div className="value" style={{ color: '#16a34a' }}>₹{totalPaid.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <h3>Balance Due</h3>
          <div className="value" style={{ color: totalBal > 0 ? '#ef4444' : '#16a34a' }}>
            ₹{totalBal.toLocaleString()}
          </div>
          {totalBal <= 0 && <div className="sub">✓ Fully Paid</div>}
        </div>
        <div className="stat-card">
          <h3>Payments</h3>
          <div className="value">{payments.length}</div>
          <div className="sub">records</div>
        </div>
      </div>

      {/* ── Info Cards ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginBottom: 16 }}>

        {/* Personal */}
        <div className="card">
          <div className="info-section-title">Personal Information</div>
          <div className="profile-grid">
            <InfoRow label="Full Name"    value={student.name} />
            <InfoRow label="Admission No" value={student.admissionNo} />
            <InfoRow label="Gender"       value={student.gender} />
            <InfoRow label="Date of Birth" value={student.dob ? new Date(student.dob).toLocaleDateString('en-IN') : null} />
            <InfoRow label="Medium"       value={student.medium} />
            <InfoRow label="Phone"        value={student.phone} />
            <InfoRow label="Address"      value={student.address} />
          </div>
        </div>

        {/* Academic */}
        <div className="card">
          <div className="info-section-title">Academic Information</div>
          <div className="profile-grid">
            <InfoRow label="College"   value={student.college?.name} />
            <InfoRow label="Session"   value={student.session?.name} />
            <InfoRow label="Class"     value={student.class?.name} />
            <InfoRow label="Section"   value={student.section} />
            <InfoRow label="Roll No"   value={student.rollNumber} />
            <div className="profile-row">
              <span className="profile-label">Backlog</span>
              <span className="profile-value">
                {student.hasBacklog
                  ? <span className="badge badge-red">⚠ {student.backlogSubjects?.join(', ') || 'Yes'}</span>
                  : <span className="badge badge-green">Clear</span>}
              </span>
            </div>
          </div>
        </div>

        {/* Parent + Transport */}
        <div className="card">
          <div className="info-section-title">Parent / Guardian</div>
          <div className="profile-grid">
            <InfoRow label="Parent Name"  value={student.parentName} />
            <InfoRow label="Parent Phone" value={student.parentPhone} />
          </div>

          {transport ? (
            <>
              <div className="info-section-title" style={{ marginTop: 16 }}>Transport</div>
              <div className="profile-grid">
                <InfoRow label="Bus No"  value={transport.bus?.busNumber} />
                <InfoRow label="Route"   value={transport.route?.name} />
                <InfoRow label="Stop"    value={transport.stop} />
              </div>
            </>
          ) : (
            <div style={{ marginTop: 16, padding: '10px 0', fontSize: '0.85rem', color: '#94a3b8' }}>
              🚌 No transport allocated
            </div>
          )}
        </div>
      </div>

      {/* ── Payment History ── */}
      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
          <div className="info-section-title" style={{ margin: 0 }}>Fee Payment History</div>
          {totalBal > 0 && (
            <span className="badge badge-red" style={{ fontSize: '0.82rem', padding: '4px 10px' }}>
              ⚠ Balance Pending: ₹{totalBal.toLocaleString()}
            </span>
          )}
        </div>

        {payments.length === 0 ? (
          <div style={{ padding: '32px 0', textAlign: 'center', color: '#94a3b8', fontSize: '0.9rem' }}>
            No payment records found
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Fee Type</th>
                  <th>Amount Due</th>
                  <th>Paid</th>
                  <th>Late Fee</th>
                  <th>Discount</th>
                  <th>Balance</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {payments.map((p, i) => (
                  <tr key={p._id}>
                    <td style={{ color: '#94a3b8' }}>{i + 1}</td>
                    <td><span className="badge badge-blue">{p.feeType}</span></td>
                    <td>₹{p.amountDue}</td>
                    <td style={{ color: '#16a34a', fontWeight: 600 }}>₹{p.amountPaid}</td>
                    <td>
                      {p.lateFee > 0
                        ? <span className="badge badge-red">₹{p.lateFee}</span>
                        : <span style={{ color: '#94a3b8' }}>-</span>}
                    </td>
                    <td>
                      {p.discount > 0
                        ? <span className="badge badge-green" title={p.discountReason}>₹{p.discount}</span>
                        : <span style={{ color: '#94a3b8' }}>-</span>}
                    </td>
                    <td>
                      <strong style={{ color: p.balance > 0 ? '#ef4444' : '#16a34a' }}>
                        ₹{p.balance}
                      </strong>
                    </td>
                    <td>{statusBadge(p.status)}</td>
                    <td style={{ fontSize: '0.78rem', color: '#64748b', whiteSpace: 'nowrap' }}>
                      {new Date(p.paymentDate).toLocaleDateString('en-IN')}
                    </td>
                    <td>
                      <button className="btn btn-sm btn-green" onClick={() => downloadReceipt(p._id)}>
                        PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

    </div>
  );
};

export default StudentProfile;

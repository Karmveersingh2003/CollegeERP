import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const FEE_TYPES = ['admission', 'tuition', 'transport', 'library', 'sports', 'other'];

const Payments = () => {
  const [payments, setPayments]         = useState([]);
  const [meta, setMeta]                 = useState({});
  const [page, setPage]                 = useState(1);
  const [students, setStudents]         = useState([]);
  const [sessions, setSessions]         = useState([]);
  const [filterStatus, setFilterStatus] = useState('');
  const [dateFrom, setDateFrom]           = useState('');
  const [dateTo, setDateTo]               = useState('');
  const [error, setError]               = useState('');
  const [loading, setLoading]           = useState(true);

  const [showCollect, setShowCollect]       = useState(false);
  const [showRelaxation, setShowRelaxation] = useState(null);

  const [collectForm, setCollectForm] = useState({
    student: '', session: '', feeType: 'tuition', amountPaid: '',
  });

  const [existingPayment, setExistingPayment] = useState(null);
  const [fetchingDue, setFetchingDue]         = useState(false);
  const [lateFeeInfo, setLateFeeInfo]         = useState(null);

  const [relaxForm, setRelaxForm] = useState({ discount: '', lateFeeRelax: '', reason: '' });

  // ── Load payments list ──
  const load = () => {
    const params = { page, limit: 10 };
    if (filterStatus) params.status   = filterStatus;
    if (dateFrom)     params.dateFrom = dateFrom;
    if (dateTo)       params.dateTo   = dateTo;
    api.get('/payments', { params })
      .then(r => { setPayments(r.data?.data || []); setMeta(r.data?.meta || {}); })
      .catch(() => {});
  };

  useEffect(() => { load(); }, [page, filterStatus, dateFrom, dateTo]);

  // ── Load students + sessions once ──
  useEffect(() => {
    setLoading(true);
    Promise.allSettled([
      api.get('/sessions',           { headers: { 'Cache-Control': 'no-cache' } }),
      api.get('/students?limit=200', { headers: { 'Cache-Control': 'no-cache' } }),
    ]).then(([sessRes, stuRes]) => {
      if (sessRes.status === 'fulfilled') {
        const d = sessRes.value?.data?.data;
        setSessions(Array.isArray(d) ? d : []);
      }
      if (stuRes.status === 'fulfilled') {
        const d = stuRes.value?.data?.data;
        setStudents(Array.isArray(d) ? d : []);
      }
      setLoading(false);
    });
  }, []);

  // ── Auto-fetch pending payment + late fee + fee structure amount ──
  useEffect(() => {
    const { student, feeType, session } = collectForm;
    if (!student || !feeType) {
      setExistingPayment(null);
      setLateFeeInfo(null);
      return;
    }
    setFetchingDue(true);

    // Also fetch fee structure to auto-fill amountDue
    const feeParams = { feeType };
    if (session) feeParams.session = session;
    // get student's class to match fee structure
    const stu = students.find(s => s._id === student);
    if (stu?.class?._id || stu?.class) feeParams.class = stu?.class?._id || stu?.class;

    Promise.allSettled([
      api.get('/payments', {
        params: { student, limit: 50 },
        headers: { 'Cache-Control': 'no-cache' },
      }),
      api.get('/fees/late-fee-preview', {
        params: { feeType, ...(session ? { session } : {}) },
        headers: { 'Cache-Control': 'no-cache' },
      }),
      api.get('/fees', {
        params: feeParams,
        headers: { 'Cache-Control': 'no-cache' },
      }),
    ]).then(([payRes, lateRes, feeRes]) => {
      if (payRes.status === 'fulfilled') {
        const all     = payRes.value?.data?.data || [];
        const matched = all.find(p =>
          p.feeType === feeType && ['pending', 'partial'].includes(p.status)
        );
        setExistingPayment(matched || null);
      }
      if (lateRes.status === 'fulfilled') {
        const d = lateRes.value?.data?.data;
        setLateFeeInfo(d?.daysOverdue > 0 ? d : null);
      }
      // Auto-fill amountDue from fee structure if no existing payment
      if (feeRes.status === 'fulfilled') {
        const feeStructures = feeRes.value?.data?.data || [];
        if (feeStructures.length > 0) {
          const struct = feeStructures[0];
          const matchedItem = struct.items?.find(it => it.type === feeType);
          if (matchedItem) {
            setCollectForm(prev => ({ ...prev, amountDue: String(matchedItem.amount) }));
          }
        }
      }
      setFetchingDue(false);
    });
  }, [collectForm.student, collectForm.feeType, collectForm.session]);

  // ── Collect payment ──
  const handleCollect = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const body = {
        student:    collectForm.student,
        feeType:    collectForm.feeType,
        amountPaid: Number(collectForm.amountPaid),
        lateFee:    lateFeeInfo ? lateFeeInfo.lateFee : 0,
      };
      if (collectForm.session)  body.session   = collectForm.session;
      if (!existingPayment)     body.amountDue  = Number(collectForm.amountDue) || 0;
      await api.post('/payments', body);
      setShowCollect(false);
      setCollectForm({ student: '', session: '', feeType: 'tuition', amountPaid: '' });
      setExistingPayment(null);
      setLateFeeInfo(null);
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to collect payment');
    }
  };

  // ── Apply relaxation (fee discount + optional late fee waiver) ──
  const handleRelaxation = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.put(`/payments/${showRelaxation._id}/relaxation`, {
        discount:     Number(relaxForm.discount)     || 0,
        lateFeeRelax: Number(relaxForm.lateFeeRelax) || 0,
        reason:       relaxForm.reason,
      });
      setShowRelaxation(null);
      setRelaxForm({ discount: '', lateFeeRelax: '', reason: '' });
      load();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to apply relaxation');
    }
  };

  const downloadReceipt = (id) => {
    const base  = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';
    const token = localStorage.getItem('token');
    window.open(`${base}/payments/${id}/receipt?token=${token}`, '_blank');
  };

  const statusBadge = (s) => {
    const map = { paid: 'badge-green', partial: 'badge-yellow', pending: 'badge-red' };
    return <span className={`badge ${map[s] || 'badge-gray'}`}>{s}</span>;
  };

  const maxPayable = existingPayment ? existingPayment.balance : null;

  // new balance preview in relaxation modal
  const relaxNewBalance = () => {
    if (!showRelaxation) return 0;
    const d  = Number(relaxForm.discount)     || 0;
    const lf = Number(relaxForm.lateFeeRelax) || 0;
    return Math.max(0, showRelaxation.balance - d - lf);
  };

  return (
    <div className="dashboard">
      <h1>Fee Payments</h1>

      <div className="toolbar">
        <select value={filterStatus} onChange={e => { setFilterStatus(e.target.value); setPage(1); }}>
          <option value="">All Status</option>
          <option value="paid">Paid</option>
          <option value="partial">Partial</option>
          <option value="pending">Pending</option>
        </select>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: '0.78rem', color: '#64748b', whiteSpace: 'nowrap' }}>From</label>
          <input type="date" value={dateFrom} onChange={e => { setDateFrom(e.target.value); setPage(1); }}
            style={{ padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.85rem' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: '0.78rem', color: '#64748b', whiteSpace: 'nowrap' }}>To</label>
          <input type="date" value={dateTo} onChange={e => { setDateTo(e.target.value); setPage(1); }}
            style={{ padding: '7px 10px', border: '1px solid #d1d5db', borderRadius: 6, fontSize: '0.85rem' }} />
        </div>
        {(dateFrom || dateTo) && (
          <button className="btn btn-gray btn-sm" onClick={() => { setDateFrom(''); setDateTo(''); setPage(1); }}>✕ Clear Dates</button>
        )}
        <button className="btn btn-blue" onClick={() => {
          setError(''); setExistingPayment(null); setLateFeeInfo(null);
          setCollectForm({ student: '', session: '', feeType: 'tuition', amountPaid: '' });
          setShowCollect(true);
        }}>
          + Collect Payment
        </button>
      </div>

      {/* ── PAYMENTS TABLE ── */}
      <div className="card">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Student</th><th>Fee Type</th><th>Due</th><th>Paid</th>
                <th>Late Fee</th><th>Discount</th><th>Balance</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {payments.map(p => (
                <tr key={p._id}>
                  <td>{p.student?.name || '-'}</td>
                  <td><span className="badge badge-blue">{p.feeType}</span></td>
                  <td>₹{p.amountDue}</td>
                  <td>₹{p.amountPaid}</td>
                  <td>
                    {p.lateFee > 0
                      ? <span className="badge badge-red">₹{p.lateFee}</span>
                      : '-'}
                  </td>
                  <td>
                    {p.discount > 0
                      ? <span className="badge badge-green" title={p.discountReason}>₹{p.discount}</span>
                      : '-'}
                  </td>
                  <td><strong>₹{p.balance}</strong></td>
                  <td>{statusBadge(p.status)}</td>
                  <td style={{ display: 'flex', gap: 6 }}>
                    <button className="btn btn-sm btn-green" onClick={() => downloadReceipt(p._id)}>PDF</button>
                    {p.status !== 'paid' && (
                      <button className="btn btn-sm btn-blue"
                        onClick={() => {
                          setError('');
                          setRelaxForm({ discount: '', lateFeeRelax: '', reason: '' });
                          setShowRelaxation(p);
                        }}>
                        Relaxation
                      </button>
                    )}
                  </td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan={9} style={{ textAlign: 'center', color: '#94a3b8' }}>No payments found</td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="pagination">
          <button disabled={page === 1} onClick={() => setPage(p => p - 1)}>Prev</button>
          <span>Page {page} of {meta.pages || 1}</span>
          <button disabled={page >= (meta.pages || 1)} onClick={() => setPage(p => p + 1)}>Next</button>
        </div>
      </div>

      {/* ── COLLECT PAYMENT MODAL ── */}
      {showCollect && (
        <div className="modal-overlay" onClick={() => setShowCollect(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Collect Payment</h3>
            <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '8px 12px', marginBottom: 14, fontSize: '0.8rem', color: '#0369a1' }}>
              For discount/relaxation use the <strong>Relaxation</strong> button on the payment row.
            </div>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleCollect}>

              <div className="form-group">
                <label>Student</label>
                <select value={collectForm.student}
                  onChange={e => setCollectForm({ ...collectForm, student: e.target.value })} required>
                  <option value="">Select Student</option>
                  {students.map(s => (
                    <option key={s._id} value={s._id}>{s.name} ({s.admissionNo || 'No ID'})</option>
                  ))}
                </select>
              </div>

              <div className="form-group">
                <label>Fee Type</label>
                <select value={collectForm.feeType}
                  onChange={e => setCollectForm({ ...collectForm, feeType: e.target.value })}>
                  {FEE_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div className="form-group">
                <label>Session {loading && <span style={{ color: '#94a3b8', fontSize: '0.75rem' }}>loading...</span>}</label>
                <select value={collectForm.session}
                  onChange={e => setCollectForm({ ...collectForm, session: e.target.value })}>
                  <option value="">Select Session (optional)</option>
                  {sessions.map(s => (
                    <option key={s._id} value={s._id}>{s.name}{s.college?.name ? ` — ${s.college.name}` : ''}</option>
                  ))}
                </select>
              </div>

              {/* ── Pending fee info ── */}
              {fetchingDue && (
                <div style={{ padding: '10px', background: '#f8fafc', borderRadius: 8, marginBottom: 12, fontSize: '0.85rem', color: '#64748b' }}>
                  🔍 Checking pending fees...
                </div>
              )}

              {!fetchingDue && existingPayment && (
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '12px 14px', marginBottom: 14 }}>
                  <div style={{ fontSize: '0.8rem', color: '#16a34a', fontWeight: 600, marginBottom: 8 }}>✅ Pending fee found</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: '0.85rem' }}>
                    <span style={{ color: '#64748b' }}>Total Due</span>      <strong>₹{existingPayment.amountDue}</strong>
                    <span style={{ color: '#64748b' }}>Already Paid</span>   <strong>₹{existingPayment.amountPaid}</strong>
                    {existingPayment.discount > 0 && <>
                      <span style={{ color: '#64748b' }}>Discount</span>     <strong style={{ color: '#16a34a' }}>₹{existingPayment.discount}</strong>
                    </>}
                    <span style={{ color: '#64748b' }}>Balance</span>        <strong style={{ color: '#ef4444' }}>₹{existingPayment.balance}</strong>
                  </div>
                </div>
              )}

              {!fetchingDue && !existingPayment && collectForm.student && (
                <div style={{ background: '#fef9c3', border: '1px solid #fde68a', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: '0.85rem', color: '#92400e' }}>
                  ⚠ No pending fee found. Enter amount to create a new payment.
                </div>
              )}

              {/* ── Late fee auto-calculated ── */}
              {lateFeeInfo && (
                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 8, padding: '12px 14px', marginBottom: 14 }}>
                  <div style={{ fontSize: '0.8rem', color: '#dc2626', fontWeight: 600, marginBottom: 6 }}>⏰ Late Fee Auto-Calculated</div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, fontSize: '0.85rem' }}>
                    <span style={{ color: '#64748b' }}>Due Date</span>       <strong>{new Date(lateFeeInfo.dueDate).toLocaleDateString()}</strong>
                    <span style={{ color: '#64748b' }}>Days Overdue</span>   <strong style={{ color: '#dc2626' }}>{lateFeeInfo.daysOverdue} days</strong>
                    <span style={{ color: '#64748b' }}>Rate</span>           <strong>₹{lateFeeInfo.lateFeePerDay}/day</strong>
                    <span style={{ color: '#64748b' }}>Late Fee Total</span> <strong style={{ color: '#dc2626' }}>₹{lateFeeInfo.lateFee}</strong>
                  </div>
                  <small style={{ color: '#64748b', marginTop: 6, display: 'block' }}>
                    Late fee is auto-added. Clerk can waive it using the Relaxation button after saving.
                  </small>
                </div>
              )}

              {/* Amount Due — readonly if existing */}
              <div className="form-group">
                <label>
                  Amount Due (₹)
                  {existingPayment && <span style={{ color: '#16a34a', fontSize: '0.75rem', marginLeft: 6 }}>auto-filled • read-only</span>}
                </label>
                <input type="number"
                  value={existingPayment ? existingPayment.amountDue : (collectForm.amountDue || '')}
                  onChange={e => !existingPayment && setCollectForm({ ...collectForm, amountDue: e.target.value })}
                  readOnly={!!existingPayment}
                  required
                  style={existingPayment ? { background: '#f1f5f9', color: '#64748b', cursor: 'not-allowed' } : {}}
                />
              </div>

              {/* Balance — readonly */}
              {existingPayment && (
                <div className="form-group">
                  <label>Balance Remaining (₹) <span style={{ color: '#ef4444', fontSize: '0.75rem' }}>read-only</span></label>
                  <input type="number" value={existingPayment.balance} readOnly
                    style={{ background: '#fef2f2', color: '#dc2626', cursor: 'not-allowed', fontWeight: 600 }} />
                </div>
              )}

              {/* Amount collecting now */}
              <div className="form-group">
                <label>
                  Amount Collecting Now (₹)
                  {maxPayable !== null && <span style={{ color: '#64748b', fontSize: '0.75rem', marginLeft: 6 }}>max ₹{maxPayable}</span>}
                </label>
                <input type="number" min="1"
                  max={maxPayable !== null ? maxPayable : undefined}
                  value={collectForm.amountPaid}
                  onChange={e => {
                    const val = Number(e.target.value);
                    if (maxPayable !== null && val > maxPayable) return;
                    setCollectForm({ ...collectForm, amountPaid: e.target.value });
                  }}
                  required
                  placeholder={maxPayable !== null ? `Max ₹${maxPayable}` : 'Enter amount'}
                />
                {maxPayable !== null && Number(collectForm.amountPaid) > 0 && (
                  <small style={{ color: '#16a34a', marginTop: 4, display: 'block' }}>
                    Balance after: ₹{Math.max(0, maxPayable - Number(collectForm.amountPaid))}
                    {maxPayable - Number(collectForm.amountPaid) <= 0 ? ' → Fully PAID ✅' : ''}
                  </small>
                )}
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowCollect(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Save Payment</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── RELAXATION MODAL ── */}
      {showRelaxation && (
        <div className="modal-overlay" onClick={() => setShowRelaxation(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Apply Fee Relaxation</h3>

            {/* Payment summary */}
            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8, padding: '12px 14px', marginBottom: 16, fontSize: '0.85rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
                <span style={{ color: '#64748b' }}>Student</span>    <strong>{showRelaxation.student?.name}</strong>
                <span style={{ color: '#64748b' }}>Fee Type</span>   <span className="badge badge-blue" style={{ width: 'fit-content' }}>{showRelaxation.feeType}</span>
                <span style={{ color: '#64748b' }}>Amount Due</span> <strong>₹{showRelaxation.amountDue}</strong>
                <span style={{ color: '#64748b' }}>Paid</span>       <strong>₹{showRelaxation.amountPaid}</strong>
                {showRelaxation.lateFee > 0 && <>
                  <span style={{ color: '#64748b' }}>Late Fee</span> <strong style={{ color: '#dc2626' }}>₹{showRelaxation.lateFee}</strong>
                </>}
                {showRelaxation.discount > 0 && <>
                  <span style={{ color: '#64748b' }}>Existing Discount</span> <strong style={{ color: '#16a34a' }}>₹{showRelaxation.discount}</strong>
                </>}
                <span style={{ color: '#64748b' }}>Balance</span>    <strong style={{ color: '#ef4444' }}>₹{showRelaxation.balance}</strong>
              </div>
            </div>

            {error && <div className="error-msg">⚠ {error}</div>}

            <form onSubmit={handleRelaxation}>
              <div className="form-group">
                <label>Fee Discount (₹)</label>
                <input type="number" min="0" max={showRelaxation.balance}
                  placeholder="0"
                  value={relaxForm.discount}
                  onChange={e => setRelaxForm({ ...relaxForm, discount: e.target.value })} />
              </div>

              {/* Late fee waiver — only show if payment has late fee */}
              {showRelaxation.lateFee > 0 && (
                <div className="form-group">
                  <label>
                    Waive Late Fee (₹)
                    <span style={{ color: '#64748b', fontSize: '0.75rem', marginLeft: 6 }}>max ₹{showRelaxation.lateFee}</span>
                  </label>
                  <input type="number" min="0" max={showRelaxation.lateFee}
                    placeholder={`Max ₹${showRelaxation.lateFee}`}
                    value={relaxForm.lateFeeRelax}
                    onChange={e => setRelaxForm({ ...relaxForm, lateFeeRelax: e.target.value })} />
                  <small style={{ color: '#64748b', marginTop: 4, display: 'block' }}>
                    Clerk can waive part or all of the late fee with a valid reason.
                  </small>
                </div>
              )}

              {/* Live new balance preview */}
              {(Number(relaxForm.discount) > 0 || Number(relaxForm.lateFeeRelax) > 0) && (
                <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 8, padding: '10px 14px', marginBottom: 14, fontSize: '0.85rem' }}>
                  New balance: <strong style={{ color: '#16a34a' }}>₹{relaxNewBalance()}</strong>
                  {relaxNewBalance() <= 0 && <span style={{ marginLeft: 8 }}>→ Marked as PAID ✅</span>}
                </div>
              )}

              <div className="form-group">
                <label>Reason for Relaxation <span style={{ color: '#ef4444' }}>*</span></label>
                <textarea rows={3}
                  placeholder="e.g. BPL family, scholarship holder, staff ward, medical emergency..."
                  value={relaxForm.reason}
                  onChange={e => setRelaxForm({ ...relaxForm, reason: e.target.value })}
                  required
                  style={{ width: '100%', padding: '10px 14px', border: '1px solid #d1d5db', borderRadius: 8, fontSize: '0.9rem', resize: 'vertical', boxSizing: 'border-box' }}
                />
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowRelaxation(null)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Apply Relaxation</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Payments;

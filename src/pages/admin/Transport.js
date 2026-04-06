import { useEffect, useState } from 'react';
import api from '../../utils/api';
import '../../styles/dashboard.css';

const TABS = ['Routes', 'Buses', 'Allocations'];

const emptyStop = () => ({ name: '', fare: '' });

const Transport = () => {
  const [tab, setTab]           = useState('Routes');
  const [routes, setRoutes]     = useState([]);
  const [buses, setBuses]       = useState([]);
  const [allocs, setAllocs]     = useState([]);
  const [students, setStudents] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [colleges, setColleges] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [error, setError]       = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  // Route form — stops as array with name + fare
  const [routeForm, setRouteForm] = useState({ name: '', college: '', stops: [emptyStop()] });
  const [busForm, setBusForm]     = useState({ busNumber: '', capacity: '', driver: '', driverPhone: '', route: '', college: '' });
  const [allocForm, setAllocForm] = useState({ student: '', bus: '', route: '', stop: '', session: '' });

  // Live fare preview when selecting stop in allocation
  const [previewFare, setPreviewFare] = useState(null);

  const loadAll = () => {
    api.get('/transport/routes').then(r => setRoutes(r.data.data));
    api.get('/transport/buses').then(r => setBuses(r.data.data));
    api.get('/transport/allocations').then(r => setAllocs(r.data.data));
    api.get('/students?limit=500').then(r => setStudents(r.data.data));
  };

  useEffect(() => {
    loadAll();
    api.get('/sessions').then(r => setSessions(r.data.data));
    api.get('/colleges').then(r => setColleges(r.data.data));
  }, []);

  // Update stop field
  const updateStop = (i, field, val) => {
    const stops = [...routeForm.stops];
    stops[i] = { ...stops[i], [field]: val };
    setRouteForm({ ...routeForm, stops });
  };
  const addStop    = () => setRouteForm({ ...routeForm, stops: [...routeForm.stops, emptyStop()] });
  const removeStop = (i) => setRouteForm({ ...routeForm, stops: routeForm.stops.filter((_, idx) => idx !== i) });

  const handleRouteSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const stops = routeForm.stops
        .filter(s => s.name.trim())
        .map(s => ({ name: s.name.trim(), fare: Number(s.fare) || 0 }));
      await api.post('/transport/routes', {
        name:    routeForm.name,
        stops,
        college: routeForm.college || undefined,
      });
      setShowModal(false);
      setRouteForm({ name: '', college: '', stops: [emptyStop()] });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add route');
    }
  };

  const handleBusSubmit = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/transport/buses', { ...busForm, college: busForm.college || undefined });
      setShowModal(false);
      setBusForm({ busNumber: '', capacity: '', driver: '', driverPhone: '', route: '', college: '' });
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add bus');
    }
  };

  // When stop is selected in allocation modal — show fare preview
  const handleStopChange = (stopName) => {
    setAllocForm(f => ({ ...f, stop: stopName }));
    // get stops directly from the selected bus's populated route
    const bus      = buses.find(b => b._id === allocForm.bus);
    const stopData = bus?.route?.stops?.find(s => s.name === stopName);
    setPreviewFare(stopData?.fare ?? null);
  };

  // When bus changes — auto-set route, clear stop
  const handleBusChange = (busId) => {
    const bus = buses.find(b => b._id === busId);
    setAllocForm(f => ({ ...f, bus: busId, route: bus?.route?._id || '', stop: '' }));
    setPreviewFare(null);
  };

  // Get stops for the currently selected bus (from populated route)
  const getSelectedBusStops = () => {
    const bus = buses.find(b => b._id === allocForm.bus);
    return bus?.route?.stops || [];
  };

  const handleAllocSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMsg('');
    try {
      const res = await api.post('/transport/allocations', allocForm);
      setShowModal(false);
      setAllocForm({ student: '', bus: '', route: '', stop: '', session: '' });
      setPreviewFare(null);
      setSuccessMsg(res.data.message);
      loadAll();
    } catch (err) {
      setError(err.response?.data?.message || 'Allocation failed');
    }
  };

  const handleRemoveAlloc = async (id) => {
    if (!window.confirm('Remove this allocation?')) return;
    await api.delete(`/transport/allocations/${id}`);
    loadAll();
  };

  const getBusFilledCount = (busId) => allocs.filter(a => a.bus?._id === busId).length;

  return (
    <div className="dashboard">
      <h1>Transport Management</h1>

      {successMsg && (
        <div className="alert-success" onClick={() => setSuccessMsg('')}>
          ✅ {successMsg} <span style={{ float: 'right', cursor: 'pointer' }}>✕</span>
        </div>
      )}

      <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
        {TABS.map(t => (
          <button key={t} className={`btn ${tab === t ? 'btn-blue' : 'btn-gray'}`}
            onClick={() => { setError(''); setSuccessMsg(''); setTab(t); }}>
            {t}
          </button>
        ))}
      </div>

      {/* ── ROUTES ── */}
      {tab === 'Routes' && (
        <>
          <div className="toolbar">
            <button className="btn btn-blue" onClick={() => { setError(''); setShowModal('route'); }}>+ Add Route</button>
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead><tr><th>Route Name</th><th>Stops & Fares</th></tr></thead>
                <tbody>
                  {routes.map(r => (
                    <tr key={r._id}>
                      <td><strong>{r.name}</strong></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {r.stops?.length > 0
                            ? r.stops.map((s, i) => (
                                <span key={i} style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
                                  <span className="badge badge-blue">{s.name}</span>
                                  {s.fare > 0 && <span className="badge badge-green">₹{s.fare}</span>}
                                  {i < r.stops.length - 1 && <span style={{ color: '#94a3b8' }}>→</span>}
                                </span>
                              ))
                            : <span style={{ color: '#94a3b8' }}>No stops</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {routes.length === 0 && <tr><td colSpan={2} style={{ textAlign: 'center', color: '#94a3b8' }}>No routes</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── BUSES ── */}
      {tab === 'Buses' && (
        <>
          <div className="toolbar">
            <button className="btn btn-blue" onClick={() => { setError(''); setShowModal('bus'); }}>+ Add Bus</button>
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead><tr><th>Bus No.</th><th>Route</th><th>Capacity</th><th>Filled</th><th>Driver</th><th>Phone</th></tr></thead>
                <tbody>
                  {buses.map(b => {
                    const filled = getBusFilledCount(b._id);
                    const full   = filled >= b.capacity;
                    return (
                      <tr key={b._id}>
                        <td><strong>{b.busNumber}</strong></td>
                        <td>{b.route?.name || '-'}</td>
                        <td>{b.capacity}</td>
                        <td>
                          <span className={`badge ${full ? 'badge-red' : 'badge-green'}`}>
                            {filled}/{b.capacity}{full ? ' (Full)' : ''}
                          </span>
                        </td>
                        <td>{b.driver || '-'}</td>
                        <td>{b.driverPhone || '-'}</td>
                      </tr>
                    );
                  })}
                  {buses.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: '#94a3b8' }}>No buses</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── ALLOCATIONS ── */}
      {tab === 'Allocations' && (
        <>
          <div className="toolbar">
            <button className="btn btn-blue" onClick={() => { setError(''); setPreviewFare(null); setShowModal('alloc'); }}>+ Allocate Student</button>
          </div>
          <div className="card">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Student</th><th>Adm. No</th><th>Bus</th><th>Route</th><th>Stop</th><th>Transport Fee</th><th>Seats</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {allocs.map(a => {
                    const stopData = a.route?.stops?.find(s => s.name === a.stop);
                    return (
                      <tr key={a._id}>
                        <td>{a.student?.name}</td>
                        <td>{a.student?.admissionNo || '-'}</td>
                        <td>{a.bus?.busNumber}</td>
                        <td>{a.route?.name}</td>
                        <td>{a.stop || '-'}</td>
                        <td>
                          {stopData?.fare > 0
                            ? <span className="badge badge-green">₹{stopData.fare}</span>
                            : <span style={{ color: '#94a3b8' }}>-</span>}
                        </td>
                        <td>{a.bus?._id ? `${getBusFilledCount(a.bus._id)}/${a.bus.capacity}` : '-'}</td>
                        <td><button className="btn btn-sm btn-red" onClick={() => handleRemoveAlloc(a._id)}>Remove</button></td>
                      </tr>
                    );
                  })}
                  {allocs.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', color: '#94a3b8' }}>No allocations</td></tr>}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* ── ROUTE MODAL ── */}
      {showModal === 'route' && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 540 }} onClick={e => e.stopPropagation()}>
            <h3>Add Route</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleRouteSubmit}>
              <div className="form-group">
                <label>Route Name</label>
                <input value={routeForm.name} onChange={e => setRouteForm({ ...routeForm, name: e.target.value })} required />
              </div>
              <div className="form-group">
                <label>College (optional)</label>
                <select value={routeForm.college} onChange={e => setRouteForm({ ...routeForm, college: e.target.value })}>
                  <option value="">Select College</option>
                  {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>

              {/* Stops with fare */}
              <div style={{ margin: '14px 0 8px', fontWeight: 600, fontSize: '0.9rem', color: '#1e293b' }}>
                Stops & Fares
              </div>
              <div style={{ background: '#f0f9ff', border: '1px solid #bae6fd', borderRadius: 8, padding: '8px 12px', marginBottom: 10, fontSize: '0.8rem', color: '#0369a1' }}>
                Add each stop with its transport fare. Nearer stops = lower fare, farther stops = higher fare.
              </div>
              {routeForm.stops.map((stop, i) => (
                <div key={i} style={{ display: 'grid', gridTemplateColumns: '1fr 120px auto', gap: 8, marginBottom: 8, alignItems: 'end' }}>
                  <div className="form-group" style={{ margin: 0 }}>
                    {i === 0 && <label>Stop Name</label>}
                    <input placeholder={`e.g. Paota, Mahamndir`}
                      value={stop.name} onChange={e => updateStop(i, 'name', e.target.value)} required />
                  </div>
                  <div className="form-group" style={{ margin: 0 }}>
                    {i === 0 && <label>Fare (₹)</label>}
                    <input type="number" placeholder="0"
                      value={stop.fare} onChange={e => updateStop(i, 'fare', e.target.value)} />
                  </div>
                  <button type="button" className="btn btn-sm btn-red"
                    onClick={() => removeStop(i)} disabled={routeForm.stops.length === 1}>✕</button>
                </div>
              ))}
              <button type="button" className="btn btn-sm btn-gray" onClick={addStop}>+ Add Stop</button>

              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Save Route</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── BUS MODAL ── */}
      {showModal === 'bus' && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Add Bus</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleBusSubmit}>
              {[['busNumber','Bus Number',true],['capacity','Capacity',true],['driver','Driver Name',false],['driverPhone','Driver Phone',false]].map(([k,l,req]) => (
                <div className="form-group" key={k}>
                  <label>{l}</label>
                  <input type={k === 'capacity' ? 'number' : 'text'}
                    value={busForm[k]} onChange={e => setBusForm({ ...busForm, [k]: e.target.value })} required={req} />
                </div>
              ))}
              <div className="form-group">
                <label>Route</label>
                <select value={busForm.route} onChange={e => setBusForm({ ...busForm, route: e.target.value })} required>
                  <option value="">Select Route</option>
                  {routes.map(r => <option key={r._id} value={r._id}>{r.name}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label>College (optional)</label>
                <select value={busForm.college} onChange={e => setBusForm({ ...busForm, college: e.target.value })}>
                  <option value="">Select College</option>
                  {colleges.map(c => <option key={c._id} value={c._id}>{c.name}</option>)}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── ALLOCATION MODAL ── */}
      {showModal === 'alloc' && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <h3>Allocate Student to Bus</h3>
            {error && <div className="error-msg">⚠ {error}</div>}
            <form onSubmit={handleAllocSubmit}>
              <div className="form-group">
                <label>Student</label>
                <select value={allocForm.student} onChange={e => setAllocForm({ ...allocForm, student: e.target.value })} required>
                  <option value="">Select Student</option>
                  {students
                    .filter(s => !allocs.some(a => a.student?._id === s._id || a.student === s._id))
                    .map(s => <option key={s._id} value={s._id}>{s.name} ({s.admissionNo || 'No ID'})</option>)}
                </select>
                {students.filter(s => !allocs.some(a => a.student?._id === s._id || a.student === s._id)).length === 0 && students.length > 0 && (
                  <small style={{ color: '#94a3b8' }}>All students are already allocated.</small>
                )}
              </div>
              <div className="form-group">
                <label>Bus</label>
                <select value={allocForm.bus} onChange={e => handleBusChange(e.target.value)} required>
                  <option value="">Select Bus</option>
                  {buses.map(b => {
                    const filled = getBusFilledCount(b._id);
                    const full   = filled >= b.capacity;
                    const routeName = b.route?.name || 'No Route';
                    return (
                      <option key={b._id} value={b._id} disabled={full}>
                        {b.busNumber} — {routeName} ({filled}/{b.capacity}){full ? ' FULL' : ''}
                      </option>
                    );
                  })}
                </select>
              </div>
              <div className="form-group">
                <label>Stop</label>
                <select value={allocForm.stop} onChange={e => handleStopChange(e.target.value)} required>
                  <option value="">Select Stop</option>
                  {getSelectedBusStops().map((s, i) => (
                    <option key={i} value={s.name}>
                      {s.name}{s.fare > 0 ? ` — ₹${s.fare}` : ' — No fare'}
                    </option>
                  ))}
                </select>
                {allocForm.bus && getSelectedBusStops().length === 0 && (
                  <small style={{ color: '#ef4444' }}>No stops found for this bus route. Add stops to the route first.</small>
                )}
              </div>

              {/* Live fare preview */}
              {previewFare !== null && (
                <div style={{
                  padding: '10px 14px', borderRadius: 8, marginBottom: 12,
                  background: previewFare > 0 ? '#f0fdf4' : '#fef9c3',
                  border: `1px solid ${previewFare > 0 ? '#bbf7d0' : '#fde68a'}`,
                  color: previewFare > 0 ? '#16a34a' : '#92400e',
                  fontWeight: 600,
                }}>
                  {previewFare > 0
                    ? `🚌 Transport Fee: ₹${previewFare} will be auto-created for this student`
                    : '⚠ No fare set for this stop. Fee will not be created.'}
                </div>
              )}

              <div className="form-group">
                <label>Session</label>
                <select value={allocForm.session} onChange={e => setAllocForm({ ...allocForm, session: e.target.value })} required>
                  <option value="">Select Session</option>
                  {sessions.map(s => <option key={s._id} value={s._id}>{s.name}</option>)}
                </select>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-gray" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-blue">Allocate</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Transport;

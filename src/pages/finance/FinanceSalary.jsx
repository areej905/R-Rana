// Finance Salary page — re-uses same logic as ManageSalary with finance token support
import { useState, useEffect } from 'react';
import { FaMoneyBillWave, FaTrash, FaPaperPlane, FaCalculator } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const getToken = () => localStorage.getItem('financeToken') || localStorage.getItem('adminToken');
const authH = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const now = new Date();

export default function FinanceSalary() {
  const [staff, setStaff]   = useState([]);
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filterMonth, setFilterMonth] = useState(now.getMonth() + 1);
  const [filterYear,  setFilterYear]  = useState(now.getFullYear());

  const [showSendModal, setShowSendModal] = useState(false);
  const [selectedStaff, setSelectedStaff] = useState(null);
  const [preview, setPreview]   = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [sending, setSending]   = useState(false);
  const [sendMonth, setSendMonth] = useState(now.getMonth() + 1);
  const [sendYear,  setSendYear]  = useState(now.getFullYear());
  const [adminNote, setAdminNote] = useState('');

  useEffect(() => { fetchStaff(); fetchCycles(); }, [filterMonth, filterYear]);

  const fetchStaff = async () => {
    try { const res = await API.get('/staff', authH()); setStaff(res.data.data || res.data); }
    catch { toast.error('Failed to load staff'); }
  };

  const fetchCycles = async () => {
    setLoading(true);
    try {
      const res = await API.get(`/salary?month=${filterMonth}&year=${filterYear}`, authH());
      setCycles(res.data.data || []);
    } catch { toast.error('Failed to load salary records'); }
    finally { setLoading(false); }
  };

  const openSendModal = (s) => { setSelectedStaff(s); setPreview(null); setAdminNote(''); setSendMonth(filterMonth); setSendYear(filterYear); setShowSendModal(true); };

  const handlePreview = async () => {
    if (!selectedStaff) return;
    setPreviewing(true);
    try {
      const res = await API.get(`/salary/preview?staffId=${selectedStaff._id}&month=${sendMonth}&year=${sendYear}`, authH());
      setPreview(res.data.data);
    } catch (err) { toast.error(err.response?.data?.message || 'Preview failed'); }
    finally { setPreviewing(false); }
  };

  const handleSend = async () => {
    if (!selectedStaff || !preview) return toast.warn('Please preview first');
    setSending(true);
    try {
      await API.post('/salary/send', { staffId: selectedStaff._id, month: sendMonth, year: sendYear, adminNote }, authH());
      toast.success(`✅ Salary sent to ${selectedStaff.name}!`);
      setShowSendModal(false); fetchCycles();
    } catch (err) { toast.error(err.response?.data?.message || 'Failed to send salary'); }
    finally { setSending(false); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this salary record?')) return;
    try { await API.delete(`/salary/${id}`, authH()); toast.success('Record deleted'); fetchCycles(); }
    catch { toast.error('Failed to delete'); }
  };

  const hasCycle = (staffId) => cycles.find(c => (c.staff?._id || c.staff) === staffId);
  const statusColor = (s) => s === 'claimed' ? '#66BB6A' : s === 'sent' ? '#FFB74D' : 'var(--text-muted)';
  const statusBg    = (s) => s === 'claimed' ? 'rgba(102,187,106,0.1)' : s === 'sent' ? 'rgba(255,183,77,0.1)' : 'rgba(255,255,255,0.04)';
  const statusLabel = (s) => s === 'claimed' ? '✅ Claimed' : s === 'sent' ? '📤 Sent' : '⏳ Pending';

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm" style={{ background: 'linear-gradient(135deg,#D4A853,#F0C875)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          💰 Salary Management
        </h2>
      </div>

      {/* Filter */}
      <div className="glass-card p-3 mb-4" style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div>
          <label className="form-label-gold" style={{ fontSize: '0.75rem', display: 'block', marginBottom: 4 }}>Month</label>
          <select className="form-select form-select-dark" style={{ width: 160 }} value={filterMonth} onChange={e => setFilterMonth(parseInt(e.target.value))}>
            {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
          </select>
        </div>
        <div>
          <label className="form-label-gold" style={{ fontSize: '0.75rem', display: 'block', marginBottom: 4 }}>Year</label>
          <input type="number" className="form-control form-control-dark" style={{ width: 110 }} value={filterYear} onChange={e => setFilterYear(parseInt(e.target.value))} />
        </div>
        <button className="btn-gold" style={{ padding: '8px 20px', fontSize: '0.82rem' }} onClick={fetchCycles}>🔍 Load</button>
        <div style={{ marginLeft: 'auto', color: 'var(--text-muted)', fontSize: '0.8rem', alignSelf: 'center' }}>
          {MONTHS[filterMonth - 1]} {filterYear} — {cycles.length} record(s)
        </div>
      </div>

      {/* Summary */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total Sent',    val: cycles.filter(c=>c.status==='sent').length,    color: '#FFB74D', icon: '📤' },
          { label: 'Total Claimed', val: cycles.filter(c=>c.status==='claimed').length, color: '#66BB6A', icon: '✅' },
          { label: 'Amount Sent',   val: `Rs.${cycles.reduce((s,c)=>s+(c.status!=='pending'?c.finalAmount:0),0).toLocaleString()}`, color: '#D4A853', icon: '💰' },
          { label: 'Deductions',    val: `Rs.${cycles.reduce((s,c)=>s+(c.deductions||0),0).toLocaleString()}`, color: '#EF5350', icon: '📉' },
        ].map((st, i) => (
          <div key={i} className="col-6 col-md-3">
            <div className="glass-card p-3 text-center">
              <div style={{ fontSize: '1.4rem' }}>{st.icon}</div>
              <div style={{ color: st.color, fontWeight: 800, fontSize: '1.3rem', fontFamily: 'var(--font-heading)' }}>{st.val}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{st.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Staff Grid */}
      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <h4 style={{ fontFamily: 'var(--font-heading)', color: '#D4A853', marginBottom: 20 }}>
          <FaPaperPlane style={{ marginRight: 8 }} />Send Salary — {MONTHS[filterMonth - 1]} {filterYear}
        </h4>
        <div className="row g-3">
          {staff.map(s => {
            const cycle = hasCycle(s._id);
            return (
              <div key={s._id} className="col-lg-4 col-md-6">
                <div style={{ padding: '16px 20px', borderRadius: 16, background: cycle ? statusBg(cycle.status) : 'rgba(255,255,255,0.02)', border: `1px solid ${cycle ? statusColor(cycle.status) + '40' : 'var(--glass-border)'}`, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{s.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{s.email}</div>
                    </div>
                    {cycle && <span style={{ padding: '3px 10px', borderRadius: 10, fontSize: '0.72rem', fontWeight: 700, background: statusBg(cycle.status), color: statusColor(cycle.status), border: `1px solid ${statusColor(cycle.status)}40` }}>{statusLabel(cycle.status)}</span>}
                  </div>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.75rem', color: '#66BB6A', fontWeight: 600 }}>💰 Rs.{(s.salary || 0).toLocaleString()}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>via {s.salaryType === 'online' ? '🏦 Online' : '💵 Cash'}</span>
                  </div>
                  {cycle ? (
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Final: <strong style={{ color: statusColor(cycle.status) }}>Rs.{cycle.finalAmount?.toLocaleString()}</strong></div>
                  ) : <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No salary sent yet</div>}
                  <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
                    <button onClick={() => openSendModal(s)} style={{ flex: 1, padding: '7px 0', background: 'rgba(212,168,83,0.12)', border: '1px solid rgba(212,168,83,0.4)', color: '#D4A853', borderRadius: 8, cursor: 'pointer', fontSize: '0.8rem', fontWeight: 700 }}>
                      {cycle ? '🔄 Resend' : '📤 Send Salary'}
                    </button>
                    {cycle && <button onClick={() => handleDelete(cycle._id)} style={{ padding: '7px 14px', background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, cursor: 'pointer' }}><FaTrash size={13} /></button>}
                  </div>
                </div>
              </div>
            );
          })}
          {staff.length === 0 && <div className="col-12 text-center" style={{ color: 'var(--text-muted)', padding: 40 }}>No staff found.</div>}
        </div>
      </div>

      {/* Salary Records Table */}
      <div className="glass-card p-4" data-aos="fade-up">
        <h4 style={{ fontFamily: 'var(--font-heading)', color: '#D4A853', marginBottom: 20 }}><FaMoneyBillWave style={{ marginRight: 8 }} />All Salary Records</h4>
        {loading ? <div className="text-center py-5"><div className="spinner-border" style={{ color: '#D4A853' }} /></div> : (
          <div className="table-responsive">
            <table className="table-dark-custom" style={{ minWidth: 750 }}>
              <thead><tr><th>Staff</th><th>Period</th><th>Base</th><th>Deductions</th><th>Final</th><th>Method</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {cycles.map(c => (
                  <tr key={c._id}>
                    <td style={{ fontWeight: 600 }}>{c.staffName || c.staff?.name}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>{MONTHS[c.month - 1]} {c.year}</td>
                    <td style={{ color: '#66BB6A', fontWeight: 600 }}>Rs.{c.amount?.toLocaleString()}</td>
                    <td>{c.deductions > 0 ? <span style={{ color: '#EF5350', fontSize: '0.8rem' }}>-Rs.{c.deductions?.toLocaleString()}</span> : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td>
                    <td style={{ color: statusColor(c.status), fontWeight: 700 }}>Rs.{c.finalAmount?.toLocaleString()}</td>
                    <td style={{ fontSize: '0.8rem' }}>{c.salaryType === 'online' ? '🏦 Online' : '💵 Cash'}</td>
                    <td><span style={{ padding: '3px 12px', borderRadius: 10, fontSize: '0.75rem', fontWeight: 700, background: statusBg(c.status), color: statusColor(c.status) }}>{statusLabel(c.status)}</span></td>
                    <td><button onClick={() => handleDelete(c._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '5px 10px', cursor: 'pointer' }}><FaTrash size={12} /></button></td>
                  </tr>
                ))}
                {cycles.length === 0 && <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No records for {MONTHS[filterMonth - 1]} {filterYear}</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Send Salary Modal */}
      <Modal show={showSendModal} onHide={() => setShowSendModal(false)} centered className="modal-dark" size="lg">
        <Modal.Header closeButton><Modal.Title style={{ color: '#D4A853' }}>📤 Send Salary — {selectedStaff?.name}</Modal.Title></Modal.Header>
        <Modal.Body>
          {selectedStaff && (
            <div>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <label className="form-label-gold">Month</label>
                  <select className="form-select form-select-dark" value={sendMonth} onChange={e => { setSendMonth(parseInt(e.target.value)); setPreview(null); }}>
                    {MONTHS.map((m, i) => <option key={i} value={i + 1}>{m}</option>)}
                  </select>
                </div>
                <div className="col-md-6">
                  <label className="form-label-gold">Year</label>
                  <input type="number" className="form-control form-control-dark" value={sendYear} onChange={e => { setSendYear(parseInt(e.target.value)); setPreview(null); }} />
                </div>
              </div>
              <button onClick={handlePreview} disabled={previewing} style={{ width: '100%', padding: '10px', background: 'rgba(212,168,83,0.08)', border: '1px dashed rgba(212,168,83,0.4)', color: '#D4A853', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '0.9rem', marginBottom: 16 }}>
                {previewing ? '⏳ Calculating...' : <><FaCalculator style={{ marginRight: 6 }} />Calculate & Preview Salary</>}
              </button>
              {preview && (
                <div style={{ padding: 20, borderRadius: 14, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', marginBottom: 16 }}>
                  <div style={{ color: '#D4A853', fontWeight: 700, marginBottom: 12 }}>📊 {MONTHS[preview.month - 1]} {preview.year}</div>
                  <div className="row g-2">
                    {[
                      { label: 'Base Salary',     val: `Rs.${preview.baseSalary?.toLocaleString()}`,   color: '#66BB6A' },
                      { label: 'Working Days',    val: preview.totalWorkingDays,                        color: 'var(--text-primary)' },
                      { label: 'Absent Days',     val: preview.absentDays,                              color: preview.absentDays > 0 ? '#EF5350' : 'var(--text-muted)' },
                      { label: 'Deduction',       val: `- Rs.${preview.deduction?.toLocaleString()}`,   color: '#EF5350' },
                      { label: '✅ Final Amount', val: `Rs.${preview.finalAmount?.toLocaleString()}`,   color: '#D4A853' },
                    ].map((item, i) => (
                      <div key={i} className="col-6 col-md-4">
                        <div style={{ padding: '10px', borderRadius: 10, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', textAlign: 'center' }}>
                          <div style={{ color: item.color, fontWeight: 700, fontSize: '1.05rem' }}>{item.val}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 2 }}>{item.label}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <div>
                <label className="form-label-gold">Note (Optional)</label>
                <input className="form-control form-control-dark" placeholder="e.g. Bonus included..." value={adminNote} onChange={e => setAdminNote(e.target.value)} />
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setShowSendModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleSend} disabled={sending || !preview}>
            {sending ? 'Sending...' : `📤 Send Rs.${preview?.finalAmount?.toLocaleString() || '—'}`}
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

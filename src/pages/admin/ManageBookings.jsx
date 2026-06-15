import { useState, useEffect, useRef, useCallback } from 'react';
import { FaEye, FaTrash, FaSync } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

export default function ManageBookings() {
  const [bookings, setBookings] = useState(() => getCached('bookings') || []);
  const [staffList, setStaffList] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState({ status: 'all', paymentMethod: 'all', date: '' });
  const [showDetail, setShowDetail] = useState(null);
  const [lastUpdated, setLastUpdated] = useState(null);
  const pollRef = useRef(null);

  const fetchBookings = useCallback(async (silent = false) => {
    try {
      const [bRes, sRes] = await Promise.all([
        API.get('/bookings'),
        API.get('/staff')
      ]);
      const data = bRes.data.data || bRes.data;
      setBookings(data);
      setStaffList(sRes.data.data || sRes.data || []);
      setCached('bookings', data);
      setLastUpdated(new Date());
    } catch { if (!silent) toast.error('Failed to load bookings'); }
  }, []);

  useEffect(() => {
    fetchBookings();
    // Real-time: poll every 20 seconds
    pollRef.current = setInterval(() => fetchBookings(true), 20000);
    return () => clearInterval(pollRef.current);
  }, [fetchBookings]);

  const filtered = bookings.filter(b => {
    if (filter.status !== 'all' && b.status !== filter.status) return false;
    if (filter.paymentMethod !== 'all' && b.paymentMethod !== filter.paymentMethod) return false;
    if (filter.date && new Date(b.bookingDate).toDateString() !== new Date(filter.date).toDateString()) return false;
    return true;
  });

  const handleStatusChange = async (id, status) => {
    try {
      await API.put(`/bookings/${id}`, { status });
      toast.success('Status updated!');
      fetchBookings();
    } catch (err) {
      toast.error('Failed to update status');
    }
  };

  const handlePaymentStatus = async (id, paymentStatus) => {
    try {
      await API.put(`/bookings/${id}`, { paymentStatus });
      toast.success('Payment status updated!');
      fetchBookings();
    } catch (err) {
      toast.error('Failed to update payment status');
    }
  };

  const handleStaffAssign = async (id, staffAssigned) => {
    try {
      const assignedStaffObj = staffList.find(s => s._id === staffAssigned);
      const preferredStaffName = assignedStaffObj ? assignedStaffObj.name : '';

      await API.put(`/bookings/${id}`, { 
        staffAssigned: staffAssigned || null,
        preferredStaffName: preferredStaffName
      });
      toast.success('Staff assigned!');
      fetchBookings();
    } catch (err) {
      toast.error('Failed to assign staff');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this booking?')) return;
    setBookings(prev => prev.filter(b => b._id !== id));
    try {
      await API.delete(`/bookings/${id}`);
      toast.success('Booking removed!');
    } catch (err) {
      fetchBookings();
      toast.error('Failed to delete booking');
    }
  };

  const statusColor = { pending: '#FFB74D', confirmed: '#D4A853', completed: '#66BB6A', cancelled: '#EF5350' };



  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Manage Bookings</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {lastUpdated && <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>🔄 {lastUpdated.toLocaleTimeString()}</span>}
          <button onClick={() => fetchBookings()}
            style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)', color: 'var(--text-muted)',
              borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <FaSync size={11} /> Refresh
          </button>
        </div>
      </div>

      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <div className="row g-3 align-items-end">
          <div className="col-md-3">
            <label className="form-label-gold">Status</label>
            <select className="form-select form-select-dark" value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
              <option value="all">All Status</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label-gold">Payment Method</label>
            <select className="form-select form-select-dark" value={filter.paymentMethod} onChange={e => setFilter({ ...filter, paymentMethod: e.target.value })}>
              <option value="all">All Methods</option>
              <option value="JazzCash">JazzCash</option>
              <option value="EasyPaisa">EasyPaisa</option>
              <option value="Cash">Cash</option>
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label-gold">Date</label>
            <input type="date" className="form-control form-control-dark" value={filter.date} onChange={e => setFilter({ ...filter, date: e.target.value })} />
          </div>
          <div className="col-md-3"><span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{filtered.length} bookings</span></div>
        </div>
      </div>

      {/* ── Today Alert ── */}
      {(() => {
        const t = new Date(); t.setHours(0,0,0,0);
        const todayCount = bookings.filter(b => {
          const d = new Date(b.bookingDate); d.setHours(0,0,0,0);
          return d.getTime() === t.getTime() && b.status !== 'cancelled';
        }).length;
        return todayCount > 0 ? (
          <div style={{ marginBottom: 16, padding: '12px 18px', borderRadius: 12,
            background: 'rgba(255,183,77,0.07)', border: '1px solid rgba(255,183,77,0.25)',
            color: '#FFB74D', fontSize: '0.85rem', fontWeight: 700 }}>
            ☀️ {todayCount} booking(s) scheduled for today
          </div>
        ) : null;
      })()}

      <div className="glass-card p-4" data-aos="fade-up">
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: '960px' }}>
            <thead><tr><th>ID</th><th>Customer</th><th>Phone</th><th>Staff</th><th>Date</th><th>Time</th><th>Amount</th><th>Payment</th><th>Pay Status</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b._id}>
                  <td style={{ color: 'var(--accent-rose)', fontWeight: 600 }}>{b.bookingId}</td>
                  <td>{b.customerName}</td>
                  <td>{b.phone}</td>
                  <td style={{ fontSize: '0.8rem' }}>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                      <select
                        value={b.staffAssigned?._id || b.staffAssigned || ''}
                        onChange={e => handleStaffAssign(b._id, e.target.value)}
                        style={{
                          padding: '2px 4px', fontSize: '0.75rem', borderRadius: 4,
                          border: '1px solid rgba(255,255,255,0.2)', background: 'rgba(255,255,255,0.05)',
                          color: 'var(--text-primary)', maxWidth: 120
                        }}
                      >
                        <option value="">Unassigned</option>
                        {staffList.map(s => (
                          <option key={s._id} value={s._id}>{s.name}</option>
                        ))}
                      </select>
                      {b.preferredStaffName && (
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>
                          Pref: {b.preferredStaffName}
                        </span>
                      )}
                    </div>
                  </td>
                  <td>
                    {b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : '—'}
                    {(() => { const d = new Date(b.bookingDate); const t = new Date(); return d.toDateString() === t.toDateString() ? <span style={{ display: 'block', fontSize: '0.68rem', color: '#FFB74D', fontWeight: 700 }}>TODAY</span> : null; })()}
                  </td>
                  <td>{b.timeSlot}</td>
                  <td>Rs. {(b.totalAmount || 0).toLocaleString()}</td>
                  <td>
                    <span className={
                      /easypaisa/i.test(b.paymentMethod) ? 'badge-easypaisa' :
                      /jazz/i.test(b.paymentMethod)      ? 'badge-jazzcash'  :
                      'badge-cash'
                    }>
                      {b.paymentMethod}
                    </span>
                  </td>
                  <td>
                    <select
                      value={b.paymentStatus}
                      onChange={e => handlePaymentStatus(b._id, e.target.value)}
                      style={{
                        padding: '4px 10px', fontSize: '0.83rem', fontWeight: 700,
                        borderRadius: 4, border: '1px solid rgba(99,102,241,0.35)',
                        background: 'rgba(99,102,241,0.10)', color: '#6366f1',
                        minWidth: 100, cursor: 'pointer',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </td>
                  <td>
                    <select
                      value={b.status}
                      onChange={e => handleStatusChange(b._id, e.target.value)}
                      style={{
                        padding: '4px 10px', fontSize: '0.83rem', fontWeight: 700,
                        borderRadius: 4, border: '1px solid rgba(249,115,22,0.35)',
                        background: 'rgba(249,115,22,0.10)', color: '#ea6c0a',
                        minWidth: 120, cursor: 'pointer',
                      }}
                    >
                      <option value="pending">Pending</option>
                      <option value="confirmed">Confirmed</option>
                      <option value="completed">Completed</option>
                      <option value="cancelled">Cancelled</option>
                    </select>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button onClick={() => setShowDetail(b)} style={{ background: 'rgba(201,116,138,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaEye /></button>
                      <button onClick={() => handleDelete(b._id)} style={{ background: 'rgba(198,40,40,0.08)', border: 'none', color: '#C62828', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaTrash /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr><td colSpan={11} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No bookings found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={!!showDetail} onHide={() => setShowDetail(null)} centered className="modal-dark">
        <Modal.Header closeButton><Modal.Title>Booking — {showDetail?.bookingId}</Modal.Title></Modal.Header>
        <Modal.Body>
          {showDetail && (
            <div className="d-flex flex-column gap-3">
              {[
                ['Customer', showDetail.customerName],
                ['Phone', showDetail.phone],
                ['Email', showDetail.email],
                ['Staff Assigned', showDetail.staffAssigned?.name || showDetail.preferredStaffName || 'Any'],
                ['Services', Array.isArray(showDetail.services) ? showDetail.services.map(s => typeof s === 'object' ? s.name : s).join(', ') : showDetail.services],
                ['Date & Time', `${showDetail.bookingDate ? new Date(showDetail.bookingDate).toLocaleDateString() : '—'} at ${showDetail.timeSlot || '—'}`],
                ['Payment Method', showDetail.paymentMethod],
                ['Payment Status', showDetail.paymentStatus],
                ['Amount', `Rs. ${(showDetail.totalAmount || 0).toLocaleString()}`],
                ['Notes', showDetail.notes || 'None']
              ].map(([l, v]) => (
                <div key={l}><div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>{l}</div><div>{v}</div></div>
              ))}
              <div><div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', textTransform: 'uppercase' }}>Status</div><span className={`status-badge status-${showDetail.status}`}>{showDetail.status}</span></div>
            </div>
          )}
        </Modal.Body>
      </Modal>
    </div>
  );
}

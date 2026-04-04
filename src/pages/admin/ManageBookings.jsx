import { useState, useEffect } from 'react';
import { FaEye, FaTrash } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

export default function ManageBookings() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState({ status: 'all', paymentMethod: 'all', date: '' });
  const [showDetail, setShowDetail] = useState(null);

  useEffect(() => { fetchBookings(); }, []);

  const fetchBookings = async () => {
    try {
      const res = await API.get('/bookings');
      setBookings(res.data.data || res.data);
    } catch (err) {
      toast.error('Failed to load bookings');
    } finally {
      setLoading(false);
    }
  };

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

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
      <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
    </div>
  );

  return (
    <div>
      <div className="topbar"><h2 className="gradient-heading-sm">Manage Bookings</h2></div>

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

      <div className="glass-card p-4" data-aos="fade-up">
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: '900px' }}>
            <thead><tr><th>ID</th><th>Customer</th><th>Phone</th><th>Date</th><th>Time</th><th>Amount</th><th>Payment</th><th>Pay Status</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {filtered.map(b => (
                <tr key={b._id}>
                  <td style={{ color: 'var(--accent-rose)', fontWeight: 600 }}>{b.bookingId}</td>
                  <td>{b.customerName}</td>
                  <td>{b.phone}</td>
                  <td>{b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : '—'}</td>
                  <td>{b.timeSlot}</td>
                  <td>Rs. {(b.totalAmount || 0).toLocaleString()}</td>
                  <td><span className="badge-gold">{b.paymentMethod}</span></td>
                  <td>
                    <select className="form-select form-select-dark" value={b.paymentStatus} onChange={e => handlePaymentStatus(b._id, e.target.value)} style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 100 }}>
                      <option value="pending">Pending</option>
                      <option value="paid">Paid</option>
                      <option value="refunded">Refunded</option>
                    </select>
                  </td>
                  <td>
                    <select className="form-select form-select-dark" value={b.status} onChange={e => handleStatusChange(b._id, e.target.value)} style={{ padding: '4px 8px', fontSize: '0.8rem', minWidth: 120 }}>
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
                <tr><td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No bookings found</td></tr>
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

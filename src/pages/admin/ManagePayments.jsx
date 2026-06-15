import { useState, useEffect } from 'react';
import { FaEye, FaCheckCircle, FaTimesCircle, FaClock, FaSearch } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

const METHOD_COLORS = {
  jazzcash:  { bg: 'rgba(232,63,140,0.1)',  border: 'rgba(232,63,140,0.3)',  text: '#E83F8C',  label: 'JazzCash'  },
  easypaisa: { bg: 'rgba(0,163,136,0.1)',   border: 'rgba(0,163,136,0.3)',   text: '#00A388',  label: 'EasyPaisa' },
  JazzCash:  { bg: 'rgba(232,63,140,0.1)',  border: 'rgba(232,63,140,0.3)',  text: '#E83F8C',  label: 'JazzCash'  },
  EasyPaisa: { bg: 'rgba(0,163,136,0.1)',   border: 'rgba(0,163,136,0.3)',   text: '#00A388',  label: 'EasyPaisa' },
};
const PSTATUS_CONFIG = {
  pending:   { color: '#6366f1', icon: FaClock,        label: 'Pending'   },
  paid:      { color: '#6366f1', icon: FaCheckCircle,  label: 'Paid'      },
  refunded:  { color: '#6366f1', icon: FaTimesCircle,  label: 'Refunded'  },
};

export default function ManagePayments() {
  const [bookings, setBookings]   = useState(() => getCached('payments') || []);
  const [loading, setLoading]     = useState(false);
  const [selected, setSelected]   = useState(null);  // booking for detail modal
  const [imgModal, setImgModal]   = useState('');     // enlarged proof image URL
  const [search, setSearch]       = useState('');
  const [filterStatus, setFilter] = useState('all');

  useEffect(() => { fetchBookings(); }, []);

  const fetchBookings = async () => {
    try {
      const [bRes, oRes] = await Promise.all([
        API.get('/bookings'),
        API.get('/orders')
      ]);
      const allBookings = bRes.data.data || bRes.data || [];
      const allOrders = oRes.data.data || oRes.data || [];
      
      const bOnline = allBookings.filter(b => {
        const m = (b.paymentMethod || '').toLowerCase();
        return m === 'jazzcash' || m === 'easypaisa';
      }).map(b => ({ ...b, type: 'booking' }));

      const oOnline = allOrders.filter(o => {
        const m = (o.paymentMethod || '').toLowerCase();
        return m === 'jazzcash' || m === 'easypaisa';
      }).map(o => ({ ...o, type: 'product', bookingId: o.orderId, bookingDate: o.createdAt }));

      const merged = [...bOnline, ...oOnline].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

      setBookings(merged);
      setCached('payments', merged);
    } catch {
      toast.error('Failed to load payments');
    }
  };

  const handlePaymentStatusChange = async (item, paymentStatus) => {
    try {
      if (item.type === 'product') {
        await API.put(`/orders/${item._id}/status`, { paymentStatus });
      } else {
        await API.put(`/bookings/${item._id}`, { paymentStatus });
      }
      toast.success('Payment status updated!');
      fetchBookings();
      if (selected?._id === item._id) setSelected(prev => ({ ...prev, paymentStatus }));
    } catch {
      toast.error('Update failed');
    }
  };

  const filtered = bookings.filter(b => {
    const q = search.toLowerCase();
    const matchSearch = !q || b.bookingId?.toLowerCase().includes(q)
      || b.customerName?.toLowerCase().includes(q)
      || b.phone?.includes(q)
      || b.transactionId?.toLowerCase().includes(q);
    const matchStatus = filterStatus === 'all' || b.paymentStatus === filterStatus;
    return matchSearch && matchStatus;
  });

  const methodStyle = (method) => METHOD_COLORS[method] || { bg: 'rgba(232,160,180,0.1)', border: 'rgba(232,160,180,0.2)', text: '#E8A0B4', label: method };
  const psConfig    = (ps)     => PSTATUS_CONFIG[ps] || PSTATUS_CONFIG.pending;



  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Online Payments</h2>
        <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
          {filtered.length} payment{filtered.length !== 1 ? 's' : ''} · JazzCash & EasyPaisa
        </div>
      </div>

      {/* ── Filters + Table — single card ── */}
      <div className="glass-card p-4" data-aos="fade-up">

        {/* Filters */}
        <div className="row g-3 align-items-end mb-4">
          <div className="col-md-6">
            <label className="form-label-gold">Search</label>
            <div style={{ position: 'relative' }}>
              <FaSearch style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', fontSize: 13 }} />
              <input
                className="form-control form-control-dark"
                placeholder="Booking ID, name, phone, transaction ID…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                style={{ paddingLeft: 38 }}
              />
            </div>
          </div>
          <div className="col-md-3">
            <label className="form-label-gold">Payment Status</label>
            <select className="form-select form-select-dark" value={filterStatus} onChange={e => setFilter(e.target.value)}>
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="paid">Paid</option>
              <option value="refunded">Refunded</option>
            </select>
          </div>
          <div className="col-md-3">
            <div style={{ display: 'flex', gap: 10 }}>
              {Object.entries({ pending: bookings.filter(b => b.paymentStatus === 'pending').length, paid: bookings.filter(b => b.paymentStatus === 'paid').length }).map(([k, v]) => (
                <div key={k} style={{ flex: 1, background: 'rgba(255,255,255,0.5)', border: '1px solid var(--glass-border)', borderRadius: 10, padding: '8px 12px', textAlign: 'center' }}>
                  <div style={{ fontSize: 18, fontWeight: 800, color: k === 'paid' ? '#66BB6A' : '#FFB74D' }}>{v}</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1 }}>{k}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'rgba(212,96,122,0.12)', marginBottom: 20, borderRadius: 2 }} />

        {/* Table */}
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: 950 }}>
            <thead>
              <tr>
                <th>ID</th>
                <th>Type</th>
                <th>Customer</th>
                <th>Phone</th>
                <th>Amount</th>
                <th>Method</th>
                <th>Transaction ID</th>
                <th>Proof</th>
                <th>Pay Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => {
                const ms = methodStyle(b.paymentMethod);
                const ps = psConfig(b.paymentStatus);
                const PsIcon = ps.icon;
                return (
                  <tr key={b._id} style={b.type === 'product' ? { background: 'rgba(212,168,83,0.05)' } : {}}>
                    <td style={{ color: 'var(--accent-rose)', fontWeight: 700 }}>{b.bookingId}</td>
                    <td>
                      {b.type === 'product' ? (
                        <span style={{ fontSize: '0.75rem', background: 'rgba(212,168,83,0.15)', color: '#D4A853', padding: '3px 8px', borderRadius: 4, fontWeight: 700 }}>Product</span>
                      ) : (
                        <span style={{ fontSize: '0.75rem', background: 'rgba(232,160,180,0.15)', color: '#E8A0B4', padding: '3px 8px', borderRadius: 4, fontWeight: 700 }}>Booking</span>
                      )}
                    </td>
                    <td>{b.customerName}</td>
                    <td style={{ fontFamily: 'monospace' }}>{b.phone}</td>
                    <td style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>Rs. {(b.totalAmount || 0).toLocaleString()}</td>
                    <td>
                      <span style={{
                        background: ms.bg, border: `1px solid ${ms.border}`,
                        color: ms.text, borderRadius: 4, padding: '4px 10px',
                        fontSize: '0.83rem', fontWeight: 700,
                      }}>{ms.label}</span>
                    </td>
                    <td>
                      {b.transactionId ? (
                        <span style={{ fontFamily: 'monospace', fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: 0.5 }}>
                          {b.transactionId}
                        </span>
                      ) : (
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>—</span>
                      )}
                    </td>
                    <td>
                      {b.screenshotUrl ? (
                        <img
                          src={b.screenshotUrl}
                          alt="Proof"
                          onClick={() => setImgModal(b.screenshotUrl)}
                          style={{ width: 48, height: 48, objectFit: 'cover', borderRadius: 8, cursor: 'zoom-in', border: '2px solid rgba(102,187,106,0.4)' }}
                        />
                      ) : (
                        <span style={{ fontSize: 11, color: '#EF5350', background: 'rgba(239,83,80,0.08)', border: '1px solid rgba(239,83,80,0.2)', borderRadius: 6, padding: '3px 8px' }}>
                          No proof
                        </span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <PsIcon style={{ color: '#6366f1', fontSize: 13 }} />
                        <select
                          value={b.paymentStatus}
                          onChange={e => handlePaymentStatusChange(b, e.target.value)}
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
                      </div>
                    </td>
                    <td>
                      <button
                        onClick={() => setSelected(b)}
                        style={{ background: 'rgba(201,116,138,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}
                      >
                        <FaEye />
                      </button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                  No online payments found
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Detail Modal ── */}
      <Modal show={!!selected} onHide={() => setSelected(null)} centered size="lg" className="modal-dark">
        <Modal.Header closeButton>
          <Modal.Title style={{ color: 'var(--accent-rose)' }}>
            Payment Details — {selected?.bookingId}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selected && (
            <div>
              {/* Payment Proof (large) */}
              {selected.screenshotUrl && (
                <div style={{ marginBottom: 24 }}>
                  <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>
                    Payment Proof Screenshot
                  </div>
                  <div style={{ position: 'relative', display: 'inline-block' }}>
                    <img
                      src={selected.screenshotUrl}
                      alt="Payment proof"
                      onClick={() => setImgModal(selected.screenshotUrl)}
                      style={{
                        width: '100%', maxHeight: 280, objectFit: 'contain',
                        borderRadius: 14, cursor: 'zoom-in',
                        border: '2px solid rgba(102,187,106,0.3)',
                        background: 'rgba(0,0,0,0.3)',
                      }}
                    />
                    <div style={{
                      position: 'absolute', bottom: 10, right: 10,
                      background: 'rgba(0,0,0,0.6)', color: '#fff',
                      borderRadius: 6, padding: '3px 8px', fontSize: 11,
                    }}>🔍 Click to zoom</div>
                  </div>
                </div>
              )}

              {/* Key Details Grid */}
              <div className="row g-3">
                {[
                  ['Customer', selected.customerName],
                  ['Phone', selected.phone],
                  ['Email', selected.email || '—'],
                  ['Booking Date', selected.bookingDate ? new Date(selected.bookingDate).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '—'],
                  ['Time Slot', selected.timeSlot || '—'],
                  ['Staff', selected.preferredStaffName || 'Any Available'],
                  ['Total Amount', `Rs. ${(selected.totalAmount || 0).toLocaleString()}`],
                  ['Payment Method', selected.paymentMethod],
                ].map(([l, v]) => (
                  <div key={l} className="col-sm-6">
                    <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 10, padding: '12px 14px', border: '1px solid var(--glass-border)' }}>
                      <div style={{ fontSize: 10, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 4 }}>{l}</div>
                      <div style={{ fontWeight: 600, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{v}</div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Transaction ID — prominent */}
              <div style={{
                marginTop: 16, background: 'rgba(212,168,83,0.06)',
                border: '1.5px solid rgba(212,168,83,0.25)', borderRadius: 12, padding: '14px 18px',
              }}>
                <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: '#D4A853', marginBottom: 6 }}>Transaction ID</div>
                <div style={{ fontFamily: 'monospace', fontWeight: 800, fontSize: '1.1rem', color: '#FAF0F5', letterSpacing: 2 }}>
                  {selected.transactionId || <span style={{ color: 'var(--text-muted)', fontFamily: 'var(--font-body)' }}>Not provided</span>}
                </div>
              </div>

              {/* Payment Status Control */}
              <div style={{ marginTop: 20 }}>
                <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 10 }}>Payment Status</div>
                <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                  {['pending', 'paid', 'refunded'].map(s => {
                    const cfg = psConfig(s);
                    const Icon = cfg.icon;
                    const active = selected.paymentStatus === s;
                    return (
                      <button
                        key={s}
                        onClick={() => handlePaymentStatusChange(selected, s)}
                        style={{
                          display: 'flex', alignItems: 'center', gap: 8,
                          background: active ? `${cfg.color}22` : 'var(--glass-bg)',
                          border: `1.5px solid ${active ? cfg.color : 'var(--glass-border)'}`,
                          color: active ? cfg.color : 'var(--text-muted)',
                          borderRadius: 10, padding: '8px 18px',
                          cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem',
                          transition: 'all 0.25s',
                        }}
                      >
                        <Icon style={{ fontSize: 13 }} /> {cfg.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Salon Verification Notice */}
              <div style={{
                marginTop: 20, background: 'rgba(232,160,180,0.05)',
                border: '1px solid rgba(232,160,180,0.15)', borderRadius: 12, padding: '12px 16px',
                display: 'flex', gap: 10, alignItems: 'center',
              }}>
                <span style={{ fontSize: 18 }}>🏪</span>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>
                  <strong style={{ color: 'var(--accent-rose)' }}>In-salon verification:</strong> Ask the customer to show this screen or their payment app receipt matching the Transaction ID above before confirming their booking.
                </div>
              </div>
            </div>
          )}
        </Modal.Body>
      </Modal>

      {/* ── Proof Zoom Modal ── */}
      <Modal show={!!imgModal} onHide={() => setImgModal('')} centered size="xl" className="modal-dark">
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>Payment Proof</Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ textAlign: 'center', padding: 12 }}>
          {imgModal && (
            <img
              src={imgModal}
              alt="Payment proof full"
              style={{ maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', borderRadius: 12 }}
            />
          )}
        </Modal.Body>
      </Modal>
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { FaCheck, FaTimes, FaTruck, FaEye, FaStore } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const getToken = () => localStorage.getItem('financeToken') || localStorage.getItem('adminToken');
const authHeader = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

const STATUS_OPTS = ['pending','confirmed','shipped','ready_pickup','delivered','cancelled'];
const PAY_OPTS    = ['pending','paid','failed'];

const STATUS_LABELS = {
  pending:      { label: 'Pending',      color: '#FFB74D' },
  confirmed:    { label: 'Confirmed',    color: '#42A5F5' },
  shipped:      { label: 'Shipped',      color: '#AB47BC' },
  ready_pickup: { label: 'Ready Pickup', color: '#26A69A' },
  delivered:    { label: 'Delivered',    color: '#66BB6A' },
  cancelled:    { label: 'Cancelled',    color: '#EF5350' },
};

export default function FinanceOrders() {
  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter]       = useState('all');
  const [selected, setSelected]   = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [lastUpdate, setLastUpdate] = useState(null);
  const pollRef = useRef(null);

  const fetchOrders = async (silent = false) => {
    if (!silent) setLoading(true);
    try {
      const params = filter !== 'all' ? { status: filter } : {};
      const res = await API.get('/orders', { ...authHeader(), params });
      setOrders(res.data.data || []);
      setLastUpdate(new Date());
    } catch { if (!silent) toast.error('Failed to load orders'); }
    finally { if (!silent) setLoading(false); }
  };

  // Auto-poll every 15s for live updates
  useEffect(() => {
    fetchOrders();
    pollRef.current = setInterval(() => fetchOrders(true), 15000);
    return () => clearInterval(pollRef.current);
  }, [filter]);

  const updateStatus = async (id, status, paymentStatus) => {
    try {
      await API.put(`/orders/${id}/status`, { status, paymentStatus }, authHeader());
      toast.success('Order updated!');
      fetchOrders();
      if (showModal) setShowModal(false);
    } catch { toast.error('Failed to update order'); }
  };

  const openDetail = (order) => { setSelected(order); setShowModal(true); };

  const tabs = ['all','pending','confirmed','shipped','ready_pickup','delivered','cancelled'];

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm" style={{ background: 'linear-gradient(135deg,#D4A853,#F0C875)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Manage Orders
        </h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {lastUpdate && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              🔄 {lastUpdate.toLocaleTimeString()}
            </span>
          )}
          <button onClick={() => fetchOrders()} className="btn-gold" style={{ padding: '8px 18px', fontSize: '0.85rem' }}>↺ Refresh</button>
        </div>
      </div>

      {/* Info Banner */}
      <div style={{ background: 'rgba(212,168,83,0.08)', border: '1px solid rgba(212,168,83,0.25)', borderRadius: 12, padding: '10px 16px', marginBottom: 16, fontSize: '0.82rem', color: '#D4A853' }}>
        📦 Auto-refreshes every 15s. Customer delivery confirmation appears here in real-time.
      </div>

      {/* Filter Tabs */}
      <div className="glass-card p-3 mb-4" data-aos="fade-up">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setFilter(t)}
              style={{ padding: '6px 14px', borderRadius: 20, border: `1px solid ${filter === t ? '#D4A853' : 'var(--glass-border)'}`, background: filter === t ? 'rgba(212,168,83,0.15)' : 'transparent', color: filter === t ? '#D4A853' : 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer', textTransform: 'capitalize' }}>
              {t === 'ready_pickup' ? 'Ready Pickup' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div className="glass-card p-4" data-aos="fade-up">
        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48 }}>Loading orders…</div>
        ) : (
          <div className="table-responsive">
            <table className="table-dark-custom" style={{ minWidth: 900 }}>
              <thead>
                <tr>
                  <th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th>
                  <th>Delivery</th><th>Payment</th><th>Status</th><th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {orders.map(o => {
                  const st = STATUS_LABELS[o.status] || { label: o.status, color: '#999' };
                  return (
                    <tr key={o._id}>
                      <td style={{ fontFamily: 'monospace', color: '#D4A853', fontWeight: 700 }}>{o.orderId}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{o.customerName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{o.phone}</div>
                      </td>
                      <td style={{ fontSize: '0.82rem' }}>{o.items?.length} item(s)</td>
                      <td style={{ fontWeight: 700, color: '#D4A853' }}>Rs. {o.totalAmount?.toLocaleString()}</td>
                      <td>
                        <span style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: 6, background: o.deliveryType === 'salon_pickup' ? 'rgba(38,166,154,0.12)' : 'rgba(66,165,245,0.12)', color: o.deliveryType === 'salon_pickup' ? '#26A69A' : '#42A5F5', border: `1px solid ${o.deliveryType === 'salon_pickup' ? 'rgba(38,166,154,0.3)' : 'rgba(66,165,245,0.3)'}` }}>
                          {o.deliveryType === 'salon_pickup' ? <><FaStore style={{ marginRight: 4 }} />Pickup</> : <><FaTruck style={{ marginRight: 4 }} />Delivery</>}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.75rem' }}>{o.paymentMethod?.toUpperCase()}</div>
                        <span style={{ fontSize: '0.7rem', padding: '2px 8px', borderRadius: 6, background: o.paymentStatus === 'paid' ? 'rgba(102,187,106,0.12)' : 'rgba(255,183,77,0.12)', color: o.paymentStatus === 'paid' ? '#66BB6A' : '#FFB74D', border: `1px solid ${o.paymentStatus === 'paid' ? 'rgba(102,187,106,0.3)' : 'rgba(255,183,77,0.3)'}` }}>
                          {o.paymentStatus}
                        </span>
                      </td>
                      <td><span style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 20, background: `${st.color}18`, color: st.color, border: `1px solid ${st.color}33`, fontWeight: 600 }}>{st.label}</span></td>
                      <td>
                        <div className="d-flex gap-1">
                          <button onClick={() => openDetail(o)} style={{ background: 'rgba(212,168,83,0.08)', border: 'none', color: '#D4A853', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', fontSize: 13 }} title="View"><FaEye /></button>
                          {o.status !== 'delivered' && o.status !== 'cancelled' && (
                            <button onClick={() => updateStatus(o._id, 'confirmed')} style={{ background: 'rgba(102,187,106,0.08)', border: 'none', color: '#66BB6A', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', fontSize: 13 }} title="Confirm"><FaCheck /></button>
                          )}
                          {o.paymentStatus !== 'paid' && o.status !== 'cancelled' && (
                            <button onClick={() => updateStatus(o._id, o.status, 'paid')} style={{ background: 'rgba(66,165,245,0.08)', border: 'none', color: '#42A5F5', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', fontSize: 12 }} title="Mark Paid">₨</button>
                          )}
                          {o.status !== 'cancelled' && o.status !== 'delivered' && (
                            <button onClick={() => updateStatus(o._id, 'cancelled')} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', fontSize: 13 }} title="Cancel"><FaTimes /></button>
                          )}
                          {/* Customer confirmation status */}
                          {(o.status === 'shipped' || o.status === 'ready_pickup') && !o.customerConfirmedReceived && (
                            <span style={{ fontSize: '0.68rem', padding: '3px 8px', borderRadius: 6, background: 'rgba(255,183,77,0.1)', color: '#FFB74D', border: '1px solid rgba(255,183,77,0.3)' }}>⏳ Awaiting</span>
                          )}
                          {o.customerConfirmedReceived && (
                            <span style={{ fontSize: '0.68rem', padding: '3px 8px', borderRadius: 6, background: 'rgba(102,187,106,0.1)', color: '#66BB6A', border: '1px solid rgba(102,187,106,0.3)' }}>✅ Confirmed</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 && (
                  <tr><td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No orders found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail Modal */}
      {selected && (
        <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark" size="lg">
          <Modal.Header closeButton>
            <Modal.Title style={{ color: '#D4A853' }}>Order: {selected.orderId}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Customer</div>
                <div style={{ fontWeight: 700 }}>{selected.customerName}</div>
                <div style={{ fontSize: '0.85rem' }}>{selected.phone} {selected.email && `· ${selected.email}`}</div>
              </div>
              <div className="col-md-6">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Delivery</div>
                <div style={{ fontWeight: 600 }}>{selected.deliveryType === 'salon_pickup' ? '🏪 Salon Pickup' : `🚚 Online Delivery`}</div>
                {selected.address && <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{selected.address}</div>}
              </div>
            </div>

            {/* Items */}
            <h6 style={{ color: '#D4A853', marginBottom: 8 }}>Items Ordered</h6>
            <div className="table-responsive mb-3">
              <table className="table-dark-custom" style={{ fontSize: '0.85rem' }}>
                <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
                <tbody>
                  {selected.items?.map((item, i) => (
                    <tr key={i}>
                      <td>{item.productName}</td>
                      <td>{item.quantity}</td>
                      <td>Rs. {item.price?.toLocaleString()}</td>
                      <td style={{ fontWeight: 700 }}>Rs. {item.subtotal?.toLocaleString()}</td>
                    </tr>
                  ))}
                  <tr style={{ borderTop: '2px solid rgba(212,168,83,0.2)' }}>
                    <td colSpan={3} style={{ fontWeight: 800, textAlign: 'right' }}>Total</td>
                    <td style={{ fontWeight: 900, color: '#D4A853' }}>Rs. {selected.totalAmount?.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Payment proof */}
            {selected.screenshotUrl && (
              <div className="mb-3">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Payment Screenshot</div>
                <img src={selected.screenshotUrl} alt="payment proof" style={{ maxWidth: '100%', borderRadius: 10, border: '1px solid var(--glass-border)' }} />
              </div>
            )}
            {selected.transactionId && (
              <div style={{ fontSize: '0.85rem' }}>Transaction ID: <strong>{selected.transactionId}</strong></div>
            )}

            {/* Status Update */}
            <div className="row g-2 mt-3">
              <div className="col-md-6">
                <label className="form-label-gold">Update Status</label>
                <select className="form-select form-control-dark" defaultValue={selected.status}
                  onChange={e => updateStatus(selected._id, e.target.value, selected.paymentStatus)}
                  style={{ color: 'var(--text-primary)', background: 'rgba(255,255,255,0.05)' }}>
                  {STATUS_OPTS.map(s => <option key={s} value={s} style={{ background: '#1C0A1A' }}>{STATUS_LABELS[s]?.label || s}</option>)}
                </select>
              </div>
              <div className="col-md-6">
                <label className="form-label-gold">Payment Status</label>
                <select className="form-select form-control-dark" defaultValue={selected.paymentStatus}
                  onChange={e => updateStatus(selected._id, selected.status, e.target.value)}
                  style={{ color: 'var(--text-primary)', background: 'rgba(255,255,255,0.05)' }}>
                  {PAY_OPTS.map(p => <option key={p} value={p} style={{ background: '#1C0A1A' }}>{p.charAt(0).toUpperCase()+p.slice(1)}</option>)}
                </select>
              </div>
            </div>
          </Modal.Body>
        </Modal>
      )}
    </div>
  );
}

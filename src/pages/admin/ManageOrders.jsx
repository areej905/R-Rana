// Admin Orders page — same as FinanceOrders but uses adminToken
import { useState, useEffect, useRef } from 'react';
import { FaCheck, FaTimes, FaTruck, FaEye, FaStore, FaTrash, FaSync } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const getToken = () => localStorage.getItem('adminToken');
const authHeader = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

// Admin can now mark all statuses including 'delivered'
const STATUS_OPTS = ['pending', 'confirmed', 'shipped', 'ready_pickup', 'delivered', 'cancelled'];
const PAY_OPTS = ['pending', 'paid', 'failed'];
const STATUS_LABELS = {
  pending: { label: 'Pending', color: '#FFB74D' },
  confirmed: { label: 'Confirmed', color: '#42A5F5' },
  shipped: { label: 'Shipped', color: '#AB47BC' },
  ready_pickup: { label: 'Ready Pickup', color: '#26A69A' },
  delivered: { label: 'Delivered', color: '#66BB6A' },
  cancelled: { label: 'Cancelled', color: '#EF5350' },
};

export default function ManageOrders() {
  const [orders, setOrders]       = useState([]);
  const [loading, setLoading]     = useState(true);
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState(null);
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
      fetchOrders(true);
      if (showModal) { setSelected(prev => ({ ...prev, status: status || prev.status, paymentStatus: paymentStatus || prev.paymentStatus })); }
    } catch { toast.error('Failed to update'); }
  };

  const approvePayment = async (o) => {
    try {
      await API.put(`/orders/${o._id}/status`, { status: o.status, paymentStatus: 'paid' }, authHeader());
      toast.success(`✅ Payment approved for ${o.orderId}`);
      fetchOrders(true);
      if (showModal) setSelected(prev => ({ ...prev, paymentStatus: 'paid' }));
    } catch { toast.error('Failed to approve payment'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this order?')) return;
    try { await API.delete(`/orders/${id}`, authHeader()); toast.success('Order deleted'); fetchOrders(); }
    catch { toast.error('Failed to delete'); }
  };

  const openDetail = (o) => { setSelected(o); setShowModal(true); };
  const tabs = ['all', 'pending', 'confirmed', 'shipped', 'ready_pickup', 'delivered', 'cancelled'];

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Manage Orders</h2>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          {lastUpdate && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              🔄 Updated {lastUpdate.toLocaleTimeString()}
            </span>
          )}
          <button onClick={() => fetchOrders()} className="btn-outline-gold" style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            <FaSync size={11} /> Refresh
          </button>
        </div>
      </div>

      {/* Info Banner */}
      <div style={{ background: 'rgba(102,187,106,0.08)', border: '1px solid rgba(102,187,106,0.25)', borderRadius: 12, padding: '10px 16px', marginBottom: 16, display: 'flex', alignItems: 'center', gap: 10, fontSize: '0.82rem', color: '#66BB6A' }}>
        ℹ️ <span>Admin can now <strong>Confirm</strong>, mark as <strong>Ready for Shipping / Pickup</strong>, and mark as <strong>Delivered</strong>. Customers can track their order status live using their Order ID.</span>
      </div>

      {/* Filter Tabs */}
      <div className="glass-card p-3 mb-4" data-aos="fade-up">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          {tabs.map(t => (
            <button key={t} onClick={() => setFilter(t)}
              style={{ padding: '6px 14px', borderRadius: 20, border: `1px solid ${filter === t ? 'var(--accent-rose)' : 'var(--glass-border)'}`, background: filter === t ? 'rgba(232,160,180,0.15)' : 'transparent', color: filter === t ? 'var(--accent-rose)' : 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer', textTransform: 'capitalize' }}>
              {t === 'ready_pickup' ? 'Ready Pickup' : t.charAt(0).toUpperCase() + t.slice(1)}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card p-4" data-aos="fade-up">
        {loading ? <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48 }}>Loading…</div> : (
          <div className="table-responsive">
            <table className="table-dark-custom" style={{ minWidth: 1050 }}>
              <thead>
                <tr><th>Order ID</th><th>Customer</th><th>Items</th><th>Total</th><th>Delivery</th><th>Payment</th><th>Proof</th><th>Status</th><th>Date</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {orders.map(o => {
                  const st = STATUS_LABELS[o.status] || { label: o.status, color: '#999' };
                  return (
                    <tr key={o._id}>
                      <td style={{ fontFamily: 'monospace', color: 'var(--accent-rose)', fontWeight: 700 }}>{o.orderId}</td>
                      <td>
                        <div style={{ fontWeight: 600 }}>{o.customerName}</div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{o.phone}</div>
                      </td>
                      <td>{o.items?.length} item(s)</td>
                      <td style={{ fontWeight: 700, color: '#D4A853' }}>Rs. {o.totalAmount?.toLocaleString()}</td>
                      <td>
                        <span style={{ fontSize: '0.75rem', padding: '3px 8px', borderRadius: 6, background: o.deliveryType === 'salon_pickup' ? 'rgba(38,166,154,0.1)' : 'rgba(66,165,245,0.1)', color: o.deliveryType === 'salon_pickup' ? '#26A69A' : '#42A5F5', border: `1px solid ${o.deliveryType === 'salon_pickup' ? 'rgba(38,166,154,0.3)' : 'rgba(66,165,245,0.3)'}` }}>
                          {o.deliveryType === 'salon_pickup' ? '🏪 Pickup' : '🚚 Delivery'}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.75rem' }}>{o.paymentMethod?.toUpperCase()}</div>
                        <span style={{
                          fontSize: '0.7rem', padding: '2px 8px', borderRadius: 6,
                          background: o.paymentStatus === 'paid' ? 'rgba(102,187,106,0.1)' : o.paymentStatus === 'failed' ? 'rgba(239,83,80,0.1)' : 'rgba(255,183,77,0.1)',
                          color: o.paymentStatus === 'paid' ? '#66BB6A' : o.paymentStatus === 'failed' ? '#EF5350' : '#FFB74D'
                        }}>
                          {o.paymentStatus === 'paid' ? '✅ Paid' : o.paymentStatus === 'failed' ? '❌ Failed' : '⏳ Pending'}
                        </span>
                      </td>
                      {/* Payment Proof Thumbnail */}
                      <td>
                        {o.screenshotUrl ? (
                          <img src={o.screenshotUrl} alt="proof"
                            onClick={() => openDetail(o)}
                            style={{ width: 38, height: 38, objectFit: 'cover', borderRadius: 6, border: '1px solid rgba(232,160,180,0.4)', cursor: 'pointer' }}
                            title="Click to view full proof" />
                        ) : (
                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>—</span>
                        )}
                      </td>
                      <td><span style={{ fontSize: '0.78rem', padding: '4px 10px', borderRadius: 20, background: `${st.color}18`, color: st.color, border: `1px solid ${st.color}33`, fontWeight: 600 }}>{st.label}</span></td>
                      <td style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>{new Date(o.createdAt).toLocaleDateString()}</td>
                      <td>
                        <div className="d-flex gap-1" style={{ flexWrap: 'wrap' }}>
                          <button onClick={() => openDetail(o)} style={{ background: 'rgba(232,160,180,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '5px 8px', cursor: 'pointer' }} title="View Details"><FaEye /></button>

                          {/* ── Approve Payment ── */}
                          {o.paymentStatus === 'pending' && o.paymentMethod !== 'cod' && (
                            <button onClick={() => approvePayment(o)}
                              style={{ background: 'rgba(102,187,106,0.15)', border: '1px solid rgba(102,187,106,0.4)', color: '#66BB6A', borderRadius: 8, padding: '5px 9px', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}
                              title="Approve online payment">
                              💳 Approve Pay
                            </button>
                          )}
                          {o.paymentStatus === 'pending' && o.paymentMethod === 'cod' && (
                            <button onClick={() => approvePayment(o)}
                              style={{ background: 'rgba(212,168,83,0.15)', border: '1px solid rgba(212,168,83,0.4)', color: '#D4A853', borderRadius: 8, padding: '5px 9px', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }}
                              title="Mark COD as collected">
                              💵 Mark Paid
                            </button>
                          )}

                          {o.status !== 'delivered' && o.status !== 'cancelled' && (
                            <button onClick={() => updateStatus(o._id, 'confirmed', o.paymentStatus)} style={{ background: 'rgba(102,187,106,0.08)', border: 'none', color: '#66BB6A', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 4 }} title="Confirm Order">
                              <FaCheck size={11} /> Confirm
                            </button>
                          )}
                          {o.status !== 'delivered' && o.status !== 'cancelled' && (
                            <button onClick={() => updateStatus(o._id, o.deliveryType === 'salon_pickup' ? 'ready_pickup' : 'shipped', o.paymentStatus)} style={{ background: 'rgba(171,71,188,0.08)', border: 'none', color: '#AB47BC', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', fontSize: '0.72rem', display: 'flex', alignItems: 'center', gap: 4 }} title={o.deliveryType === 'salon_pickup' ? 'Mark Ready for Pickup' : 'Mark as Shipped'}>
                              {o.deliveryType === 'salon_pickup' ? <><FaStore size={11} /> Ready</> : <><FaTruck size={11} /> Ship</>}
                            </button>
                          )}
                          {(o.status === 'shipped' || o.status === 'ready_pickup') && (
                            <button onClick={() => updateStatus(o._id, 'delivered', o.paymentStatus)} style={{ background: 'rgba(102,187,106,0.15)', border: '1px solid rgba(102,187,106,0.35)', color: '#66BB6A', borderRadius: 8, padding: '5px 8px', cursor: 'pointer', fontSize: '0.72rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }} title="Mark as Delivered">
                              🎁 Delivered
                            </button>
                          )}
                          <button onClick={() => handleDelete(o._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '5px 8px', cursor: 'pointer' }} title="Delete Order"><FaTrash /></button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 && <tr><td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No orders found</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detail Modal */}
      {selected && (
        <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark" size="lg">
          <Modal.Header closeButton><Modal.Title>Order: {selected.orderId}</Modal.Title></Modal.Header>
          <Modal.Body>
            <div className="row g-3 mb-3">
              <div className="col-md-6">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Customer</div>
                <div style={{ fontWeight: 700 }}>{selected.customerName}</div>
                <div style={{ fontSize: '0.85rem' }}>{selected.phone}</div>
              </div>
              <div className="col-md-6">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Delivery</div>
                <div style={{ fontWeight: 600 }}>{selected.deliveryType === 'salon_pickup' ? '🏪 Salon Pickup' : '🚚 Online Delivery'}</div>
                {selected.address && <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{selected.address}</div>}
              </div>
            </div>
            <div className="table-responsive mb-3">
              <table className="table-dark-custom" style={{ fontSize: '0.85rem' }}>
                <thead><tr><th>Product</th><th>Qty</th><th>Price</th><th>Subtotal</th></tr></thead>
                <tbody>
                  {selected.items?.map((item, i) => (
                    <tr key={i}><td>{item.productName}</td><td>{item.quantity}</td><td>Rs. {item.price?.toLocaleString()}</td><td style={{ fontWeight: 700 }}>Rs. {item.subtotal?.toLocaleString()}</td></tr>
                  ))}
                  <tr style={{ borderTop: '2px solid rgba(232,160,180,0.2)' }}>
                    <td colSpan={3} style={{ fontWeight: 800, textAlign: 'right' }}>Total</td>
                    <td style={{ fontWeight: 900, color: '#D4A853' }}>Rs. {selected.totalAmount?.toLocaleString()}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            {/* Payment Proof */}
            {selected.screenshotUrl && (
              <div className="mb-3">
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 6 }}>💳 Payment Screenshot</div>
                <img src={selected.screenshotUrl} alt="proof" style={{ maxWidth: '100%', borderRadius: 10, border: '1px solid var(--glass-border)' }} />
                {selected.transactionId && (
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 6 }}>Transaction ID: <strong style={{ color: 'var(--text-primary)' }}>{selected.transactionId}</strong></div>
                )}
              </div>
            )}

            {/* Payment Approval Banner */}
            {selected.paymentStatus === 'pending' && (
              <div style={{ marginBottom: 16, padding: '12px 16px', borderRadius: 12, background: 'rgba(255,183,77,0.08)', border: '1px solid rgba(255,183,77,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 700, color: '#FFB74D', fontSize: '0.88rem' }}>⏳ Payment Pending</div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Method: <strong>{selected.paymentMethod?.toUpperCase()}</strong> — Rs. {selected.totalAmount?.toLocaleString()}</div>
                </div>
                <button onClick={() => approvePayment(selected)}
                  style={{ background: 'linear-gradient(135deg,#66BB6A,#43A047)', border: 'none', color: '#fff', borderRadius: 10, padding: '8px 20px', cursor: 'pointer', fontWeight: 700, fontSize: '0.88rem' }}>
                  ✅ Approve Payment
                </button>
              </div>
            )}
            {selected.paymentStatus === 'paid' && (
              <div style={{ marginBottom: 16, padding: '10px 16px', borderRadius: 12, background: 'rgba(102,187,106,0.08)', border: '1px solid rgba(102,187,106,0.25)', fontSize: '0.85rem', color: '#66BB6A', fontWeight: 700 }}>
                ✅ Payment Approved — Rs. {selected.totalAmount?.toLocaleString()}
              </div>
            )}

            <div className="row g-2 mt-2">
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
                  {PAY_OPTS.map(p => <option key={p} value={p} style={{ background: '#1C0A1A' }}>{p.charAt(0).toUpperCase() + p.slice(1)}</option>)}
                </select>
              </div>
            </div>
          </Modal.Body>
        </Modal>
      )}
    </div>
  );
}

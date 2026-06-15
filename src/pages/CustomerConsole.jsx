import { useState, useEffect, useCallback, useRef } from 'react';
import { FaStar, FaBoxOpen, FaCheckCircle, FaSignOutAlt, FaUser, FaCopy, FaMotorcycle, FaEnvelope, FaCalendarCheck, FaComment } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { getCached, setCached } from '../utils/dataCache';
import ReceiptDocument from '../components/ReceiptDocument';

const API_BASE   = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const getCustomer  = () => { try { return JSON.parse(localStorage.getItem('customerUser') || 'null'); } catch { return null; } };
const getToken     = () => localStorage.getItem('customerToken') || '';
const authHeader   = () => ({ Authorization: `Bearer ${getToken()}` });

const STATUS_COLORS = {
  pending: '#FFB74D', confirmed: '#42A5F5', shipped: '#AB47BC',
  ready_pickup: '#26A69A', delivered: '#66BB6A', cancelled: '#EF5350',
};
const STATUS_LABELS = {
  pending: 'Pending', confirmed: 'Confirmed', shipped: 'Shipped',
  ready_pickup: 'Ready for Pickup', delivered: 'Delivered', cancelled: 'Cancelled',
};

// ── Star Rating Component ──────────────────────────────────────────────────────
function StarRating({ value, onChange }) {
  const [hovered, setHovered] = useState(0);
  return (
    <div style={{ display: 'flex', gap: 4 }}>
      {[1,2,3,4,5].map(n => (
        <FaStar key={n} size={22}
          style={{ 
            cursor: 'pointer', 
            color: (hovered || value) >= n ? '#D4A853' : 'rgba(0,0,0,0.25)', 
            transition: 'all 0.15s',
            filter: (hovered || value) >= n ? 'drop-shadow(0px 2px 4px rgba(212,168,83,0.3))' : 'none'
          }}
          onMouseEnter={() => setHovered(n)} onMouseLeave={() => setHovered(0)}
          onClick={() => onChange(n)}
        />
      ))}
    </div>
  );
}

// ── Product Review Modal (after receiving order) ────────────────────────────
function ReviewModal({ order, onClose, onDone }) {
  const [reviews, setReviews] = useState(
    (order.items || []).map(i => ({ targetId: i.product, targetName: i.productName, rating: 0, comment: '' }))
  );
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const valid = reviews.filter(r => r.rating > 0);
    if (!valid.length) return toast.warn('Please give at least one rating');
    setSubmitting(true);
    try {
      await Promise.all(valid.map(r =>
        fetch(`${API_BASE}/api/customer/reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify({ targetType: 'product', ...r, orderId: order.orderId }),
        })
      ));
      toast.success('Reviews submitted! Thank you 🙏');
      onDone(); onClose();
    } catch { toast.error('Failed to submit reviews'); }
    finally { setSubmitting(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--glass-border)', borderRadius: 20, padding: 28, maxWidth: 480, width: '100%', maxHeight: '80vh', overflowY: 'auto' }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>Rate Your Products ⭐</h3>
        {reviews.map((r, i) => (
          <div key={i} style={{ marginBottom: 20, padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
            <div style={{ fontWeight: 700, marginBottom: 8 }}>{r.targetName}</div>
            <StarRating value={r.rating} onChange={v => setReviews(prev => prev.map((x,j) => j===i ? { ...x, rating: v } : x))} />
            <textarea className="form-control form-control-dark" style={{ marginTop: 10, fontSize: '0.85rem' }} rows={2}
              placeholder="Share your experience (optional)..."
              value={r.comment}
              onChange={e => setReviews(prev => prev.map((x,j) => j===i ? { ...x, comment: e.target.value } : x))}
            />
          </div>
        ))}
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button onClick={onClose} className="btn-outline-gold" style={{ flex: 1, fontWeight: 700 }}>Skip</button>
          <button onClick={handleSubmit} disabled={submitting} className="btn-gold" style={{ flex: 2, fontWeight: 800 }}>
            {submitting ? 'Submitting…' : 'Submit Reviews'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Service / Booking Review Modal ─────────────────────────────────────────────
function ServiceReviewModal({ booking, onClose, onDone }) {
  const services = [
    ...(booking.selectedServices || []).map(s => ({ targetId: s._id || s, targetName: s.name || 'Service', type: 'service' })),
    ...(booking.dealsApplied    || []).map(d => ({ targetId: d._id || d, targetName: d.title || 'Deal',    type: 'service' })),
  ];
  const [reviews,    setReviews]    = useState(services.map(s => ({ ...s, rating: 0, comment: '' })));
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    const valid = reviews.filter(r => r.rating > 0);
    if (!valid.length) return toast.warn('Please give at least one rating');
    setSubmitting(true);
    try {
      await Promise.all(valid.map(r =>
        fetch(`${API_BASE}/api/customer/reviews`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeader() },
          body: JSON.stringify({
            targetType: 'service',
            targetId:   r.targetId,
            targetName: r.targetName,
            rating:     r.rating,
            comment:    r.comment,
            bookingId:  booking.bookingId,
          }),
        })
      ));
      toast.success('Feedback submitted! Admin will review it soon 🙏');
      onDone(); onClose();
    } catch { toast.error('Failed to submit feedback'); }
    finally { setSubmitting(false); }
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(0,0,0,0.75)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20 }}>
      <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--glass-border)', borderRadius: 20, padding: 28, maxWidth: 480, width: '100%', maxHeight: '80vh', overflowY: 'auto' }}>
        <h3 style={{ fontFamily: 'var(--font-heading)', color: '#D4A853', marginBottom: 6 }}>Rate Your Salon Visit 💛</h3>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 20 }}>
          Booking #{booking.bookingId} · Your feedback helps us improve!
        </p>
        {reviews.length === 0 ? (
          <p style={{ color: 'var(--text-muted)' }}>No services found in this booking.</p>
        ) : reviews.map((r, i) => (
          <div key={i} style={{ marginBottom: 20, padding: 16, background: 'rgba(255,255,255,0.03)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
            <div style={{ fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>💅 {r.targetName}</div>
            <StarRating value={r.rating} onChange={v => setReviews(prev => prev.map((x,j) => j===i ? { ...x, rating: v } : x))} />
            <textarea className="form-control form-control-dark" style={{ marginTop: 10, fontSize: '0.85rem' }} rows={2}
              placeholder="How was your experience? (optional)..."
              value={r.comment}
              onChange={e => setReviews(prev => prev.map((x,j) => j===i ? { ...x, comment: e.target.value } : x))}
            />
          </div>
        ))}
        <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
          <button onClick={onClose} className="btn-outline-gold" style={{ flex: 1, fontWeight: 700 }}>Skip</button>
          <button onClick={handleSubmit} disabled={submitting}
            style={{ flex: 2, padding: '12px', background: 'linear-gradient(135deg,#D4A853,#C4893A)', border: 'none', color: '#fff', borderRadius: 12, fontWeight: 800, fontSize: '0.9rem', cursor: submitting ? 'not-allowed' : 'pointer' }}>
            {submitting ? 'Submitting…' : '⭐ Submit Feedback'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Login Form ─────────────────────────────────────────────────────────────────
function LoginForm({ onLogin }) {
  const [name,    setName]    = useState('');
  const [email,   setEmail]   = useState('');
  const [loading, setLoading] = useState(false);
  const [isNew,   setIsNew]   = useState(false); // shows name field only for new users

  useEffect(() => { window.scrollTo(0, 0); }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email.trim()) return toast.warn('Enter your email address');
    if (isNew && !name.trim()) return toast.warn('Enter your name');
    setLoading(true);
    try {
      const res  = await fetch(`${API_BASE}/api/customer/auth/email`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: name.trim(), email: email.trim().toLowerCase() }),
      });
      const json = await res.json();
      if (!json.success) {
        // If first time and name missing, prompt for name
        if (json.message?.includes('Name is required')) { setIsNew(true); setLoading(false); return; }
        throw new Error(json.message);
      }
      localStorage.setItem('customerToken', json.token);
      localStorage.setItem('customerUser',  JSON.stringify(json.customer));
      onLogin(json.customer);
      toast.success(`Welcome, ${json.customer.name}! 🎉`);
    } catch (err) {
      toast.error(err.message || 'Login failed');
    } finally { setLoading(false); }
  };

  return (
    <div style={{ minHeight: '100vh', paddingTop: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '100px 20px 60px' }}>
      <div style={{ maxWidth: 420, width: '100%', textAlign: 'center' }} data-aos="zoom-in">

        {/* Icon */}
        <div style={{ fontSize: '3.5rem', marginBottom: 16 }}>💄</div>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.8rem,4vw,2.4rem)', background: 'var(--gradient-heading)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 8 }}>
          My Account
        </h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: 32, fontSize: '0.95rem' }}>
          Login to track orders & purchase products
        </p>

        <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 20, padding: '32px 28px' }}>

          <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* Name field — shown on first login or when server asks */}
            {isNew && (
              <div>
                <label style={{ display: 'block', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 6, fontWeight: 600 }}>
                  Your Name *
                </label>
                <input
                  type="text"
                  className="form-control form-control-dark"
                  placeholder="e.g. Sara Ahmed"
                  value={name}
                  onChange={e => setName(e.target.value)}
                  autoFocus
                />
              </div>
            )}

            <div>
              <label style={{ display: 'block', textAlign: 'left', color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 6, fontWeight: 600 }}>
                {isNew ? 'Your Gmail Address *' : 'Enter your Gmail to continue'}
              </label>
              <div style={{ position: 'relative' }}>
                <FaEnvelope style={{ position: 'absolute', left: 14, top: '50%', transform: 'translateY(-50%)', color: 'var(--accent-rose)', fontSize: '0.9rem' }} />
                <input
                  type="email"
                  className="form-control form-control-dark"
                  style={{ paddingLeft: 38 }}
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  autoFocus={!isNew}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              style={{
                width: '100%', padding: '13px',
                background: 'linear-gradient(135deg,#E8A0B4,#C4748A)',
                border: 'none', color: '#fff', borderRadius: 12,
                fontWeight: 800, fontSize: '1rem', cursor: loading ? 'not-allowed' : 'pointer',
                opacity: loading ? 0.75 : 1, marginTop: 4,
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
              }}
            >
              {loading ? 'Please wait…' : (isNew ? '✅ Create Account & Login' : '🔑 Login / Sign Up')}
            </button>
          </form>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 20, lineHeight: 1.6 }}>
            {isNew
              ? 'First time? Enter your name + email to create a free account.'
              : 'New customer? Just enter your email — we\'ll set up your account instantly!'}
          </p>
        </div>
      </div>
    </div>
  );
}

// ── Main Console ───────────────────────────────────────────────────────────────
export default function CustomerConsole() {
  const [customer,       setCustomer]       = useState(getCustomer);
  const [orders,         setOrders]         = useState(() => getCached('myOrders') || []);
  const [bookings,       setBookings]       = useState(() => getCached('myBookings') || []);
  const [activeTab,      setActiveTab]      = useState('orders');
  const [loading,        setLoading]        = useState(false);
  const [reviewOrder,    setReviewOrder]    = useState(null);
  const [bookingReview,  setBookingReview]  = useState(null);
  const [viewReceipt,    setViewReceipt]    = useState(null);
  const [lastUpdate,     setLastUpdate]     = useState(null);
  const pollRef = useRef(null);

  useEffect(() => { window.scrollTo(0, 0); }, []);

  const fetchData = useCallback(async (silent = false) => {
    if (!getToken()) return;
    if (!silent) setLoading(true);
    try {
      const [oRes, bRes] = await Promise.all([
        fetch(`${API_BASE}/api/customer/orders`, { headers: authHeader() }),
        fetch(`${API_BASE}/api/customer/bookings`, { headers: authHeader() })
      ]);
      const oJson = await oRes.json();
      const bJson = await bRes.json();
      setOrders(oJson.data || []);
      setBookings(bJson.data || []);
      setCached('myOrders', oJson.data || []);
      setCached('myBookings', bJson.data || []);
      setLastUpdate(new Date());
    } catch { if (!silent) toast.error('Failed to load data'); }
    finally { if (!silent) setLoading(false); }
  }, []);

  // Initial load + auto-poll every 20s for live status updates
  useEffect(() => {
    if (customer) {
      fetchData();
      pollRef.current = setInterval(() => fetchData(true), 20000);
    }
    return () => clearInterval(pollRef.current);
  }, [customer, fetchData]);

  // ── Auto-logout after 5 minutes of inactivity ──────────────────
  useEffect(() => {
    if (!customer) return;
    const TIMEOUT_MS = 5 * 60 * 1000; // 5 minutes
    let timer;

    const resetTimer = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        localStorage.removeItem('customerToken');
        localStorage.removeItem('customerUser');
        setCustomer(null);
        setOrders([]);
        setBookings([]);
        toast.warn('⏰ Session expired — you have been logged out after 5 minutes of inactivity.');
      }, TIMEOUT_MS);
    };

    const events = ['mousemove', 'keydown', 'click', 'scroll', 'touchstart'];
    events.forEach(e => window.addEventListener(e, resetTimer, { passive: true }));
    resetTimer(); // start the initial timer

    return () => {
      clearTimeout(timer);
      events.forEach(e => window.removeEventListener(e, resetTimer));
    };
  }, [customer]);

  const handleLogout = () => {
    localStorage.removeItem('customerToken');
    localStorage.removeItem('customerUser');
    setCustomer(null); setOrders([]);
    toast.info('Logged out');
  };

  const markReceived = async (order) => {
    // Kept for internal use but button removed - admin marks delivered
    try {
      await fetch(`${API_BASE}/api/customer/orders/${order.orderId}/received`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', ...authHeader() },
      });
      await fetchData();
      setReviewOrder(order);
    } catch (err) { console.error(err); }
  };

  const copyId = (id) => { navigator.clipboard.writeText(id); toast.success('Copied!', { autoClose: 1000 }); };

  const mapToReceipt = (item, type) => {
    if (type === 'order') {
      return {
        id: item.orderId,
        type: 'order',
        customerName: customer.name,
        phone: customer.phone || item.phone || '',
        totalAmount: item.totalAmount,
        paymentMethod: item.paymentMethod,
        date: item.createdAt,
        updatedAt: item.updatedAt,
        items: item.items.map(i => ({ name: i.productName, price: i.price, quantity: i.quantity }))
      };
    } else {
      return {
        id: item.bookingId,
        type: 'booking',
        customerName: customer.name,
        phone: customer.phone || item.phone || '',
        totalAmount: item.totalAmount,
        paymentMethod: item.paymentMethod,
        date: item.bookingDate,
        updatedAt: item.updatedAt,
        items: item.selectedServices.map(s => ({ name: s.name, price: s.price, quantity: 1 })).concat(
               (item.dealsApplied || []).map(d => ({ name: d.title, price: d.price, quantity: 1 }))
        )
      };
    }
  };

  // ── Not logged in ──
  if (!customer) return <LoginForm onLogin={(c) => setCustomer(c)} />;

  // ── Logged-in console ──
  return (
    <div style={{ minHeight: '100vh', paddingTop: 90, paddingBottom: 80 }}>
      {reviewOrder && (
        <ReviewModal order={reviewOrder} onClose={() => setReviewOrder(null)} onDone={() => fetchData()} />
      )}
      {bookingReview && (
        <ServiceReviewModal booking={bookingReview} onClose={() => setBookingReview(null)} onDone={() => fetchData()} />
      )}
      {viewReceipt && (
        <ReceiptDocument data={viewReceipt} onClose={() => setViewReceipt(null)} />
      )}

      <div style={{ maxWidth: 860, margin: '0 auto', padding: '0 20px' }}>

        {/* Profile card */}
        <div data-aos="fade-down" style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 20, padding: '22px 28px', marginBottom: 28, display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap' }}>
          <div style={{ width: 54, height: 54, borderRadius: '50%', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900, fontSize: '1.3rem', color: '#fff', flexShrink: 0 }}>
            {customer.name?.[0]?.toUpperCase() || <FaUser />}
          </div>
          <div style={{ flex: 1 }}>
            <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', fontWeight: 700 }}>{customer.name}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>@{customer.username} · {customer.email}</div>
            <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 2 }}>
              Member since {new Date(customer.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' })}
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
            {/* Live indicator */}
            <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#66BB6A', display: 'inline-block', boxShadow: '0 0 6px #66BB6A', animation: 'livePulse 2s ease-in-out infinite' }} />
              Live {lastUpdate ? lastUpdate.toLocaleTimeString() : ''}
            </span>
            <button onClick={handleLogout}
              style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '9px 16px', background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)', color: '#EF5350', borderRadius: 10, cursor: 'pointer', fontWeight: 700, fontSize: '0.85rem' }}>
              <FaSignOutAlt /> Logout
            </button>
          </div>
          <style>{`@keyframes livePulse{0%,100%{opacity:1;transform:scale(1)}50%{opacity:0.4;transform:scale(0.85)}}`}</style>
        </div>

        {/* Tabs */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 24, borderBottom: '1px solid var(--glass-border)' }}>
          <button onClick={() => setActiveTab('orders')}
            style={{ padding: '12px 24px', background: 'none', border: 'none', color: activeTab === 'orders' ? 'var(--accent-rose)' : 'var(--text-muted)', borderBottom: `3px solid ${activeTab === 'orders' ? 'var(--accent-rose)' : 'transparent'}`, fontWeight: 900, fontSize: '1.2rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s' }}>
            <FaBoxOpen /> My Orders
          </button>
          <button onClick={() => setActiveTab('bookings')}
            style={{ padding: '12px 24px', background: 'none', border: 'none', color: activeTab === 'bookings' ? '#D4A853' : 'var(--text-muted)', borderBottom: `3px solid ${activeTab === 'bookings' ? '#D4A853' : 'transparent'}`, fontWeight: 900, fontSize: '1.2rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s' }}>
            <FaCalendarCheck /> My Bookings
          </button>
        </div>

        {loading ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48 }}>Loading data…</div>
        ) : activeTab === 'orders' ? (
          orders.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 20 }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>🛍️</div>
              <p style={{ color: 'var(--text-muted)' }}>No orders yet. <a href="/shop" style={{ color: 'var(--accent-rose)' }}>Shop now!</a></p>
            </div>
          ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            {orders.map(order => {
              const color = STATUS_COLORS[order.status] || '#999';
              return (
                <div key={order._id} data-aos="fade-up" style={{ background: 'var(--glass-bg)', border: `1px solid ${color}33`, borderLeft: `4px solid ${color}`, borderRadius: 16, padding: '20px 22px' }}>

                  {/* Header */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: '1.05rem', color }}>{order.orderId}</span>
                        <button onClick={() => copyId(order.orderId)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}><FaCopy size={12} /></button>
                      </div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {new Date(order.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' })}
                        {' · '}{order.deliveryType === 'salon_pickup' ? '🏪 Salon Pickup' : '🚚 Home Delivery'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span style={{ padding: '5px 14px', borderRadius: 20, background: `rgba(255,255,255,0.05)`, color: 'var(--text-primary)', border: `1px solid rgba(255,255,255,0.1)`, fontWeight: 700, fontSize: '0.82rem', height: 'fit-content' }}>
                        Pay: {order.paymentStatus ? order.paymentStatus.charAt(0).toUpperCase() + order.paymentStatus.slice(1) : 'Pending'}
                      </span>
                      <span style={{ padding: '5px 14px', borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}33`, fontWeight: 700, fontSize: '0.82rem', height: 'fit-content' }}>
                        {STATUS_LABELS[order.status] || order.status}
                      </span>
                    </div>
                  </div>

                  {/* Items */}
                  <div style={{ marginBottom: 14 }}>
                    {order.items?.map((item, i) => (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                        <span>{item.productName} × {item.quantity}</span>
                        <span style={{ fontWeight: 600 }}>Rs. {item.subtotal?.toLocaleString()}</span>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontWeight: 800 }}>
                      <span>Total</span>
                      <span style={{ color: '#D4A853' }}>Rs. {order.totalAmount?.toLocaleString()}</span>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
                    {/* Delivered: show review button + confirmed badge */}
                    {order.status === 'delivered' && (
                      <>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#66BB6A', fontWeight: 700, fontSize: '0.85rem',
                          background: 'rgba(102,187,106,0.08)', border: '1px solid rgba(102,187,106,0.25)', borderRadius: 10, padding: '8px 14px' }}>
                          <FaCheckCircle /> Delivered ✅
                        </div>
                        <button onClick={() => setReviewOrder(order)}
                          style={{ padding: '10px 18px', background: 'rgba(212,168,83,0.1)', border: '1px solid rgba(212,168,83,0.3)', color: '#D4A853', borderRadius: 12, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                          <FaStar /> Leave Review
                        </button>
                      </>
                    )}
                    {order.paymentStatus === 'paid' && order.status === 'delivered' && (
                      <button onClick={() => setViewReceipt(mapToReceipt(order, 'order'))}
                        style={{ padding: '10px 18px', background: 'rgba(102,187,106,0.1)', border: '1px solid rgba(102,187,106,0.3)', color: '#66BB6A', borderRadius: 12, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                        📄 Download Receipt
                      </button>
                    )}
                    {/* Not delivered & not cancelled: show track button */}
                    {order.status !== 'delivered' && order.status !== 'cancelled' && (
                      <a href="/track-order"
                        onClick={() => localStorage.setItem('trackOrderId', order.orderId)}
                        style={{ padding: '10px 18px', background: 'rgba(66,165,245,0.1)', border: '1px solid rgba(66,165,245,0.3)', color: '#42A5F5', borderRadius: 12, fontWeight: 700, fontSize: '0.85rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FaMotorcycle /> Track Order
                      </a>
                    )}
                    {/* Cancelled */}
                    {order.status === 'cancelled' && (
                      <div style={{ color: '#EF5350', fontWeight: 700, fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                        ❌ Order Cancelled
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          )
        ) : (
          /* Bookings Tab */
          bookings.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '60px 20px', background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 20 }}>
              <div style={{ fontSize: '3rem', marginBottom: 12 }}>🗓️</div>
              <p style={{ color: 'var(--text-muted)' }}>No bookings yet. <a href="/booking" style={{ color: '#D4A853' }}>Book an appointment!</a></p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              {bookings.map(b => {
                const bColors = {
                  pending: '#FFB74D', confirmed: '#42A5F5', 'in-progress': '#AB47BC',
                  completed: '#66BB6A', cancelled: '#EF5350', 'no-show': '#9E9E9E'
                };
                const color = bColors[b.status] || '#999';
                const sLabels = {
                  pending: 'Pending', confirmed: 'Confirmed', 'in-progress': 'In Progress',
                  completed: 'Completed', cancelled: 'Cancelled', 'no-show': 'No Show'
                };
                return (
                  <div key={b._id} data-aos="fade-up" style={{ background: 'var(--glass-bg)', border: `1px solid ${color}33`, borderLeft: `4px solid ${color}`, borderRadius: 16, padding: '20px 22px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span style={{ fontFamily: 'monospace', fontWeight: 900, fontSize: '1.05rem', color }}>{b.bookingId}</span>
                          <button onClick={() => copyId(b.bookingId)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 0 }}><FaCopy size={12} /></button>
                        </div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4, display: 'flex', gap: 12 }}>
                          <span>📅 {new Date(b.bookingDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}</span>
                          <span>⏰ {b.timeSlot}</span>
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 8 }}>
                        <span style={{ padding: '5px 14px', borderRadius: 20, background: `rgba(255,255,255,0.05)`, color: 'var(--text-primary)', border: `1px solid rgba(255,255,255,0.1)`, fontWeight: 700, fontSize: '0.82rem', height: 'fit-content' }}>
                          Pay: {b.paymentStatus ? b.paymentStatus.charAt(0).toUpperCase() + b.paymentStatus.slice(1) : 'Pending'}
                        </span>
                        <span style={{ padding: '5px 14px', borderRadius: 20, background: `${color}18`, color, border: `1px solid ${color}33`, fontWeight: 700, fontSize: '0.82rem', height: 'fit-content' }}>
                          {sLabels[b.status] || b.status}
                        </span>
                      </div>
                    </div>

                    <div style={{ marginBottom: 14 }}>
                      {b.selectedServices?.map((s, i) => (
                        <div key={`s-${i}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          <span>{s.name} (Service)</span>
                          <span style={{ fontWeight: 600 }}>Rs. {s.price?.toLocaleString()}</span>
                        </div>
                      ))}
                      {b.dealsApplied?.map((d, i) => (
                        <div key={`d-${i}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', padding: '4px 0', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                          <span>{d.title} (Deal)</span>
                          <span style={{ fontWeight: 600 }}>Rs. {d.price?.toLocaleString()}</span>
                        </div>
                      ))}
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontWeight: 800 }}>
                        <span>Total ({b.paymentMethod?.toUpperCase()})</span>
                        <span style={{ color: '#D4A853' }}>Rs. {b.totalAmount?.toLocaleString()}</span>
                      </div>
                    </div>

                    {/* Feedback button for completed bookings */}
                    {b.status === 'completed' && (
                      <div style={{ display: 'flex', gap: 10 }}>
                        <button
                          onClick={() => setBookingReview(b)}
                          style={{ padding: '10px 20px', background: 'linear-gradient(135deg,rgba(212,168,83,0.15),rgba(196,137,58,0.1))', border: '1px solid rgba(212,168,83,0.4)', color: '#D4A853', borderRadius: 12, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, transition: 'all 0.2s' }}
                          onMouseEnter={e => { e.currentTarget.style.background = 'rgba(212,168,83,0.2)'; e.currentTarget.style.transform = 'translateY(-1px)'; }}
                          onMouseLeave={e => { e.currentTarget.style.background = 'linear-gradient(135deg,rgba(212,168,83,0.15),rgba(196,137,58,0.1))'; e.currentTarget.style.transform = 'translateY(0)'; }}
                        >
                          <FaComment /> Leave Feedback ⭐
                        </button>
                        {b.paymentStatus === 'paid' && (
                          <button onClick={() => setViewReceipt(mapToReceipt(b, 'booking'))}
                            style={{ padding: '10px 18px', background: 'rgba(102,187,106,0.1)', border: '1px solid rgba(102,187,106,0.3)', color: '#66BB6A', borderRadius: 12, fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
                            📄 Receipt
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )
        )}
      </div>
    </div>
  );
}

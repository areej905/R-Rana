import { useState, useEffect, useRef } from 'react';
import { FaSearch, FaDownload } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../utils/api';
import { downloadReceiptPDF } from '../utils/receiptUtils';

const ORDER_STATUS = {
  pending:      { step: 0, label: 'Order Placed',    icon: '📋', color: '#FFB74D' },
  confirmed:    { step: 1, label: 'Confirmed',       icon: '✅', color: '#42A5F5' },
  shipped:      { step: 2, label: 'Shipped',         icon: '🚚', color: '#AB47BC' },
  ready_pickup: { step: 2, label: 'Ready for Pickup',icon: '📍', color: '#26A69A' },
  delivered:    { step: 3, label: 'Delivered',       icon: '🎉', color: '#66BB6A' },
  cancelled:    { step: -1, label: 'Cancelled',      icon: '❌', color: '#EF5350' },
};

const BOOKING_STATUS = {
  pending:       { step: 0, label: 'Booking Placed', icon: '📅', color: '#FFB74D' },
  confirmed:     { step: 1, label: 'Confirmed',      icon: '✅', color: '#42A5F5' },
  'in-progress': { step: 2, label: 'In Progress',    icon: '✂️', color: '#AB47BC' },
  completed:     { step: 3, label: 'Completed',      icon: '🎉', color: '#66BB6A' },
  cancelled:     { step: -1, label: 'Cancelled',     icon: '❌', color: '#EF5350' },
  'no-show':     { step: -1, label: 'No Show',       icon: '👻', color: '#9E9E9E' },
};

export default function TrackOrder() {
  const [inputId, setInputId]   = useState('');
  const [data, setData]         = useState(null);
  const [type, setType]         = useState(null); // 'order' or 'booking'
  const [loading, setLoading]   = useState(false);
  const [notFound, setNotFound] = useState(false);
  const pollRef = useRef(null);

  useEffect(() => {
    const saved = localStorage.getItem('recentTrackId');
    if (saved) setInputId(saved);
  }, []);

  const fetchData = async (id, silent = false) => {
    if (!silent) setLoading(true);
    setNotFound(false);
    try {
      // Try Order first
      const res = await API.get(`/orders/track/${id}`);
      setData(res.data.data);
      setType('order');
    } catch (err) {
      try {
        // Try Booking second
        const res = await API.get(`/bookings/track/${id}`);
        setData(res.data.data);
        setType('booking');
      } catch (err2) {
        if (!silent) {
          setData(null);
          setType(null);
          setNotFound(true);
        }
      }
    } finally { if (!silent) setLoading(false); }
  };

  useEffect(() => {
    const isActive = data && data.status !== 'delivered' && data.status !== 'completed' && data.status !== 'cancelled' && data.status !== 'no-show';
    if (isActive) {
      const currentId = type === 'order' ? data.orderId : data.bookingId;
      pollRef.current = setInterval(() => fetchData(currentId, true), 30000);
    }
    return () => clearInterval(pollRef.current);
  }, [data?.status, type]);

  const handleSearch = () => {
    if (!inputId.trim()) return toast.warn('Enter an ID');
    clearInterval(pollRef.current);
    fetchData(inputId.trim().toUpperCase());
  };

  const handleDownload = () => {
    if (!data) return;
    downloadReceiptPDF({ ...data, type });
  };

  const statusMap = type === 'order' ? ORDER_STATUS : BOOKING_STATUS;
  const currentStatus = data ? statusMap[data.status] : null;

  const orderTimeline = [
    { step: 0, label: 'Order Placed',   icon: '📋' },
    { step: 1, label: 'Confirmed',       icon: '✅' },
    { step: 2, label: data?.deliveryType === 'salon_pickup' ? 'Ready for Pickup' : 'Shipped', icon: data?.deliveryType === 'salon_pickup' ? '📍' : '🚚' },
    { step: 3, label: 'Delivered',       icon: '🎉' },
  ];

  const bookingTimeline = [
    { step: 0, label: 'Booking Placed', icon: '📅' },
    { step: 1, label: 'Confirmed',      icon: '✅' },
    { step: 2, label: 'In Progress',    icon: '✂️' },
    { step: 3, label: 'Completed',      icon: '🎉' },
  ];

  const timeline = type === 'order' ? orderTimeline : bookingTimeline;

  return (
    <div style={{ minHeight: '80vh', paddingTop: 100, paddingBottom: 80, padding: '100px 20px 80px' }}>
      <div style={{ maxWidth: 680, margin: '0 auto' }}>

        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>🔍</div>
          <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(1.8rem, 4vw, 2.5rem)', background: 'var(--gradient-heading)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 8 }}>
            Track Order or Booking
          </h1>
          <p style={{ color: 'var(--text-muted)' }}>Enter your Order ID or Booking ID to see the latest status</p>
        </div>

        <div style={{ display: 'flex', gap: 12, marginBottom: 40 }}>
          <input
            value={inputId}
            onChange={e => setInputId(e.target.value.toUpperCase())}
            onKeyDown={e => e.key === 'Enter' && handleSearch()}
            placeholder="e.g. ORD-AB12XYZ or BKG-AB12XYZ"
            style={{ flex: 1, padding: '14px 18px', borderRadius: 12, border: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', fontSize: '1rem', fontFamily: 'monospace', letterSpacing: 1 }}
          />
          <button onClick={handleSearch} disabled={loading}
            style={{ padding: '14px 24px', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', border: 'none', color: '#fff', borderRadius: 12, cursor: loading ? 'not-allowed' : 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, whiteSpace: 'nowrap' }}>
            <FaSearch /> {loading ? 'Searching…' : 'Track'}
          </button>
        </div>

        {notFound && (
          <div style={{ textAlign: 'center', padding: 40, background: 'rgba(239,83,80,0.05)', border: '1px solid rgba(239,83,80,0.2)', borderRadius: 16 }}>
            <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>❌</div>
            <p style={{ color: '#EF5350', fontWeight: 600 }}>Not found. Check your ID and try again.</p>
          </div>
        )}

        {data && currentStatus && (
          <div data-aos="fade-up">
            <div style={{ background: 'var(--glass-bg)', border: `1px solid ${currentStatus.color}40`, borderRadius: 20, padding: '24px', marginBottom: 20 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 20 }}>
                <div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{type === 'order' ? 'Order ID' : 'Booking ID'}</div>
                  <div style={{ fontFamily: 'monospace', fontSize: '1.3rem', fontWeight: 900, color: currentStatus.color }}>{type === 'order' ? data.orderId : data.bookingId}</div>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={handleDownload} className="btn-gold" style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <FaDownload /> Receipt
                  </button>
                  <span style={{ padding: '6px 16px', borderRadius: 20, background: `${currentStatus.color}18`, color: currentStatus.color, border: `1px solid ${currentStatus.color}33`, fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                    {currentStatus.icon} {currentStatus.label}
                  </span>
                </div>
              </div>

              {data.status !== 'cancelled' && data.status !== 'no-show' && (
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', position: 'relative', marginBottom: 20 }}>
                  <div style={{ position: 'absolute', top: 16, left: '10%', right: '10%', height: 2, background: 'rgba(255,255,255,0.08)', zIndex: 0 }}>
                    <div style={{ height: '100%', background: `linear-gradient(90deg, ${currentStatus.color}, ${currentStatus.color}80)`, width: `${Math.max(0, (currentStatus.step / 3)) * 100}%`, transition: 'width 0.6s ease' }} />
                  </div>
                  {timeline.map(t => {
                    const done = currentStatus.step >= t.step;
                    const active = currentStatus.step === t.step;
                    return (
                      <div key={t.step} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', zIndex: 1, flex: 1 }}>
                        <div style={{ width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', background: done ? `${currentStatus.color}22` : 'rgba(255,255,255,0.05)', border: `2px solid ${done ? currentStatus.color : 'rgba(255,255,255,0.1)'}`, boxShadow: active ? `0 0 12px ${currentStatus.color}60` : 'none', transition: 'all 0.4s' }}>
                          {t.icon}
                        </div>
                        <div style={{ fontSize: '0.68rem', color: done ? currentStatus.color : 'var(--text-muted)', marginTop: 6, textAlign: 'center', fontWeight: done ? 700 : 400 }}>{t.label}</div>
                      </div>
                    );
                  })}
                </div>
              )}

              {data.status !== 'delivered' && data.status !== 'completed' && data.status !== 'cancelled' && data.status !== 'no-show' && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#66BB6A', display: 'inline-block', animation: 'liveGlow 2s infinite' }} />
                  Auto-refreshing every 30 seconds
                  <style>{`@keyframes liveGlow{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
                </div>
              )}
            </div>

            <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 20, padding: '24px', marginBottom: 20 }}>
              <h4 style={{ color: 'var(--accent-rose)', fontFamily: 'var(--font-heading)', marginBottom: 16 }}>{type === 'order' ? 'Order' : 'Booking'} Details</h4>
              <div className="row g-3 mb-3">
                <div className="col-md-6">
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Customer</div>
                  <div style={{ fontWeight: 700 }}>{data.customerName}</div>
                  <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{data.phone}</div>
                </div>
                {type === 'order' ? (
                  <div className="col-md-6">
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Delivery Type</div>
                    <div style={{ fontWeight: 600 }}>{data.deliveryType === 'salon_pickup' ? '🏪 Salon Pickup' : '🚚 Home Delivery'}</div>
                    {data.address && <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>{data.address}</div>}
                  </div>
                ) : (
                  <div className="col-md-6">
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Appointment Time</div>
                    <div style={{ fontWeight: 600 }}>{new Date(data.bookingDate).toLocaleDateString('en-PK')}</div>
                    <div style={{ fontSize: '0.82rem', color: 'var(--accent-gold)', fontWeight: 700 }}>{data.timeSlot}</div>
                  </div>
                )}
                <div className="col-md-6">
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Payment</div>
                  <div style={{ fontWeight: 600 }}>{data.paymentMethod?.toUpperCase()}</div>
                  <span style={{ fontSize: '0.75rem', padding: '2px 10px', borderRadius: 6, background: data.paymentStatus === 'paid' ? 'rgba(102,187,106,0.12)' : 'rgba(255,183,77,0.12)', color: data.paymentStatus === 'paid' ? '#66BB6A' : '#FFB74D', border: `1px solid ${data.paymentStatus === 'paid' ? 'rgba(102,187,106,0.3)' : 'rgba(255,183,77,0.3)'}` }}>
                    {data.paymentStatus}
                  </span>
                </div>
                <div className="col-md-6">
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Created At</div>
                  <div style={{ fontWeight: 600 }}>{new Date(data.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'long', year: 'numeric' })}</div>
                </div>
              </div>

              <h5 style={{ color: '#D4A853', marginBottom: 10 }}>{type === 'order' ? 'Items' : 'Services & Deals'}</h5>
              {type === 'order' ? data.items?.map((item, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.88rem' }}>
                  <div><span style={{ fontWeight: 600 }}>{item.productName}</span><span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>× {item.quantity}</span></div>
                  <span style={{ fontWeight: 700 }}>Rs. {item.subtotal?.toLocaleString()}</span>
                </div>
              )) : (
                <>
                  {data.selectedServices?.map((s, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.88rem' }}>
                      <span style={{ fontWeight: 600 }}>{s.serviceName}</span>
                      <span style={{ fontWeight: 700 }}>Rs. {s.price?.toLocaleString()}</span>
                    </div>
                  ))}
                  {data.dealsApplied?.map((d, i) => (
                    <div key={i} style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.88rem' }}>
                      <span style={{ fontWeight: 600, color: '#E8A0B4' }}>🎁 {d.dealName}</span>
                      <span style={{ fontWeight: 700 }}>Rs. {d.packagePrice?.toLocaleString()}</span>
                    </div>
                  ))}
                </>
              )}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 12, fontWeight: 900 }}>
                <span>Total</span>
                <span style={{ color: '#D4A853', fontSize: '1.1rem' }}>Rs. {data.totalAmount?.toLocaleString()}</span>
              </div>
            </div>

            {data.statusHistory?.length > 0 && (
              <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 20, padding: '24px' }}>
                <h4 style={{ color: 'var(--accent-rose)', fontFamily: 'var(--font-heading)', marginBottom: 18, display: 'flex', alignItems: 'center', gap: 8 }}>
                  📋 Activity Log
                </h4>
                <div style={{ position: 'relative', paddingLeft: 28 }}>
                  <div style={{ position: 'absolute', left: 10, top: 6, bottom: 6, width: 2, background: 'rgba(255,255,255,0.07)', borderRadius: 2 }} />
                  {[...data.statusHistory].reverse().map((h, i) => {
                    const info = statusMap[h.status] || { icon: '📦', color: '#999', label: h.status };
                    const isLatest = i === 0;
                    return (
                      <div key={i} style={{ position: 'relative', marginBottom: 20 }}>
                        <div style={{ position: 'absolute', left: -22, top: 3, width: 14, height: 14, borderRadius: '50%', background: isLatest ? info.color : `${info.color}55`, border: `2px solid ${info.color}`, boxShadow: isLatest ? `0 0 10px ${info.color}60` : 'none', transition: 'all 0.3s' }} />
                        <div style={{ background: isLatest ? `${info.color}10` : 'rgba(255,255,255,0.02)', border: `1px solid ${isLatest ? info.color + '35' : 'rgba(255,255,255,0.06)'}`, borderRadius: 12, padding: '10px 14px' }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                              <span style={{ fontSize: '1.1rem' }}>{info.icon}</span>
                              <span style={{ fontWeight: 700, color: info.color, fontSize: '0.88rem', textTransform: 'capitalize' }}>
                                {info.label || h.status}
                              </span>
                              {isLatest && (
                                <span style={{ fontSize: '0.65rem', background: `${info.color}20`, color: info.color, border: `1px solid ${info.color}40`, borderRadius: 20, padding: '1px 8px', fontWeight: 700 }}>LATEST</span>
                              )}
                            </div>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {new Date(h.changedAt).toLocaleString('en-PK', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          {h.note && (
                            <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4, fontStyle: 'italic' }}>{h.note}</div>
                          )}
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
                            Updated by: <strong style={{ color: h.changedBy === 'customer' ? '#66BB6A' : '#D4A853' }}>{h.changedBy === 'customer' ? 'You (Customer)' : 'BeautifyHub Team'}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

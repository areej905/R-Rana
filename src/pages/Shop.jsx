import { useState, useEffect, useRef } from 'react';
import { FaShoppingCart } from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';
import API from '../utils/api';
import { getCustomerUser, getCustomerToken, isCustomerLoggedIn } from '../utils/customerAuth';
import { downloadReceiptPDF } from '../utils/receiptUtils';

export default function Shop() {
  const navigate  = useNavigate();
  const customer  = getCustomerUser();
  const loggedIn  = isCustomerLoggedIn();
  const [products, setProducts]   = useState([]);
  const [loading, setLoading]     = useState(true);
  const [cart, setCart]           = useState([]);
  const [showCart, setShowCart]   = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderId, setOrderId]     = useState(null);
  const [placing, setPlacing]     = useState(false);
  const [uploading, setUploading] = useState(false);
  const screenshotInputRef        = useRef(null);
  const [search, setSearch]       = useState('');
  const [form, setForm] = useState({
    customerName: customer?.name || '', phone: '', email: customer?.email || '',
    deliveryType: 'salon_pickup', address: '',
    paymentMethod: 'jazzcash', screenshotUrl: '', transactionId: '', note: '',
  });
  const [paySettings, setPaySettings] = useState({ jazzcashNumber: '', easypaisaNumber: '', bankAccount: '' });

  useEffect(() => {
    API.get('/inventory/shop')
      .then(res => setProducts(res.data.data || []))
      .catch(() => toast.error('Failed to load products'))
      .finally(() => setLoading(false));
    // Load payment settings to know which methods are configured
    API.get('/payment-settings')
      .then(res => setPaySettings(res.data.data || {}))
      .catch(() => {});
  }, []);

  const addToCart = (product) => {
    if (!loggedIn) {
      toast.warn('Please login first to add items to cart! 🔐', { autoClose: 3000 });
      navigate('/my-console');
      return;
    }
    if (product.quantity <= 0) {
      toast.error(`${product.productName} is out of stock!`);
      return;
    }
    setCart(prev => {
      const existing = prev.find(i => i._id === product._id);
      if (existing) {
        if (existing.qty >= product.quantity) {
          toast.warn(`Only ${product.quantity} unit(s) available for ${product.productName}!`, { autoClose: 3000 });
          return prev;
        }
        return prev.map(i => i._id === product._id ? { ...i, qty: i.qty + 1 } : i);
      }
      return [...prev, { ...product, qty: 1 }];
    });
    toast.success(`${product.productName} added to cart!`, { autoClose: 1200 });
  };

  const updateQty = (id, delta) => {
    setCart(prev => prev.map(i => {
      if (i._id !== id) return i;
      const newQty = i.qty + delta;
      if (newQty < 1) return i;
      if (newQty > i.quantity) {
        toast.warn(`Only ${i.quantity} unit(s) available for ${i.productName}!`, { autoClose: 3000 });
        return i;
      }
      return { ...i, qty: newQty };
    }));
  };

  const removeFromCart = (id) => setCart(prev => prev.filter(i => i._id !== id));

  const cartTotal  = cart.reduce((s, i) => s + i.price * i.qty, 0);
  const cartCount  = cart.reduce((s, i) => s + i.qty, 0);

  const handlePlaceOrder = async () => {
    if (!form.customerName || !form.phone) return toast.warn('Name and phone are required');
    if (form.deliveryType === 'online_delivery' && !form.address) return toast.warn('Address required for delivery');
    if (!cart.length) return toast.warn('Cart is empty');
    if (form.paymentMethod !== 'cod' && !form.screenshotUrl) return toast.warn('Please upload payment screenshot to confirm your order');
    setPlacing(true);
    try {
      const payload = {
        ...form,
        customerId: customer?._id || null,
        items: cart.map(i => ({ product: i._id, productName: i.productName, quantity: i.qty, price: i.price })),
      };
      const token = getCustomerToken();
      const res = token
        ? await API.post('/orders', payload, { headers: { Authorization: `Bearer ${token}` } })
        : await API.post('/orders', payload);
      const newOrderId = res.data.orderId;
      setOrderId(newOrderId);
      // Save track ID so Track Order page auto-fills it
      localStorage.setItem('recentTrackId', newOrderId);
      // Auto-download receipt immediately
      try {
        downloadReceiptPDF({
          id: newOrderId,
          type: 'order',
          customerName: form.customerName,
          phone: form.phone,
          paymentMethod: form.paymentMethod,
          totalAmount: cartTotal,
          date: new Date().toISOString(),
          items: cart.map(i => ({ name: i.productName, quantity: i.qty, price: i.price * i.qty })),
        });
        toast.success('📄 Receipt downloaded to your device!', { autoClose: 3000 });
      } catch { /* silent */ }
      setCart([]);
      setShowCheckout(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to place order');
    } finally { setPlacing(false); }
  };

  const filteredProducts = products.filter(p =>
    p.productName.toLowerCase().includes(search.toLowerCase())
  );

  const copyOrderId = () => { navigator.clipboard.writeText(orderId); toast.success('Order ID copied!'); };

  // Upload payment screenshot to Cloudinary via backend
  const handleScreenshotUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const data = new FormData();
      data.append('screenshot', file);
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/upload/payment-proof`, {
        method: 'POST',
        body: data,
      });
      const json = await res.json();
      if (!json.success) throw new Error(json.message || 'Upload failed');
      setForm(p => ({ ...p, screenshotUrl: json.url }));
      toast.success('Screenshot uploaded!');
    } catch (err) {
      toast.error(err.message || 'Failed to upload screenshot');
    } finally {
      setUploading(false);
    }
  };

  if (orderId) return (
    <div style={{ minHeight: '80vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '40px 20px' }}>
      <div style={{ background: 'var(--glass-bg)', border: '1px solid rgba(102,187,106,0.3)', borderRadius: 24, padding: '48px 40px', textAlign: 'center', maxWidth: 480, width: '100%' }} data-aos="zoom-in">
        <div style={{ fontSize: '4rem', marginBottom: 16 }}>🎉</div>
        <h2 style={{ fontFamily: 'var(--font-heading)', color: '#66BB6A', marginBottom: 8 }}>Order Placed!</h2>
        <p style={{ color: 'var(--text-muted)', marginBottom: 24 }}>Your order has been received. Keep your Order ID to track status.</p>
        <div style={{ background: 'rgba(102,187,106,0.08)', border: '1px solid rgba(102,187,106,0.25)', borderRadius: 12, padding: '16px 20px', marginBottom: 24 }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 4 }}>Your Order ID</div>
          <div style={{ fontSize: '1.6rem', fontWeight: 900, fontFamily: 'monospace', color: '#66BB6A', letterSpacing: 2 }}>{orderId}</div>
          <button onClick={copyOrderId} style={{ marginTop: 10, background: 'rgba(102,187,106,0.15)', border: '1px solid rgba(102,187,106,0.3)', color: '#66BB6A', borderRadius: 8, padding: '6px 16px', cursor: 'pointer', fontSize: '0.82rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
            Copy Order ID
          </button>
        </div>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
          <a href="/track-order" style={{ padding: '12px 24px', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', color: '#fff', borderRadius: 12, textDecoration: 'none', fontWeight: 700, fontSize: '0.9rem' }}>
            📍 Track My Order
          </a>
          <button onClick={() => setOrderId(null)} style={{ padding: '12px 24px', background: 'rgba(255,255,255,0.05)', border: '1px solid var(--glass-border)', color: 'var(--text-muted)', borderRadius: 12, cursor: 'pointer', fontWeight: 600, fontSize: '0.9rem' }}>
            Continue Shopping
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div style={{ minHeight: '100vh', paddingTop: 80, paddingBottom: 80 }}>
      {/* Hero */}
      <div style={{ textAlign: 'center', padding: '40px 20px 30px' }}>
        <h1 style={{ fontFamily: 'var(--font-heading)', fontSize: 'clamp(2rem, 5vw, 3rem)', background: 'var(--gradient-heading)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', marginBottom: 12 }}>
          Our Products
        </h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: 500, margin: '0 auto 28px' }}>
          Premium salon products — order online or pick up from salon
        </p>
        <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 8 }}>
          <input
            placeholder="🔍 Search products…"
            value={search} onChange={e => setSearch(e.target.value)}
            style={{ padding: '10px 18px', borderRadius: 50, border: '1px solid var(--glass-border)', background: 'rgba(255,255,255,0.05)', color: 'var(--text-primary)', width: 280, fontSize: '0.9rem' }}
          />
        </div>
      </div>

      {/* Login required banner */}
      {!loggedIn && (
        <div style={{ maxWidth: 900, margin: '0 auto 20px', padding: '0 20px' }}>
          <div style={{ background: 'rgba(232,160,180,0.07)', border: '1px solid rgba(232,160,180,0.25)', borderRadius: 16, padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.3rem' }}>🔐</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>Login required to purchase</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Sign in with your Gmail to add items to cart & place orders</div>
            </div>
            <a href="/my-console" style={{ padding: '8px 18px', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', color: '#fff', borderRadius: 10, textDecoration: 'none', fontWeight: 700, fontSize: '0.85rem', whiteSpace: 'nowrap' }}>
              Login with Google
            </a>
          </div>
        </div>
      )}

      {/* Products Grid */}
      <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 20px' }}>
        {loading ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
            {[...Array(6)].map((_, i) => <div key={i} style={{ height: 320, borderRadius: 20, background: 'rgba(255,255,255,0.04)', animation: 'skPulse 1.2s ease-in-out infinite' }} />)}
          </div>
        ) : filteredProducts.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 80, color: 'var(--text-muted)' }}>
            <div style={{ fontSize: '3rem', marginBottom: 12 }}>🛍️</div>
            <p>No products available right now.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 20 }}>
            {filteredProducts.map(p => (
              <div key={p._id} data-aos="fade-up"
                style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 20, overflow: 'hidden', transition: 'transform 0.3s, box-shadow 0.3s', cursor: 'default' }}
                onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = '0 20px 40px rgba(232,160,180,0.15)'; }}
                onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <div style={{ height: 200, overflow: 'hidden', background: 'rgba(232,160,180,0.05)', position: 'relative' }}>
                  {p.imageUrl
                    ? <img src={p.imageUrl} alt={p.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', fontSize: '4rem' }}>🧴</div>
                  }
                  {p.quantity <= 0 && <span style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(100,100,100,0.9)', color: '#fff', fontSize: '0.7rem', padding: '3px 8px', borderRadius: 8, fontWeight: 700 }}>Out of Stock</span>}
                  {p.quantity > 0 && p.quantity <= 5 && <span style={{ position: 'absolute', top: 10, right: 10, background: 'rgba(239,83,80,0.9)', color: '#fff', fontSize: '0.7rem', padding: '3px 8px', borderRadius: 8, fontWeight: 700 }}>Only {p.quantity} left!</span>}
                </div>
                <div style={{ padding: '16px 18px' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--accent-rose)', marginBottom: 4 }}>{p.category?.name || 'Product'}</div>
                  <h3 style={{ fontFamily: 'var(--font-heading)', fontSize: '1rem', margin: '0 0 6px', color: 'var(--text-primary)' }}>{p.productName}</h3>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 12 }}>{p.unit}</div>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', fontWeight: 900, color: '#D4A853' }}>
                      Rs. {p.price?.toLocaleString()}
                    </span>
                    <button onClick={() => addToCart(p)}
                      disabled={p.quantity <= 0}
                      style={{ background: p.quantity <= 0 ? 'rgba(150,150,150,0.3)' : 'linear-gradient(135deg,#E8A0B4,#C4748A)', border: 'none', color: '#fff', borderRadius: 10, padding: '8px 14px', cursor: p.quantity <= 0 ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6, transition: 'opacity 0.2s' }}
                      onMouseEnter={e => { if (p.quantity > 0) e.currentTarget.style.opacity = '0.85'; }}
                      onMouseLeave={e => e.currentTarget.style.opacity = '1'}
                    >
                      {p.quantity <= 0 ? 'Out of Stock' : 'Add to Cart'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Floating Cart Button */}
      {cartCount > 0 && (
        <button onClick={() => setShowCart(true)}
          style={{ position: 'fixed', bottom: 90, right: 24, background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', border: 'none', color: '#fff', borderRadius: '50%', width: 58, height: 58, fontSize: '1.3rem', cursor: 'pointer', boxShadow: '0 8px 24px rgba(232,160,180,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 999, transition: 'transform 0.2s' }}
          onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
        >
          <FaShoppingCart />
          <span style={{ position: 'absolute', top: -4, right: -4, background: '#D4A853', color: '#1C0A1A', borderRadius: '50%', width: 20, height: 20, fontSize: '0.7rem', fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{cartCount}</span>
        </button>
      )}

      {/* Cart Sidebar */}
      {showCart && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1050, display: 'flex' }}>
          <div onClick={() => setShowCart(false)} style={{ flex: 1, background: 'rgba(0,0,0,0.5)' }} />
          <div style={{ width: 380, background: 'var(--bg-primary)', borderLeft: '1px solid var(--glass-border)', padding: 24, overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', margin: 0, color: 'var(--accent-rose)' }}>Your Cart</h3>
              <button onClick={() => setShowCart(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem', fontWeight: 700 }}>✕</button>
            </div>
            {cart.length === 0 ? (
              <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>Cart is empty</div>
            ) : (
              <>
                <div style={{ flex: 1 }}>
                  {cart.map(item => (
                    <div key={item._id} style={{ display: 'flex', gap: 12, alignItems: 'center', padding: '12px 0', borderBottom: '1px solid var(--glass-border)' }}>
                      <div style={{ width: 48, height: 48, borderRadius: 10, overflow: 'hidden', background: 'rgba(232,160,180,0.08)', flexShrink: 0 }}>
                        {item.imageUrl ? <img src={item.imageUrl} alt={item.productName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>🧴</div>}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>{item.productName}</div>
                        <div style={{ color: '#D4A853', fontWeight: 700, fontSize: '0.85rem' }}>Rs. {item.price?.toLocaleString()}</div>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <button onClick={() => updateQty(item._id, -1)} style={{ background: 'rgba(232,160,180,0.1)', border: 'none', color: 'var(--accent-rose)', borderRadius: 6, width: 26, height: 26, cursor: 'pointer', fontWeight: 900, fontSize: '1rem' }}>−</button>
                        <span style={{ fontWeight: 700, minWidth: 20, textAlign: 'center' }}>{item.qty}</span>
                        <button onClick={() => updateQty(item._id, 1)} style={{ background: 'rgba(232,160,180,0.1)', border: 'none', color: 'var(--accent-rose)', borderRadius: 6, width: 26, height: 26, cursor: 'pointer', fontWeight: 900, fontSize: '1rem' }}>+</button>
                        <button onClick={() => removeFromCart(item._id)} style={{ background: 'none', border: 'none', color: '#EF5350', cursor: 'pointer', padding: 4, fontWeight: 700, fontSize: '0.85rem' }}>✕</button>
                      </div>
                    </div>
                  ))}
                </div>
                <div style={{ borderTop: '1px solid var(--glass-border)', paddingTop: 16, marginTop: 16 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 16 }}>
                    <span style={{ color: 'var(--text-muted)' }}>Total</span>
                    <span style={{ fontFamily: 'var(--font-heading)', fontWeight: 900, color: '#D4A853', fontSize: '1.2rem' }}>Rs. {cartTotal.toLocaleString()}</span>
                  </div>
                  <button onClick={() => { setShowCart(false); setShowCheckout(true); }} style={{ width: '100%', padding: '14px', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', border: 'none', color: '#fff', borderRadius: 12, cursor: 'pointer', fontWeight: 700, fontSize: '1rem' }}>
                    Checkout →
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 1060, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(0,0,0,0.6)', padding: 20 }}>
          <div style={{ background: 'var(--bg-primary)', border: '1px solid var(--glass-border)', borderRadius: 24, padding: '32px', maxWidth: 520, width: '100%', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0 }}>Checkout</h3>
              <button onClick={() => setShowCheckout(false)} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: '1rem', fontWeight: 700 }}>✕</button>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label-gold">Full Name *</label>
                  <input className="form-control form-control-dark" value={form.customerName} onChange={e => setForm(p => ({ ...p, customerName: e.target.value }))} placeholder="Your name" />
                </div>
                <div className="col-md-6">
                  <label className="form-label-gold">Phone *</label>
                  <input className="form-control form-control-dark" value={form.phone} onChange={e => setForm(p => ({ ...p, phone: e.target.value }))} placeholder="03xxxxxxxxx" />
                </div>
                <div className="col-12">
                  <label className="form-label-gold">Email (optional)</label>
                  <input type="email" className="form-control form-control-dark" value={form.email} onChange={e => setForm(p => ({ ...p, email: e.target.value }))} placeholder="email@example.com" />
                </div>
              </div>

              {/* Delivery Type */}
              <div>
                <label className="form-label-gold">How to receive?</label>
                <div style={{ display: 'flex', gap: 10, marginTop: 6 }}>
                  {[['salon_pickup', '🏪', 'Salon Pickup'], ['online_delivery', '🚚', 'Home Delivery']].map(([val, icon, label]) => (
                    <button key={val} onClick={() => setForm(p => ({ ...p, deliveryType: val }))}
                      style={{ flex: 1, padding: '12px', borderRadius: 12, border: `1.5px solid ${form.deliveryType === val ? 'var(--accent-rose)' : 'var(--glass-border)'}`, background: form.deliveryType === val ? 'rgba(232,160,180,0.1)' : 'transparent', color: form.deliveryType === val ? 'var(--accent-rose)' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', transition: 'all 0.2s' }}>
                      <div style={{ fontSize: '1.3rem', marginBottom: 4 }}>{icon}</div>
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {form.deliveryType === 'online_delivery' && (
                <div>
                  <label className="form-label-gold">Delivery Address *</label>
                  <input className="form-control form-control-dark" value={form.address} onChange={e => setForm(p => ({ ...p, address: e.target.value }))} placeholder="Full address with city" />
                </div>
              )}

              {/* Payment Method — only show configured ones */}
              <div>
                <label className="form-label-gold">Payment Method</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginTop: 6 }}>
                  {paySettings.jazzcashNumber && (
                    <button onClick={() => setForm(p => ({ ...p, paymentMethod: 'jazzcash' }))}
                      style={{ padding: '10px', borderRadius: 10, border: `1.5px solid ${form.paymentMethod === 'jazzcash' ? '#D4A853' : 'var(--glass-border)'}`, background: form.paymentMethod === 'jazzcash' ? 'rgba(212,168,83,0.1)' : 'transparent', color: form.paymentMethod === 'jazzcash' ? '#D4A853' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem', transition: 'all 0.2s' }}>
                      📱 JazzCash
                    </button>
                  )}
                  {paySettings.easypaisaNumber && (
                    <button onClick={() => setForm(p => ({ ...p, paymentMethod: 'easypaisa' }))}
                      style={{ padding: '10px', borderRadius: 10, border: `1.5px solid ${form.paymentMethod === 'easypaisa' ? '#00A388' : 'var(--glass-border)'}`, background: form.paymentMethod === 'easypaisa' ? 'rgba(0,163,136,0.1)' : 'transparent', color: form.paymentMethod === 'easypaisa' ? '#00A388' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem', transition: 'all 0.2s' }}>
                      📲 EasyPaisa
                    </button>
                  )}
                  {paySettings.bankAccount && (
                    <button onClick={() => setForm(p => ({ ...p, paymentMethod: 'bank' }))}
                      style={{ padding: '10px', borderRadius: 10, border: `1.5px solid ${form.paymentMethod === 'bank' ? '#64B5F6' : 'var(--glass-border)'}`, background: form.paymentMethod === 'bank' ? 'rgba(100,181,246,0.1)' : 'transparent', color: form.paymentMethod === 'bank' ? '#64B5F6' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem', transition: 'all 0.2s' }}>
                      🏦 Bank Transfer
                    </button>
                  )}
                  <button onClick={() => setForm(p => ({ ...p, paymentMethod: 'cod' }))}
                    style={{ padding: '10px', borderRadius: 10, border: `1.5px solid ${form.paymentMethod === 'cod' ? '#66BB6A' : 'var(--glass-border)'}`, background: form.paymentMethod === 'cod' ? 'rgba(102,187,106,0.1)' : 'transparent', color: form.paymentMethod === 'cod' ? '#66BB6A' : 'var(--text-muted)', cursor: 'pointer', fontWeight: 600, fontSize: '0.82rem', transition: 'all 0.2s' }}>
                    💵 Cash (COD)
                  </button>
                </div>
                {/* Show payment details if method is configured */}
                {(form.paymentMethod === 'jazzcash' && paySettings.jazzcashNumber) && (
                  <div style={{ marginTop: 10, background: 'rgba(232,63,140,0.07)', border: '1px solid rgba(232,63,140,0.2)', borderRadius: 10, padding: '10px 14px', fontSize: '0.82rem' }}>
                    <div style={{ color: 'var(--text-muted)' }}>Send to:</div>
                    <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: '1.05rem', color: '#E83F8C', letterSpacing: 1 }}>{paySettings.jazzcashNumber}</div>
                    {paySettings.jazzcashName && <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{paySettings.jazzcashName}</div>}
                  </div>
                )}
                {(form.paymentMethod === 'easypaisa' && paySettings.easypaisaNumber) && (
                  <div style={{ marginTop: 10, background: 'rgba(0,163,136,0.07)', border: '1px solid rgba(0,163,136,0.2)', borderRadius: 10, padding: '10px 14px', fontSize: '0.82rem' }}>
                    <div style={{ color: 'var(--text-muted)' }}>Send to:</div>
                    <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: '1.05rem', color: '#00A388', letterSpacing: 1 }}>{paySettings.easypaisaNumber}</div>
                    {paySettings.easypaisaName && <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{paySettings.easypaisaName}</div>}
                  </div>
                )}
                {(form.paymentMethod === 'bank' && paySettings.bankAccount) && (
                  <div style={{ marginTop: 10, background: 'rgba(100,181,246,0.07)', border: '1px solid rgba(100,181,246,0.2)', borderRadius: 10, padding: '10px 14px', fontSize: '0.82rem' }}>
                    <div style={{ color: 'var(--text-muted)' }}>Bank: {paySettings.bankName}</div>
                    <div style={{ fontWeight: 800, fontFamily: 'monospace', fontSize: '0.95rem', color: '#64B5F6', letterSpacing: 1 }}>{paySettings.bankAccount}</div>
                    {paySettings.bankHolder && <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>{paySettings.bankHolder}</div>}
                  </div>
                )}
              </div>

              <div>
                <label className="form-label-gold">Transaction ID</label>
                <input
                  className="form-control form-control-dark"
                  value={form.transactionId}
                  onChange={e => setForm(p => ({ ...p, transactionId: e.target.value }))}
                  placeholder="Payment reference number"
                />
              </div>

              {/* ── Cloudinary Payment Proof Upload ── */}
              <div>
                    <label className="form-label-gold">Payment Screenshot *</label>
                    <input
                      ref={screenshotInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={e => handleScreenshotUpload(e.target.files[0])}
                    />

                    {/* Upload button */}
                    {!form.screenshotUrl && (
                      <button
                        type="button"
                        onClick={() => screenshotInputRef.current?.click()}
                        disabled={uploading}
                        style={{
                          width: '100%', padding: '14px',
                          background: uploading ? 'rgba(212,168,83,0.08)' : 'rgba(212,168,83,0.1)',
                          border: '2px dashed rgba(212,168,83,0.4)',
                          borderRadius: 12, color: '#D4A853',
                          cursor: uploading ? 'not-allowed' : 'pointer',
                          fontWeight: 600, fontSize: '0.88rem',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                          transition: 'all 0.2s'
                        }}
                      >
                        {uploading
                          ? <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
                          : <> Click to upload payment screenshot</>}
                      </button>
                    )}

                    {/* Preview after upload */}
                    {form.screenshotUrl && (
                      <div style={{ position: 'relative', marginTop: 4 }}>
                        <img
                          src={form.screenshotUrl}
                          alt="Payment proof"
                          style={{
                            width: '100%', maxHeight: 200, objectFit: 'contain',
                            borderRadius: 10, border: '1px solid rgba(102,187,106,0.35)',
                            background: 'rgba(102,187,106,0.04)'
                          }}
                        />
                        <div style={{
                          position: 'absolute', top: 8, left: 8,
                          background: 'rgba(102,187,106,0.9)', color: '#fff',
                          borderRadius: 8, padding: '3px 10px',
                          fontSize: '0.75rem', fontWeight: 700,
                          display: 'flex', alignItems: 'center', gap: 5
                        }}>
                          ✓ Uploaded
                        </div>
                        <button
                          type="button"
                          onClick={() => { setForm(p => ({ ...p, screenshotUrl: '' })); screenshotInputRef.current.value = ''; }}
                          style={{
                            position: 'absolute', top: 8, right: 8,
                            background: 'rgba(239,83,80,0.85)', border: 'none',
                            color: '#fff', borderRadius: 8, padding: '4px 8px',
                            cursor: 'pointer', fontSize: '0.75rem'
                          }}
                        >
                          ✕ Change
                        </button>
                      </div>
                    )}
                  </div>
              <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>

              <div>
                <label className="form-label-gold">Note (optional)</label>
                <input className="form-control form-control-dark" value={form.note} onChange={e => setForm(p => ({ ...p, note: e.target.value }))} placeholder="Special instructions..." />
              </div>

              {/* Order Summary */}
              <div style={{ background: 'rgba(212,168,83,0.06)', border: '1px solid rgba(212,168,83,0.2)', borderRadius: 12, padding: '14px 16px' }}>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 8 }}>Order Summary</div>
                {cart.map(i => (
                  <div key={i._id} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', marginBottom: 4 }}>
                    <span>{i.productName} × {i.qty}</span>
                    <span style={{ fontWeight: 600 }}>Rs. {(i.price * i.qty).toLocaleString()}</span>
                  </div>
                ))}
                <div style={{ borderTop: '1px solid rgba(212,168,83,0.2)', marginTop: 8, paddingTop: 8, display: 'flex', justifyContent: 'space-between', fontWeight: 800 }}>
                  <span>Total</span>
                  <span style={{ color: '#D4A853' }}>Rs. {cartTotal.toLocaleString()}</span>
                </div>
              </div>

              <button onClick={handlePlaceOrder} disabled={placing}
                style={{ width: '100%', padding: '16px', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', border: 'none', color: '#fff', borderRadius: 14, cursor: placing ? 'not-allowed' : 'pointer', fontWeight: 700, fontSize: '1rem', marginTop: 4 }}>
                {placing ? 'Placing Order…' : `🛒 Place Order — Rs. ${cartTotal.toLocaleString()}`}
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`@keyframes skPulse{0%,100%{opacity:.5}50%{opacity:.2}}`}</style>
    </div>
  );
}

import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { FaBars, FaTimes } from 'react-icons/fa';
import PageTransition from '../components/PageTransition';
import API from '../utils/api';
import { formatDuration } from '../utils/dataCache';

/* Salon-specific background images (different from homepage) */
const BG_IMAGES = [
  'https://images.unsplash.com/photo-1521590832167-7bcbfaa6381f?w=1800&q=80', // salon interior
  'https://images.unsplash.com/photo-1600948836101-f9ffda59d250?w=1800&q=80', // hair styling
  'https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=1800&q=80', // facial treatment
  'https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=1800&q=80', // nail art closeup
  'https://images.unsplash.com/photo-1599351431202-1e0f0137899a?w=1800&q=80', // makeup brush
];

export default function ServiceDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const twRef = useRef(null);

  const [service,                setService]                = useState(null);
  const [loading,                setLoading]                = useState(true);
  const [selectedSubs,           setSelectedSubs]           = useState([]);
  const [drawerServices,         setDrawerServices]         = useState([]);
  const [selectedDrawerServices, setSelectedDrawerServices] = useState([]);
  const [allCategories,          setAllCategories]          = useState([]);
  const [activeCategory,         setActiveCategory]         = useState(null);
  const [drawerLoading,          setDrawerLoading]          = useState(false);
  const [drawerOpen,             setDrawerOpen]             = useState(false); // closed by default
  const [bgIdx,                  setBgIdx]                  = useState(0);
  const [allServices,            setAllServices]            = useState([]);
  useEffect(() => {
    const t = setInterval(() => setBgIdx(p => (p + 1) % BG_IMAGES.length), 5000);
    return () => clearInterval(t);
  }, []);

  /* ── Fetch service ───────────────────────────────────────── */
  useEffect(() => {
    setLoading(true);
    setSelectedSubs([]);
    setSelectedDrawerServices([]);
    setDrawerServices([]);
    setActiveCategory(null);
    API.get(`/services/${id}`)
      .then(res => setService(res.data.data || res.data))
      .catch(() => navigate('/services'))
      .finally(() => setLoading(false));
  }, [id]);

  /* ── Typewriter ──────────────────────────────────────────── */
  useEffect(() => {
    if (!service || loading) return;
    const el = twRef.current;
    if (!el) return;
    const word = service.name || '';
    let charIdx = 0, timer;
    el.textContent = '';
    const tick = () => {
      el.textContent = word.slice(0, ++charIdx);
      if (charIdx < word.length) timer = setTimeout(tick, 60);
    };
    timer = setTimeout(tick, 120);
    return () => clearTimeout(timer);
  }, [service, loading]);

  /* ── Fetch categories and all services ────────────────── */
  useEffect(() => {
    API.get('/services/categories/all')
      .then(res => setAllCategories(res.data.data || res.data))
      .catch(() => {});
    API.get('/services')
      .then(res => setAllServices(res.data.data || res.data))
      .catch(() => {});
  }, []);

  const toggleSubCat = (sub) => {
    const exists = selectedSubs.find(s => s._id === sub._id);
    setSelectedSubs(exists ? selectedSubs.filter(s => s._id !== sub._id) : [...selectedSubs, sub]);
  };

  const toggleDrawerService = (svc) => {
    const exists = selectedDrawerServices.find(s => s._id === svc._id);
    setSelectedDrawerServices(exists ? selectedDrawerServices.filter(s => s._id !== svc._id) : [...selectedDrawerServices, svc]);
  };

  const handleCategoryClick = (cat) => {
    if (activeCategory?._id === cat._id) { setActiveCategory(null); setDrawerServices([]); return; }
    setActiveCategory(cat);
    setDrawerServices(allServices.filter(s => s.category?._id === cat._id || s.category?.name === cat.name));
  };

  const allSelected  = [...selectedSubs, ...selectedDrawerServices];
  const totalAmount  = allSelected.reduce((sum, s) => sum + (s.price || 0), 0);
  const finalPrice   = service && service.discount > 0
    ? Math.round((service.price || 0) * (1 - service.discount / 100))
    : service?.price || 0;

  /* ── Loading ─────────────────────────────────────────────── */
  if (loading) return (
    <div style={{ minHeight: '100vh', background: '#1C0A1A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div className="spinner-border" style={{ color: '#C9748A' }} role="status" />
    </div>
  );
  if (!service) return null;

  const subCategories = service.subCategories || [];

  return (
    <PageTransition>
      <style>{`
        @keyframes blink    { 50% { border-color: transparent } }
        @keyframes slideUp  { from { transform: translateY(100%); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes fadeInL  { from { transform: translateX(-20px); opacity: 0 } to { transform: translateX(0); opacity: 1 } }
        @keyframes scaleIn  { from { transform: scale(0.94); opacity: 0 } to { transform: scale(1); opacity: 1 } }
        @keyframes cardIn   { from { transform: translateY(30px); opacity: 0 } to { transform: translateY(0); opacity: 1 } }
        @keyframes bgFade   { from { opacity: 0 } to { opacity: 1 } }

        /* ── Scrollbar ── */
        .sd-drawer-inner::-webkit-scrollbar { width: 3px; }
        .sd-drawer-inner::-webkit-scrollbar-thumb { background: rgba(232,160,180,0.2); border-radius: 4px; }
        .sd-page-scroll::-webkit-scrollbar { width: 4px; }
        .sd-page-scroll::-webkit-scrollbar-thumb { background: rgba(232,160,180,0.15); border-radius: 4px; }

        /* ── Category buttons ── */
        .sd-cat-btn {
          width:100%; text-align:left; padding:12px 14px; border-radius:10px;
          border:1px solid transparent; background:transparent; color:#D4A8B8;
          cursor:pointer; font-family:"DM Sans",sans-serif; font-size:16px; font-weight:700;
          transition:all 0.22s; display:flex; justify-content:space-between;
          align-items:center; margin-bottom:6px;
        }
        .sd-cat-btn:hover { background:rgba(232,160,180,0.07); border-color:rgba(232,160,180,0.2); color:#E8A0B4; }
        .sd-cat-btn.active { background:rgba(232,160,180,0.12); border-color:rgba(232,160,180,0.35); color:#E8A0B4; font-size:16px; font-weight:800; }

        /* ── Service rows in drawer ── */
        .sd-svc-row {
          display:flex; align-items:center; gap:10px; padding:10px 12px;
          border-radius:10px; border:1px solid transparent; cursor:pointer;
          margin-bottom:6px; transition:all 0.22s; animation:fadeInL 0.3s ease;
        }
        .sd-svc-row:hover  { background:rgba(232,160,180,0.06); border-color:rgba(232,160,180,0.2); }
        .sd-svc-row.selected { background:rgba(232,160,180,0.12); border-color:#E8A0B4; }
        .sd-svc-row.current  { background:rgba(232,160,180,0.06); border-color:rgba(232,160,180,0.2); cursor:default; }

        /* ── Subcategory card ── */
        .sd-subcat-card {
          border-radius:14px; overflow:hidden; cursor:pointer;
          border:1px solid rgba(255,255,255,0.12); background:rgba(255,255,255,0.05);
          transition:all 0.32s; position:relative;
        }
        .sd-subcat-card:hover { border-color:rgba(255,255,255,0.3); transform:translateY(-4px); box-shadow:0 16px 40px rgba(0,0,0,0.3); }
        .sd-subcat-card.selected { border:2px solid #E8A0B4; background:rgba(232,160,180,0.1); box-shadow:0 0 24px rgba(232,160,180,0.2); }

        /* ── Book button ── */
        .sd-book-btn {
          background:linear-gradient(135deg,#E8A0B4,#C9748A); color:white;
          padding:14px 32px; border-radius:30px; border:none; font-size:15px;
          cursor:pointer; font-family:"DM Sans",sans-serif; font-weight:700;
          white-space:nowrap; box-shadow:0 4px 20px rgba(232,160,180,0.35);
          transition:all 0.25s;
        }
        .sd-book-btn:hover    { transform:translateY(-2px); box-shadow:0 8px 28px rgba(232,160,180,0.5); }
        .sd-book-btn:disabled { opacity:0.45; cursor:not-allowed; transform:none; }

        /* ── Left drawer ── */
        .sd-left-drawer {
          position:fixed; top:0; left:0; height:100vh; width:280px;
          background:linear-gradient(180deg,rgba(12,4,10,0.99) 0%,rgba(28,10,26,0.99) 100%);
          border-right:1px solid rgba(232,160,180,0.12);
          z-index:1050; display:flex; flex-direction:column;
          transition:transform 0.35s cubic-bezier(0.4,0,0.2,1);
          transform:translateX(-100%);
        }
        .sd-left-drawer.open { transform:translateX(0); }

        /* ── Backdrop ── */
        .sd-backdrop {
          position:fixed; inset:0; background:rgba(0,0,0,0.55);
          z-index:1040; backdrop-filter:blur(3px);
          animation:bgFade 0.25s ease;
        }

        /* ── Responsive ── */
        @media (max-width:768px) {
          .sd-main-card { padding:16px !important; }
          .sd-card-image { height:200px !important; }
          .sd-stats-row  { flex-wrap:wrap !important; gap:8px !important; }
          .sd-subcats-grid { grid-template-columns:1fr !important; }
          .sd-bottom-bar { left:0 !important; width:100% !important; padding:12px 16px !important; }
        }
      `}</style>

      {/* ════ FULL-PAGE BACKGROUND (salon images cycling) ════ */}
      <div style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
        {BG_IMAGES.map((src, i) => (
          <div
            key={src}
            style={{
              position: 'absolute', inset: 0,
              backgroundImage: `url(${src})`,
              backgroundSize: 'cover',
              backgroundPosition: 'center',
              opacity: i === bgIdx ? 1 : 0,
              transition: 'opacity 1.4s ease',
            }}
          />
        ))}
        {/* Dark overlay — not too heavy so images show */}
        <div style={{ position: 'absolute', inset: 0, background: 'rgba(14,4,12,0.72)' }} />
      </div>

      {/* ════ HAMBURGER TOGGLE ════ */}
      <button
        onClick={() => setDrawerOpen(p => !p)}
        style={{
          position: 'fixed', top: drawerOpen ? 24 : 75, left: drawerOpen ? 220 : 16, zIndex: 1300,
          background: 'rgba(28,10,26,0.92)', border: '1px solid rgba(201,116,138,0.35)',
          color: '#C9748A', width: 44, height: 44, borderRadius: '50%',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', backdropFilter: 'blur(12px)',
          boxShadow: '0 4px 20px rgba(0,0,0,0.5)',
          transition: 'all 0.3s cubic-bezier(0.4,0,0.2,1)',
        }}
        aria-label="Toggle categories"
      >
        {drawerOpen ? <FaTimes size={16} /> : <FaBars size={14} />}
      </button>

      {/* ════ BACK BUTTON — below hamburger ════ */}
      <button
        onClick={() => navigate(-1)}
        onMouseEnter={e => { e.currentTarget.style.background = 'rgba(201,116,138,0.2)'; e.currentTarget.style.color = '#D4A853'; }}
        onMouseLeave={e => { e.currentTarget.style.background = 'rgba(28,10,26,0.88)'; e.currentTarget.style.color = '#C9748A'; }}
        style={{
          position: 'fixed', top: 130, left: 16, zIndex: 1200,
          background: 'rgba(28,10,26,0.88)', border: '1px solid rgba(201,116,138,0.3)',
          color: '#C9748A', height: 44, padding: '0 18px',
          borderRadius: 30, display: 'flex', alignItems: 'center', gap: 7,
          cursor: 'pointer', backdropFilter: 'blur(12px)',
          fontFamily: 'DM Sans', fontSize: 13, fontWeight: 700,
          boxShadow: '0 4px 16px rgba(0,0,0,0.4)',
          transition: 'all 0.2s ease', whiteSpace: 'nowrap',
          opacity: drawerOpen ? 0 : 1, pointerEvents: drawerOpen ? 'none' : 'auto',
        }}
      >
        ← Back
      </button>

      {/* ════ LEFT DRAWER ════ */}
      {drawerOpen && <div className="sd-backdrop" onClick={() => setDrawerOpen(false)} />}
      <div className={`sd-left-drawer ${drawerOpen ? 'open' : ''}`}>
        {/* Drawer header */}
        <div style={{ padding: '24px 16px 16px', borderBottom: '1px solid rgba(232,160,180,0.1)', flexShrink: 0 }}>
          <div style={{ fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', color: '#8B6070', fontFamily: '"DM Sans",sans-serif', marginBottom: 5, fontWeight: 700 }}>Browse</div>
          <div style={{ fontFamily: '"Cormorant Garamond",serif', fontSize: 26, color: '#FAF0F5', fontWeight: 800 }}>Explore More</div>
          <div style={{ width: 32, height: 2, background: 'linear-gradient(90deg,#E8A0B4,#C9748A)', borderRadius: 2, marginTop: 8 }} />
        </div>

        {/* Scrollable category list */}
        <div className="sd-drawer-inner" style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
          <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: '#8B6070', fontFamily: '"DM Sans",sans-serif', marginBottom: 10 }}>Categories</div>
          {allCategories.length === 0 ? (
            <p style={{ color: '#8B6070', fontSize: 12 }}>Loading…</p>
          ) : allCategories.map(cat => (
            <button key={cat._id} className={`sd-cat-btn ${activeCategory?._id === cat._id ? 'active' : ''}`} onClick={() => handleCategoryClick(cat)}>
              <span>{cat.name}</span>
              <span style={{ fontSize: 11 }}>{activeCategory?._id === cat._id ? '▲' : '▶'}</span>
            </button>
          ))}

          {activeCategory && (
            <div style={{ borderTop: '1px solid rgba(232,160,180,0.1)', marginTop: 14, paddingTop: 14 }}>
              <div style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 2, color: '#8B6070', fontFamily: '"DM Sans",sans-serif', marginBottom: 10 }}>{activeCategory.name}</div>
              {drawerLoading && <div style={{ display: 'flex', justifyContent: 'center', padding: '16px 0' }}><div className="spinner-border spinner-border-sm" style={{ color: '#E8A0B4' }} role="status" /></div>}
              {!drawerLoading && drawerServices.length === 0 && <p style={{ color: '#8B6070', fontSize: 12, textAlign: 'center', padding: '12px 0' }}>No services</p>}
              {!drawerLoading && drawerServices.map(svc => {
                const isSel = !!selectedDrawerServices.find(s => s._id === svc._id);
                const isCur = svc._id === id;
                return (
                  <div key={svc._id} className={`sd-svc-row ${isSel ? 'selected' : ''} ${isCur ? 'current' : ''}`} onClick={() => !isCur && toggleDrawerService(svc)}>
                    <div style={{ flexShrink: 0 }}>
                      {svc.imageUrl
                        ? <img src={svc.imageUrl} alt={svc.name} style={{ width: 40, height: 40, borderRadius: 8, objectFit: 'cover' }} />
                        : <div style={{ width: 40, height: 40, borderRadius: 8, background: 'rgba(232,160,180,0.1)', border: '1px solid rgba(232,160,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>✂</div>}
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ color: isCur ? '#E8A0B4' : '#FAF0F5', fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', fontFamily: '"DM Sans",sans-serif' }}>{svc.name}{isCur && ' ✦'}</div>
                      <div style={{ color: '#D4A853', fontSize: 13, fontWeight: 600, fontFamily: '"DM Sans",sans-serif' }}>Rs. {(svc.price || 0).toLocaleString()}</div>
                    </div>
                    {isSel && <div style={{ width: 20, height: 20, borderRadius: '50%', background: '#E8A0B4', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, color: 'white', flexShrink: 0 }}>✓</div>}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* ════ MAIN CONTENT ════ */}
      <div
        style={{
          position: 'relative', zIndex: 1,
          minHeight: '100vh',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '76px 16px',
          paddingBottom: selectedDrawerServices.length > 0 ? 130 : 40,
        }}
      >
        {/* ══ MOVIE-STYLE PORTRAIT CARD ══ */}
        <div
          style={{
            width: 400,
            background: 'linear-gradient(175deg, rgba(32,12,30,0.97) 0%, rgba(52,18,50,0.96) 100%)',
            border: '1px solid rgba(232,160,180,0.22)',
            borderRadius: 20,
            backdropFilter: 'blur(30px)',
            boxShadow: '0 28px 70px rgba(0,0,0,0.75), 0 0 0 1px rgba(232,160,180,0.05)',
            overflow: 'hidden',
            animation: 'cardIn 0.4s cubic-bezier(0.22,1,0.36,1)',
          }}
        >
          {/* ── POSTER IMAGE (top ~55%) ── */}
          <div style={{ position: 'relative', height: 250, overflow: 'hidden' }}>
            {service.imageUrl ? (
              <img
                src={service.imageUrl}
                alt={service.name}
                style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }}
              />
            ) : (
              <div style={{ width: '100%', height: '100%', background: 'linear-gradient(160deg, rgba(201,116,138,0.2), rgba(28,10,26,0.95))', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <span style={{ fontSize: 52, filter: 'opacity(0.3)' }}>✂</span>
              </div>
            )}

            {/* Dark gradient bottom fade */}
            <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(32,12,30,1) 0%, rgba(0,0,0,0.25) 55%, transparent 100%)' }} />

            {/* Top badges */}
            {service.category?.name && (
              <span style={{
                position: 'absolute', top: 12, left: 12,
                background: 'rgba(0,0,0,0.45)', backdropFilter: 'blur(12px)',
                border: '1px solid rgba(255,255,255,0.2)', color: '#fff',
                padding: '3px 10px', borderRadius: 30,
                fontSize: 9, letterSpacing: 2, textTransform: 'uppercase',
                fontFamily: '"DM Sans",sans-serif', fontWeight: 700,
              }}>
                {service.category.name}
              </span>
            )}
            {service.discount > 0 && (
              <span style={{
                position: 'absolute', top: 12, right: 12,
                background: 'linear-gradient(135deg, #E8A0B4, #C9748A)',
                color: '#fff', padding: '3px 10px', borderRadius: 30,
                fontSize: 10, fontWeight: 800, fontFamily: '"DM Sans",sans-serif',
                boxShadow: '0 4px 14px rgba(232,160,180,0.5)',
              }}>
                {service.discount}% OFF
              </span>
            )}

            {/* Title overlaid at bottom of image */}
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '0 16px 14px' }}>
              <h1 style={{
                fontFamily: '"Cormorant Garamond", Georgia, serif',
                fontSize: 26, fontWeight: 800,
                color: '#FFFFFF', margin: 0, lineHeight: 1.15,
                textShadow: '0 2px 12px rgba(0,0,0,0.9)',
                letterSpacing: 0.5,
              }}>
                <span ref={twRef} />
                <span style={{ borderRight: '2px solid #D4A853', animation: 'blink 1s infinite' }} />
              </h1>
            </div>
          </div>

          {/* ── INFO SECTION (bottom ~45%) ── */}
          <div style={{ padding: '14px 16px 18px', display: 'flex', flexDirection: 'column', gap: 11 }}>

            {/* Stats row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {service.duration && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.13)',
                  padding: '5px 11px', borderRadius: 30,
                }}>
                  <span style={{ fontSize: 12 }}>⏱</span>
                  <span style={{ color: '#fff', fontFamily: '"DM Sans",sans-serif', fontSize: 11, fontWeight: 700 }}>{formatDuration(service.duration)}</span>
                </div>
              )}
              <div style={{
                display: 'flex', alignItems: 'center', gap: 5,
                background: 'rgba(212,168,83,0.11)', border: '1px solid rgba(212,168,83,0.28)',
                padding: '5px 11px', borderRadius: 30,
              }}>
                <span style={{ fontSize: 12 }}>💰</span>
                <span>
                  {service.discount > 0 && (
                    <span style={{ color: 'rgba(255,255,255,0.38)', fontSize: 10, textDecoration: 'line-through', marginRight: 4 }}>
                      Rs.{(service.price || 0).toLocaleString()}
                    </span>
                  )}
                  <span style={{ color: '#D4A853', fontSize: 12, fontWeight: 800 }}>Rs.{finalPrice.toLocaleString()}</span>
                </span>
              </div>
              <div style={{
                padding: '5px 11px', borderRadius: 30,
                background: service.status === 'active' ? 'rgba(72,199,142,0.1)' : 'rgba(239,83,80,0.1)',
                border: `1px solid ${service.status === 'active' ? 'rgba(72,199,142,0.32)' : 'rgba(239,83,80,0.32)'}`,
                color: service.status === 'active' ? '#48C78E' : '#EF5350',
                fontSize: 10, fontFamily: '"DM Sans",sans-serif', fontWeight: 700,
              }}>
                {service.status === 'active' ? '● Available' : '● Unavailable'}
              </div>
            </div>

            {/* Description */}
            {service.description && (
              <div style={{
                background: 'rgba(255,255,255,0.04)',
                border: '1px solid rgba(255,255,255,0.08)',
                borderRadius: 12, padding: '10px 12px',
              }}>
                <span style={{
                  display: 'block', fontSize: 9, letterSpacing: 2, textTransform: 'uppercase',
                  color: '#C9748A', fontFamily: '"DM Sans",sans-serif', fontWeight: 700, marginBottom: 5,
                }}>About This Service</span>
                <span style={{
                  display: 'block', fontFamily: '"DM Sans",sans-serif',
                  fontSize: 12, color: 'rgba(255,255,255,0.7)', lineHeight: 1.6,
                }}>{service.description}</span>
              </div>
            )}

            {/* Thin divider */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, transparent, rgba(232,160,180,0.2))' }} />
              <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', fontFamily: '"DM Sans",sans-serif' }}>
                {subCategories.length > 0 ? 'Choose Options' : 'Book Service'}
              </span>
              <div style={{ flex: 1, height: 1, background: 'linear-gradient(90deg, rgba(232,160,180,0.2), transparent)' }} />
            </div>

            {/* Subcategories OR Book button */}
            {subCategories.length > 0 ? (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 8 }}>
                {subCategories.map((sub, i) => (
                  <SubCatCard key={sub._id || i} sub={sub} isSelected={!!selectedSubs.find(s => s._id === sub._id)} onToggle={() => toggleSubCat(sub)} />
                ))}
              </div>
            ) : (
              <button
                className="sd-book-btn"
                style={{ width: '100%', padding: '12px', fontSize: 14, borderRadius: 14 }}
                onClick={() => navigate('/booking', {
                  state: {
                    selectedService: service,
                    allSelectedServices: [service, ...selectedDrawerServices],
                    totalAmount: finalPrice + selectedDrawerServices.reduce((s, x) => s + (x.price || 0), 0),
                  }
                })}
              >
                Book Now →
              </button>
            )}

            {subCategories.length > 0 && selectedSubs.length > 0 && (
              <p style={{ color: 'rgba(255,255,255,0.4)', fontSize: 11, fontFamily: '"DM Sans",sans-serif', textAlign: 'center', margin: 0 }}>
                {selectedSubs.length} option{selectedSubs.length > 1 ? 's' : ''} selected
              </p>
            )}
          </div>
        </div>
      </div>


      {/* ════ STICKY BOTTOM BAR ════ */}
      {/* ════ STICKY BOTTOM BAR ════
           Shows when drawer services are selected
           Total = current service (finalPrice) + all selected drawer services
      ════════════════════════ */}
      {selectedDrawerServices.length > 0 && (() => {
        const drawerTotal = selectedDrawerServices.reduce((s, x) => s + (x.price || 0), 0);
        const grandTotal  = finalPrice + drawerTotal;
        const allServices = [service, ...selectedDrawerServices];
        return (
          <div
            style={{
              position: 'fixed', bottom: 0, left: 0, width: '100%',
              background: 'rgba(12,4,10,0.97)', backdropFilter: 'blur(20px)',
              borderTop: '1px solid rgba(232,160,180,0.2)',
              padding: '10px 20px', zIndex: 2000,
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12,
              animation: 'slideUp 0.35s ease',
            }}
          >
            {/* Left — service pills */}
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ color: 'rgba(255,255,255,0.55)', fontFamily: '"DM Sans",sans-serif', fontSize: 10, marginBottom: 4, fontWeight: 600, letterSpacing: 1 }}>
                {allServices.length} SERVICE{allServices.length > 1 ? 'S' : ''} SELECTED
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                {/* Current service pill */}
                <span style={{ background: 'rgba(201,116,138,0.2)', border: '1px solid rgba(201,116,138,0.4)', color: '#E8A0B4', padding: '2px 8px', borderRadius: 20, fontSize: 10, fontFamily: '"DM Sans",sans-serif', fontWeight: 600 }}>
                  {service.name} — Rs. {finalPrice.toLocaleString()}
                </span>
                {/* Drawer service pills */}
                {selectedDrawerServices.map(s => (
                  <span key={s._id} style={{ background: 'rgba(212,168,83,0.15)', border: '1px solid rgba(212,168,83,0.3)', color: '#D4A853', padding: '2px 8px', borderRadius: 20, fontSize: 10, fontFamily: '"DM Sans",sans-serif', fontWeight: 600 }}>
                    {s.name} — Rs. {(s.price || 0).toLocaleString()}
                  </span>
                ))}
              </div>
            </div>
            {/* Right — total + book */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexShrink: 0 }}>
              <div>
                <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: 9, fontFamily: '"DM Sans",sans-serif', letterSpacing: 1, fontWeight: 700 }}>TOTAL</div>
                <div style={{ color: '#D4A853', fontSize: 20, fontWeight: 800, fontFamily: '"DM Sans",sans-serif' }}>Rs. {grandTotal.toLocaleString()}</div>
              </div>
              <button
                className="sd-book-btn"
                style={{ padding: '9px 22px', fontSize: 13 }}
                onClick={() => navigate('/booking', { state: { selectedService: service, allSelectedServices: allServices, totalAmount: grandTotal } })}
              >
                Book Now →
              </button>
            </div>
          </div>
        );
      })()}
    </PageTransition>
  );
}

/* ── SubCatCard ─────────────────────────────────────────────── */
function SubCatCard({ sub, isSelected, onToggle }) {
  const [hovered, setHovered] = useState(false);
  return (
    <div
      className={`sd-subcat-card ${isSelected ? 'selected' : ''}`}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onClick={onToggle}
    >
      {isSelected && (
        <div style={{ position: 'absolute', top: 10, right: 10, zIndex: 5, width: 26, height: 26, borderRadius: '50%', background: 'linear-gradient(135deg,#E8A0B4,#C9748A)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12, boxShadow: '0 2px 8px rgba(232,160,180,0.5)' }}>✓</div>
      )}
      <div style={{ height: 120, overflow: 'hidden' }}>
        {sub.imageUrl ? (
          <img src={sub.imageUrl} alt={sub.name} loading="lazy" style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.45s ease', transform: hovered || isSelected ? 'scale(1.07)' : 'scale(1)' }} />
        ) : (
          <div style={{ width: '100%', height: '100%', background: 'linear-gradient(135deg,rgba(232,160,180,0.08),rgba(45,21,48,0.6))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>
            <span style={{ color: 'rgba(232,160,180,0.3)' }}>✂</span>
          </div>
        )}
      </div>
      <div style={{ padding: '12px 14px' }}>
        <div style={{ fontFamily: '"Cormorant Garamond",serif', fontSize: 16, color: '#FFFFFF', marginBottom: 4, fontWeight: 700 }}>{sub.name}</div>
        {sub.description && <div style={{ fontFamily: '"DM Sans",sans-serif', fontSize: 11, color: 'rgba(255,255,255,0.55)', marginBottom: 8, lineHeight: 1.5, fontWeight: 500 }}>{sub.description}</div>}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          {sub.duration && <span style={{ fontSize: 11, color: 'rgba(255,255,255,0.5)', fontFamily: '"DM Sans",sans-serif', fontWeight: 600 }}>⏱ {formatDuration(sub.duration)}</span>}
          <span style={{ color: '#D4A853', fontSize: 15, fontWeight: 800, fontFamily: '"DM Sans",sans-serif', marginLeft: 'auto' }}>Rs. {(sub.price || 0).toLocaleString()}</span>
        </div>
      </div>
    </div>
  );
}

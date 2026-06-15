import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { getCustomerUser, logoutCustomer } from '../utils/customerAuth';

const NAV_LINKS = [
  { label: 'Home',        to: '/' },
  { label: 'Services',    to: '/services' },
  { label: 'Deals',       to: '/deals' },
  { label: 'Shop',        to: '/shop' },
  { label: 'Track Order', to: '/track-order' },
  { label: 'My Account',  to: '/my-console' },
];

export default function Navbar() {
  const [scrolled,       setScrolled]       = useState(false);
  const [mobileOpen,     setMobileOpen]     = useState(false);
  const [portalOpen,     setPortalOpen]     = useState(false);
  const [customerOpen,   setCustomerOpen]   = useState(false);
  const [customer,       setCustomer]       = useState(getCustomerUser);
  const location  = useLocation();
  const navigate  = useNavigate();
  const portalRef = useRef(null);
  const custRef   = useRef(null);

  // Re-check customer on every route change
  useEffect(() => { setCustomer(getCustomerUser()); }, [location]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); setPortalOpen(false); setCustomerOpen(false); }, [location]);

  useEffect(() => {
    const handler = (e) => {
      if (portalRef.current && !portalRef.current.contains(e.target)) setPortalOpen(false);
      if (custRef.current && !custRef.current.contains(e.target)) setCustomerOpen(false);
    };
    if (portalOpen || customerOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [portalOpen, customerOpen]);

  const isActive = (to) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  const isLightPage = ['/services', '/deals', '/booking', '/shop', '/track-order']
    .some(path => location.pathname.startsWith(path));

  return (
    <>
      <nav className={`nb-root ${scrolled || isLightPage ? 'nb-scrolled' : ''} ${isLightPage ? 'nb-dark-forced' : ''}`}>
        <div className="nb-inner">

          {/* ── Logo ── */}
          <Link to="/" className="nb-logo">
            <span className="nb-logo-icon">✦</span>
            <span className="nb-logo-text">
              <span className="nb-logo-beauty">Beautify</span>
              <span className="nb-logo-hub">Hub</span>
            </span>
          </Link>

          {/* ── Desktop links ── */}
          <div className="nb-links">
            {NAV_LINKS.map(({ label, to }) => (
              <Link
                key={label}
                to={to}
                className={`nb-link ${isActive(to) ? 'nb-link-active' : ''}`}
              >
                {label}
                <span className="nb-link-line" />
              </Link>
            ))}
          </div>

          {/* ── Book Now CTA ── */}
          <div className="nb-right">
            <Link to="/booking" className="nb-book-btn">
              Book Now
            </Link>

            {/* ── Customer Avatar (when logged in) ── */}
            {customer && (
              <div ref={custRef} style={{ position: 'relative', marginLeft: 8 }}>
                <button
                  onClick={() => setCustomerOpen(p => !p)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: 0, display: 'flex', alignItems: 'center', gap: 8 }}
                  title={customer.name}
                >
                  {customer.picture
                    ? <img src={customer.picture} alt={customer.name} style={{ width: 36, height: 36, borderRadius: '50%', border: '2px solid var(--accent-rose)', objectFit: 'cover', transition: 'box-shadow 0.2s' }} />
                    : <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, fontSize: '0.9rem', color: '#fff', border: '2px solid var(--accent-rose)' }}>
                        {customer.name?.[0]?.toUpperCase()}
                      </div>
                  }
                </button>

                {/* Dropdown */}
                {customerOpen && (
                  <div style={{ position: 'absolute', top: 'calc(100% + 12px)', right: 0, background: 'rgba(20,8,26,0.97)', border: '1px solid rgba(232,160,180,0.2)', borderRadius: 14, padding: '10px 0', minWidth: 200, boxShadow: '0 12px 40px rgba(0,0,0,0.5)', zIndex: 2000, backdropFilter: 'blur(20px)' }}>
                    <div style={{ padding: '10px 16px 12px', borderBottom: '1px solid rgba(232,160,180,0.1)' }}>
                      <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>{customer.name}</div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>@{customer.username}</div>
                    </div>
                    <Link to="/my-console" style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', color: 'var(--text-secondary)', textDecoration: 'none', fontSize: '0.85rem', transition: 'background 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(232,160,180,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                    >
                      My Console
                    </Link>
                    <button
                      onClick={() => { logoutCustomer(); setCustomer(null); setCustomerOpen(false); navigate('/'); }}
                      style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 16px', color: '#EF5350', background: 'none', border: 'none', width: '100%', fontSize: '0.85rem', cursor: 'pointer', transition: 'background 0.2s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,83,80,0.08)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                    >
                      Logout
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Mobile hamburger */}
            <button
              className="nb-mobile-toggle"
              onClick={() => setMobileOpen(p => !p)}
              aria-label="Toggle menu"
            >
              <span className={`nb-toggle-bar ${mobileOpen ? 'open' : ''}`} />
              <span className={`nb-toggle-bar ${mobileOpen ? 'open' : ''}`} />
              <span className={`nb-toggle-bar ${mobileOpen ? 'open' : ''}`} />
            </button>
          </div>
        </div>

        {/* ── Mobile dropdown ── */}
        {mobileOpen && (
          <div 
            style={{ position: 'fixed', inset: 0, zIndex: -1, background: 'rgba(0,0,0,0.5)' }} 
            onClick={() => setMobileOpen(false)} 
          />
        )}
        <div className={`nb-mobile-menu ${mobileOpen ? 'nb-mobile-open' : ''}`}>
          {NAV_LINKS.map(({ label, to }) => (
            <Link
              key={label}
              to={to}
              className={`nb-mobile-link ${isActive(to) ? 'nb-mobile-active' : ''}`}
            >
              {label}
            </Link>
          ))}
          <Link to="/booking" className="nb-mobile-book">Book Now</Link>
        </div>
      </nav>

      {/* ══ Staff / Admin Portal ══ */}
      <div ref={portalRef} className="staff-portal-wrapper">
        <button
          className="staff-portal-trigger"
          onClick={() => setPortalOpen(p => !p)}
          aria-label="Staff & Admin Portal"
        >
          <div className={`burger-lines ${portalOpen ? 'open' : ''}`}>
            <span className="burger-line" />
            <span className="burger-line" />
            <span className="burger-line" />
          </div>
          <span className="portal-label">Portal</span>
        </button>

        <div className={`staff-portal-panel ${portalOpen ? 'panel-open' : ''}`}>
          <div className="portal-header">
            <span style={{ fontSize: '1.3rem' }}>⚙</span>
            <div>
              <p style={{ fontFamily: 'Cormorant Garamond', fontSize: 22, fontWeight: 700, background: 'linear-gradient(135deg, #C9748A, #D4A853)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: 0, lineHeight: 1.3 }}>Royal Beauty Saloon</p>
              <p style={{ fontSize: 13, color: '#8B6070', fontFamily: 'DM Sans', margin: 0 }}>Authorized Access Only</p>
            </div>
            <button className="portal-close-btn" onClick={() => setPortalOpen(false)}>✕</button>
          </div>

          <div className="portal-divider" />

          <Link to="/admin/login" className="portal-option admin-option">
            <div className="portal-option-icon admin-icon">🏢</div>
            <div className="portal-option-text">
              <span className="portal-option-title">Admin Panel</span>
              <span className="portal-option-desc">Full system access &amp; management</span>
            </div>
            <span className="portal-option-arrow">›</span>
          </Link>

          <Link to="/staff/login" className="portal-option staff-option">
            <div className="portal-option-icon staff-icon">👤</div>
            <div className="portal-option-text">
              <span className="portal-option-title">Staff Login</span>
              <span className="portal-option-desc">View bookings &amp; manage schedule</span>
            </div>
            <span className="portal-option-arrow">›</span>
          </Link>

          <Link to="/finance/login" className="portal-option" style={{ '--opt-clr': '#D4A853', '--opt-bg': 'rgba(212,168,83,0.08)' }}>
            <div className="portal-option-icon" style={{ background: 'rgba(212,168,83,0.12)', color: '#D4A853', border: '1px solid rgba(212,168,83,0.25)' }}>💰</div>
            <div className="portal-option-text">
              <span className="portal-option-title" style={{ color: '#D4A853' }}>Finance Login</span>
              <span className="portal-option-desc">Revenue, salary &amp; expense tracking</span>
            </div>
            <span className="portal-option-arrow">›</span>
          </Link>

          <div className="portal-footer">
            <span>🔒</span>
            <span>Authorized personnel only</span>
          </div>
        </div>
      </div>
    </>
  );
}

import { useState, useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaBriefcase, FaUserTie, FaTimes, FaChevronRight, FaShieldAlt } from 'react-icons/fa';
import { MdAdminPanelSettings } from 'react-icons/md';

const NAV_LINKS = [
  { label: 'Home',     to: '/' },
  { label: 'Services', to: '/services' },
  { label: 'Deals',    to: '/deals' },
];

export default function Navbar() {
  const [scrolled,    setScrolled]    = useState(false);
  const [mobileOpen,  setMobileOpen]  = useState(false);
  const [portalOpen,  setPortalOpen]  = useState(false);
  const location  = useLocation();
  const portalRef = useRef(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 60);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => { setMobileOpen(false); setPortalOpen(false); }, [location]);

  useEffect(() => {
    const handler = (e) => {
      if (portalRef.current && !portalRef.current.contains(e.target)) setPortalOpen(false);
    };
    if (portalOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [portalOpen]);

  const isActive = (to) =>
    to === '/' ? location.pathname === '/' : location.pathname.startsWith(to);

  const isLightPage = ['/services', '/deals', '/booking']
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
            <MdAdminPanelSettings size={22} color="var(--accent-rose)" />
            <div>
              <p style={{ fontFamily: 'Cormorant Garamond', fontSize: 22, fontWeight: 700, background: 'linear-gradient(135deg, #C9748A, #D4A853)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: 0, lineHeight: 1.3 }}>Royal Beauty Saloon</p>
              <p style={{ fontSize: 13, color: '#8B6070', fontFamily: 'DM Sans', margin: 0 }}>Authorized Access Only</p>
            </div>
            <button className="portal-close-btn" onClick={() => setPortalOpen(false)}>
              <FaTimes size={12} />
            </button>
          </div>

          <div className="portal-divider" />

          <Link to="/admin/login" className="portal-option admin-option">
            <div className="portal-option-icon admin-icon"><FaBriefcase size={18} /></div>
            <div className="portal-option-text">
              <span className="portal-option-title">Admin Panel</span>
              <span className="portal-option-desc">Full system access &amp; management</span>
            </div>
            <FaChevronRight size={11} className="portal-option-arrow" />
          </Link>

          <Link to="/staff/login" className="portal-option staff-option">
            <div className="portal-option-icon staff-icon"><FaUserTie size={18} /></div>
            <div className="portal-option-text">
              <span className="portal-option-title">Staff Login</span>
              <span className="portal-option-desc">View bookings &amp; manage schedule</span>
            </div>
            <FaChevronRight size={11} className="portal-option-arrow" />
          </Link>

          <div className="portal-footer">
            <FaShieldAlt size={10} />
            <span>Authorized personnel only</span>
          </div>
        </div>
      </div>
    </>
  );
}

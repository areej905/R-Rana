import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { FaMapMarkerAlt, FaPhone, FaEnvelope, FaClock } from 'react-icons/fa'
import API from '../utils/api'

const quickLinks = [
  { name: 'Home',     path: '/' },
  { name: 'Services', path: '/services' },
  { name: 'Deals',    path: '/deals' },
  { name: 'Book Now', path: '/booking' },
]

const contactItems = [
  { icon: FaMapMarkerAlt, text: 'Burewala, Punjab, Pakistan' },
  { icon: FaPhone,        text: '0300-1234567' },
  { icon: FaEnvelope,     text: 'info@beautifyhub.com' },
]

export default function Footer() {
  const [services, setServices] = useState([])

  useEffect(() => {
    API.get('/services')
      .then(res => {
        const all = res.data.data || res.data || []
        setServices(all.slice(0, 5))
      })
      .catch(() => {})
  }, [])

  return (
    <footer className="footer-premium">
      {/* ── Decorative background elements ── */}
      <div className="footer-circle-1" />
      <div className="footer-circle-2" />
      <div className="footer-dot-grid" />

      <div className="container" style={{ position: 'relative', zIndex: 1 }}>
        <div className="row g-5" style={{ paddingBottom: 8 }}>

          {/* ── Column 1: Brand ── */}
          <div className="col-lg-4">
            <div className="footer-logo">✦ Beautify Hub</div>
            <p className="footer-tagline">Where beauty meets luxury</p>
            <p className="footer-desc">
              Premium salon services in Burewala, Pakistan.<br />
              Your beauty is our passion.
            </p>
            <div className="footer-divider" />
          </div>

          {/* ── Column 2: Quick Links ── */}
          <div className="col-lg-2 col-6">
            <h5 className="footer-col-heading">
              Quick Links
              <span className="footer-heading-line" />
            </h5>
            {quickLinks.map(link => (
              <div key={link.name} style={{ marginBottom: 12 }}>
                <Link
                  to={link.path}
                  className="footer-link"
                  onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                >
                  {link.name}
                </Link>
              </div>
            ))}
          </div>

          {/* ── Column 3: Services (API data) ── */}
          <div className="col-lg-3 col-6">
            <h5 className="footer-col-heading">
              Our Services
              <span className="footer-heading-line" />
            </h5>
            {services.length > 0 ? (
              services.map(service => (
                <div key={service._id} style={{ marginBottom: 12 }}>
                  <Link
                    to="/services"
                    className="footer-link"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                  >
                    → {service.name}
                  </Link>
                </div>
              ))
            ) : (
              <p style={{ color: '#8B6070', fontSize: 13, margin: 0 }}>No services yet</p>
            )}
          </div>

          {/* ── Column 4: Contact ── */}
          <div className="col-lg-3">
            <h5 className="footer-col-heading">
              Get In Touch
              <span className="footer-heading-line" />
            </h5>

            {contactItems.map(({ icon: Icon, text }, i) => (
              <div key={i} className="footer-contact-item">
                <div className="footer-contact-icon">
                  <Icon style={{ color: '#C9748A', fontSize: 14 }} />
                </div>
                <span className="footer-contact-text">{text}</span>
              </div>
            ))}

            {/* Business hours box */}
            <div className="footer-hours-box">
              <div style={{ color: '#D4A8B8', fontSize: 13, marginBottom: 8 }}>
                <FaClock style={{ color: '#C9748A', marginRight: 8, fontSize: 12 }} />
                Mon–Sat: 9AM – 8PM
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="footer-status-dot" />
                <span style={{ color: '#4CAF50', fontSize: 12, fontWeight: 600, fontFamily: '"DM Sans", sans-serif' }}>
                  Currently Open
                </span>
              </div>
            </div>
          </div>

        </div>

        {/* ── Bottom bar ── */}
        <div className="footer-bottom-bar">
          <span>© 2026 Beautify Hub. All rights reserved.</span>
          <span>
            Made with{' '}
            <span style={{ color: '#C9748A', fontSize: 14 }}>♥</span>
            {' '}for Royal Beauty Saloon
          </span>
        </div>
      </div>
    </footer>
  )
}
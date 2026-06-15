import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import API from '../utils/api'
import { getCached } from '../utils/dataCache'

const quickLinks = [
  { name: 'Home',     path: '/' },
  { name: 'Services', path: '/services' },
  { name: 'Deals',    path: '/deals' },
  { name: 'Book Now', path: '/booking' },
]

export default function Footer() {
  const [categories, setCategories] = useState(() => {
    const cached = getCached('categoriesCache') || []
    return [...cached].filter(c => c.status === 'active').slice(0, 6)
  })

  const [contactInfo, setContactInfo] = useState({
    email: 'info@beautifyhub.com',
    phone: '0300-1234567'
  })

  useEffect(() => {
    API.get('/services/categories/all')
      .then(res => {
        const all = res.data.data || res.data || []
        setCategories([...all].filter(c => c.status === 'active').slice(0, 6))
      })
      .catch(() => {})

    API.get('/auth/contact-info')
      .then(res => {
        if (res.data.success) {
          setContactInfo({
            email: res.data.email,
            phone: res.data.phone
          })
        }
      })
      .catch(() => {})
  }, [])

  const dynamicContactItems = [
    { icon: '📍', text: 'Burewala, Punjab, Pakistan' },
    { icon: '📞', text: contactInfo.phone },
    { icon: '✉️', text: contactInfo.email },
  ]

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
                  onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })}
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
            {categories.length > 0 ? (
              categories.map(category => (
                <div key={category._id} style={{ marginBottom: 12 }}>
                  <Link
                    to="/services"
                    state={{ filterCategory: category.name }}
                    className="footer-link"
                    onClick={() => window.scrollTo({ top: 0, behavior: 'instant' })}
                  >
                    → {category.name}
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

            {dynamicContactItems.map(({ icon, text }, i) => (
              <div key={i} className="footer-contact-item">
                <div className="footer-contact-icon" style={{ fontSize: '0.9rem' }}>
                  {icon}
                </div>
                <span className="footer-contact-text">{text}</span>
              </div>
            ))}

            {/* Business hours box */}
            <div className="footer-hours-box">
              <div style={{ color: '#D4A8B8', fontSize: 13, marginBottom: 8 }}>
                ⏰ Mon–Sat: 10AM – 8PM
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="footer-status-dot" style={{ backgroundColor: new Date().getHours() >= 10 && new Date().getHours() < 20 ? '#4CAF50' : '#EF5350' }} />
                <span style={{ color: new Date().getHours() >= 10 && new Date().getHours() < 20 ? '#4CAF50' : '#EF5350', fontSize: 12, fontWeight: 600, fontFamily: '"DM Sans", sans-serif' }}>
                  {new Date().getHours() >= 10 && new Date().getHours() < 20 ? 'Currently Open' : 'Currently Closed'}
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
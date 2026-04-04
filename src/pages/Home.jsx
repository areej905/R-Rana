import { useState, useEffect, useMemo, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FaStar, FaGem, FaUserTie, FaCalendarAlt, FaPercent, FaChevronLeft, FaChevronRight, FaArrowRight } from 'react-icons/fa';
import PageTransition from '../components/PageTransition';
import ServicesBentoGrid from '../components/ServicesBentoGrid';
import API from '../utils/api';


const testimonials = [
  { name: 'Amina Tariq',  review: 'Absolutely stunning bridal makeup! The team made my wedding day truly magical.', rating: 5 },
  { name: 'Rabia Butt',   review: 'Best salon experience in Burewala. The gold facial left my skin glowing for weeks!', rating: 5 },
  { name: 'Nadia Shah',   review: 'Professional staff and luxurious ambiance. Their aromatherapy massage is divine.', rating: 4 },
  { name: 'Saira Malik',  review: 'The nail art here is incredible! So creative and the designs last for weeks.', rating: 5 },
];

const whyChooseUs = [
  { icon: FaGem,          title: 'Premium Products',  desc: 'We use only the finest international beauty products for exceptional results.' },
  { icon: FaUserTie,      title: 'Expert Staff',       desc: 'Our skilled professionals bring years of experience and artistic vision.' },
  { icon: FaCalendarAlt,  title: 'Easy Booking',       desc: 'Book appointments online with our simple, stress-free process.' },
  { icon: FaPercent,      title: 'Best Deals',         desc: 'Enjoy exclusive packages and seasonal deals for premium savings.' },
];

const HOME_SEQUENCES = ['Royal Beauty Saloon', 'Burewala, Pakistan'];

export default function Home() {
  const navigate = useNavigate();
  const [testimonialIndex, setTestimonialIndex] = useState(0);
  const [previewServices,  setPreviewServices]  = useState([]);
  const [previewDeals,     setPreviewDeals]     = useState([]);
  const [currentSlide, setCurrentSlide] = useState(0);
  const twRef = useRef(null);

  const heroImages = [
    'https://images.unsplash.com/photo-1560066984-138dadb4c035?w=1600&q=80',
    'https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?w=1600&q=80',
    'https://images.unsplash.com/photo-1487412947147-5cebf100ffc2?w=1600&q=80',
    'https://images.unsplash.com/photo-1562322140-8baeececf3df?w=1600&q=80',
    'https://images.unsplash.com/photo-1595476108010-b4d1f102b1b1?w=1600&q=80'
  ];

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide(prev => 
        prev === heroImages.length - 1 ? 0 : prev + 1
      )
    }, 4000)
    return () => clearInterval(timer)
  }, []);

  // Smooth cycling typewriter — direct DOM, zero React re-renders
  useEffect(() => {
    const el = twRef.current;
    if (!el) return;
    let seqIdx = 0, charIdx = 0, deleting = false, timer;
    const tick = () => {
      const word = HOME_SEQUENCES[seqIdx];
      if (!deleting) {
        el.textContent = word.slice(0, ++charIdx);
        if (charIdx === word.length) {
          timer = setTimeout(() => { deleting = true; tick(); }, 2000);
          return;
        }
      } else {
        el.textContent = word.slice(0, --charIdx);
        if (charIdx === 0) {
          deleting = false;
          seqIdx = (seqIdx + 1) % HOME_SEQUENCES.length;
          timer = setTimeout(tick, 350);
          return;
        }
      }
      timer = setTimeout(tick, deleting ? 40 : 80);
    };
    timer = setTimeout(tick, 80);
    return () => clearTimeout(timer);
  }, []);



  // Fetch data
  useEffect(() => {
    Promise.all([API.get('/services'), API.get('/deals')]).then(([sRes, dRes]) => {
      setPreviewServices((sRes.data.data || sRes.data).filter(s => s.status === 'active').slice(0, 6));
      setPreviewDeals((dRes.data.data || dRes.data).filter(d => d.status === 'active').slice(0, 3));
    }).catch(() => {});
  }, []);

  const petals = useMemo(() => Array.from({ length: 10 }, (_, i) => ({
    id: i,
    left: `${Math.random() * 100}%`,
    top:  `${60 + Math.random() * 40}%`,
    delay:    `${Math.random() * 8}s`,
    duration: `${6 + Math.random() * 4}s`,
    size:     `${8 + Math.random() * 8}px`,
  })), []);

  return (
    <PageTransition>

      {/* ══════════════════════════════════════════════════════════
          SECTION 1 — Full-bleed hero slideshow with typewriter
      ══════════════════════════════════════════════════════════ */}
      <style>{`
        @keyframes blink { 50% { border-color: transparent } }
        @media (max-width: 768px) {
          .hero-content-inner { padding: 0 24px !important; }
          .hero-typewriter-h1 { font-size: clamp(36px, 8vw, 64px) !important; }
          .hero-sub-h2 { font-size: clamp(22px, 5vw, 40px) !important; }
        }
      `}</style>

      <section style={{
        position: 'relative',
        width: '100%',
        height: '100vh',
        marginTop: 0,
        paddingTop: 0,
        overflow: 'hidden',
      }}>
        {/* Slide images — each fills entire section */}
        {heroImages.map((img, index) => (
          <div key={index} style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            backgroundImage: `url(${img})`,
            backgroundSize: 'cover',
            backgroundPosition: 'center center',
            backgroundRepeat: 'no-repeat',
            opacity: currentSlide === index ? 1 : 0,
            transition: 'opacity 1.2s ease-in-out',
            zIndex: currentSlide === index ? 1 : 0,
          }} />
        ))}

        {/* Dark overlay */}
        <div style={{
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          background: 'rgba(28,10,26,0.55)',
          zIndex: 2,
        }} />

        {/* Hero content — full overlay, centered */}
        <div
          className="hero-content-inner"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            zIndex: 3,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'flex-start',
            padding: '0 60px',
          }}
        >
          {/* Petals */}
          {petals.map(p => (
            <div key={p.id} className="petal"
              style={{ left: p.left, top: p.top, animationDelay: p.delay, animationDuration: p.duration, width: p.size, height: p.size, zIndex: 2 }} />
          ))}

          {/* Typewriter heading */}
          <h1
            className="hero-typewriter-h1"
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 'clamp(52px, 9vw, 110px)',
              fontWeight: 800,
              letterSpacing: '2px',
              textTransform: 'uppercase',
              color: 'var(--accent-rose)',
              lineHeight: 1,
              marginBottom: 16,
              position: 'relative',
              zIndex: 3,
              textShadow: '0 2px 30px rgba(0,0,0,0.5)',
              minHeight: '1.1em',
            }}
          >
            <span ref={twRef}></span>
            <span style={{ borderRight: '3px solid var(--accent-gold)', animation: 'blink 1s infinite' }}></span>
          </h1>


          {/* Sub-heading */}
          <h2
            className="hero-sub-h2"
            style={{
              fontFamily: '"Cormorant Garamond", Georgia, serif',
              fontSize: 'clamp(28px, 4.5vw, 60px)',
              fontWeight: 700,
              color: '#FFFFFF',
              lineHeight: 1.1,
              marginBottom: 14,
              textTransform: 'uppercase',
              textShadow: '0 2px 20px rgba(0,0,0,0.4)',
            }}
          >
            Beauty Experience<br />Like No Other
          </h2>

          <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 14, color: 'rgba(255,255,255,0.82)', marginBottom: 26, maxWidth: 360 }}>
            Our talented specialists are ready to make you feel beautiful.
          </p>

          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
            <button
              onClick={() => navigate('/booking')}
              style={{
                padding: '11px 26px', borderRadius: 30,
                background: 'var(--gradient-rose)',
                border: 'none', color: '#fff',
                fontFamily: '"DM Sans", sans-serif', fontSize: 14, fontWeight: 600,
                cursor: 'pointer', transition: 'all 0.25s',
                display: 'flex', alignItems: 'center', gap: 8,
              }}
              onMouseEnter={e => e.currentTarget.style.opacity = '0.88'}
              onMouseLeave={e => e.currentTarget.style.opacity = '1'}
            >
              Book Now <FaArrowRight style={{ fontSize: 11 }} />
            </button>
            <button
              onClick={() => navigate('/services')}
              style={{
                padding: '11px 26px', borderRadius: 30,
                border: '1.5px solid rgba(255,255,255,0.6)',
                background: 'transparent', color: '#fff',
                fontFamily: '"DM Sans", sans-serif', fontSize: 14,
                cursor: 'pointer', transition: 'all 0.25s',
              }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.15)'}
              onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
            >
              Our Services
            </button>
          </div>
        </div>

        {/* Slide indicators — bottom center */}
        <div style={{
          position: 'absolute',
          bottom: 30,
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 8,
          zIndex: 4,
        }}>
          {heroImages.map((_, index) => (
            <div
              key={index}
              onClick={() => setCurrentSlide(index)}
              style={{
                width: currentSlide === index ? 24 : 8,
                height: 8,
                borderRadius: 4,
                background: currentSlide === index
                  ? 'var(--accent-rose)'
                  : 'rgba(255,255,255,0.3)',
                cursor: 'pointer',
                transition: 'all 0.3s ease',
              }}
            />
          ))}
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 3 — Why Choose Us (4-column premium cards)
      ══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', background: 'var(--bg-primary)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 48 }} data-aos="fade-up">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, transparent, #C9748A)' }} />
              <span
                style={{ fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: '#C9748A', fontFamily: 'DM Sans', fontWeight: 600, padding: '6px 16px', borderRadius: 20, border: '1px solid rgba(201,116,138,0.3)', background: 'rgba(201,116,138,0.06)', cursor: 'default', transition: 'all 0.3s ease', display: 'inline-block' }}
                onMouseEnter={e => { e.target.style.background = 'rgba(201,116,138,0.15)'; e.target.style.borderColor = 'rgba(201,116,138,0.6)'; e.target.style.color = '#D4A853'; e.target.style.letterSpacing = '4px'; }}
                onMouseLeave={e => { e.target.style.background = 'rgba(201,116,138,0.06)'; e.target.style.borderColor = 'rgba(201,116,138,0.3)'; e.target.style.color = '#C9748A'; e.target.style.letterSpacing = '3px'; }}
              >OUR PROMISE</span>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, #C9748A, transparent)' }} />
            </div>
            <h2 style={{ fontFamily: 'Cormorant Garamond', fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, background: 'linear-gradient(135deg, #C9748A 0%, #D4A853 50%, #9B4F9E 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: 0, lineHeight: 1.2, display: 'inline-block' }}>Why Choose Us</h2>
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 20 }}>
            {whyChooseUs.map((item, i) => (
              <div
                key={i}
                className="why-card"
                data-aos="fade-up"
                data-aos-delay={i * 90}
              >
                <div className="why-card-icon-wrap">
                  <item.icon className="why-card-icon" />
                  <div className="why-card-icon-glow" />
                </div>
                <h4 className="why-card-title">{item.title}</h4>
                <p className="why-card-desc">{item.desc}</p>
                <div className="why-card-line" />
              </div>
            ))}
          </div>
        </div>

        <style>{`
          .why-card {
            position: relative;
            background: rgba(255,255,255,0.75);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(212,96,122,0.14);
            border-radius: 22px;
            padding: 36px 24px 28px;
            text-align: center;
            cursor: default;
            overflow: hidden;
            transition: transform 0.35s cubic-bezier(0.175,0.885,0.32,1.275),
                        box-shadow 0.35s ease,
                        border-color 0.35s ease;
          }
          .why-card::before {
            content: '';
            position: absolute;
            inset: 0;
            background: linear-gradient(145deg, rgba(232,160,180,0.08) 0%, rgba(255,245,249,0.0) 60%);
            border-radius: 22px;
            opacity: 0;
            transition: opacity 0.4s;
          }
          .why-card:hover::before { opacity: 1; }
          .why-card:hover {
            transform: translateY(-10px);
            border-color: rgba(212,96,122,0.38);
            box-shadow: 0 20px 50px rgba(212,96,122,0.14), 0 4px 16px rgba(212,96,122,0.08);
          }

          /* Gradient top edge line */
          .why-card::after {
            content: '';
            position: absolute;
            top: 0; left: 10%; right: 10%;
            height: 2px;
            background: linear-gradient(90deg, transparent, var(--accent-rose), transparent);
            border-radius: 0 0 4px 4px;
            opacity: 0;
            transition: opacity 0.35s;
          }
          .why-card:hover::after { opacity: 1; }

          .why-card-icon-wrap {
            position: relative;
            width: 64px;
            height: 64px;
            margin: 0 auto 20px;
            display: flex;
            align-items: center;
            justify-content: center;
          }
          .why-card-icon {
            font-size: 1.7rem;
            color: var(--accent-rose);
            position: relative;
            z-index: 1;
            transition: transform 0.35s cubic-bezier(0.175,0.885,0.32,1.275), color 0.3s;
          }
          .why-card:hover .why-card-icon {
            transform: scale(1.2) rotate(-6deg);
            color: var(--accent-deep-rose);
          }
          .why-card-icon-glow {
            position: absolute;
            inset: 0;
            border-radius: 50%;
            background: radial-gradient(circle, rgba(212,96,122,0.18) 0%, transparent 70%);
            transform: scale(0.6);
            transition: transform 0.4s ease, opacity 0.4s;
            opacity: 0;
          }
          .why-card:hover .why-card-icon-glow {
            transform: scale(1.4);
            opacity: 1;
          }

          .why-card-title {
            font-family: 'Cormorant Garamond', Georgia, serif;
            font-size: 1.15rem;
            font-weight: 700;
            color: var(--text-primary);
            margin-bottom: 10px;
            transition: color 0.3s;
          }
          .why-card:hover .why-card-title { color: var(--accent-rose); }

          .why-card-desc {
            color: var(--text-secondary);
            font-size: 0.82rem;
            line-height: 1.65;
            margin: 0;
          }

          .why-card-line {
            width: 0;
            height: 2px;
            background: var(--gradient-rose);
            border-radius: 2px;
            margin: 16px auto 0;
            transition: width 0.4s cubic-bezier(0.4,0,0.2,1);
          }
          .why-card:hover .why-card-line { width: 40px; }

          @media (max-width: 900px) {
            .why-card { grid-column: span 2; }
            section .why-grid { grid-template-columns: repeat(2,1fr); }
          }
          @media (max-width: 540px) {
            .why-card { grid-column: span 1; }
          }
        `}</style>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 4 — Services (Bento Grid)
      ══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', background: 'var(--bg-secondary)' }}>
        <div className="container">
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 28, flexWrap: 'wrap', gap: 16 }} data-aos="fade-up">
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, transparent, #C9748A)' }} />
                <span
                  style={{ fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: '#C9748A', fontFamily: 'DM Sans', fontWeight: 600, padding: '6px 16px', borderRadius: 20, border: '1px solid rgba(201,116,138,0.3)', background: 'rgba(201,116,138,0.06)', cursor: 'default', transition: 'all 0.3s ease', display: 'inline-block' }}
                  onMouseEnter={e => { e.target.style.background = 'rgba(201,116,138,0.15)'; e.target.style.borderColor = 'rgba(201,116,138,0.6)'; e.target.style.color = '#D4A853'; e.target.style.letterSpacing = '4px'; }}
                  onMouseLeave={e => { e.target.style.background = 'rgba(201,116,138,0.06)'; e.target.style.borderColor = 'rgba(201,116,138,0.3)'; e.target.style.color = '#C9748A'; e.target.style.letterSpacing = '3px'; }}
                >WHAT WE OFFER</span>
                <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, #C9748A, transparent)' }} />
              </div>
              <h2 style={{ fontFamily: 'Cormorant Garamond', fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, background: 'linear-gradient(135deg, #C9748A 0%, #D4A853 50%, #9B4F9E 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: 0, lineHeight: 1.2, display: 'inline-block' }}>Our Signature Services</h2>
            </div>
            <button
              onClick={() => navigate('/services')}
              style={{ padding: '10px 24px', borderRadius: 30, border: '1.5px solid rgba(212,96,122,0.4)', background: 'transparent', color: 'var(--text-primary)', fontFamily: '"DM Sans", sans-serif', fontSize: 14, cursor: 'pointer', transition: 'all 0.3s', whiteSpace: 'nowrap' }}
              onMouseEnter={e => { e.currentTarget.style.background = 'var(--gradient-rose)'; e.currentTarget.style.color = '#fff'; e.currentTarget.style.borderColor = 'transparent'; }}
              onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'var(--text-primary)'; e.currentTarget.style.borderColor = 'rgba(212,96,122,0.4)'; }}
            >
              View All →
            </button>
          </div>
          <div className="services-scroll-row">
            {previewServices.map(service => (
              <div
                key={service._id}
                className="service-card-home"
                onClick={() => navigate(`/services/${service._id}`)}
              >
                {service.imageUrl ? (
                  <img src={service.imageUrl} alt={service.name} loading="lazy" />
                ) : (
                  <div className="no-image">✂</div>
                )}

                <div className="overlay-1" />
                <div className="overlay-2" />
                <div className="shimmer" />

                <span className="badge-category">
                  {service.category?.name || 'Service'}
                </span>

                <span className="badge-price">
                  Rs. {service.price}
                </span>

                <div className="card-content">
                  <h3 className="card-name">{service.name}</h3>
                  <div className="card-duration">
                    <span style={{ width: 4, height: 4, borderRadius: '50%', background: '#C9748A', display: 'inline-block' }} />
                    {service.duration} MIN
                  </div>
                </div>

                <button
                  className="view-btn"
                  onClick={e => { e.stopPropagation(); navigate(`/services/${service._id}`); }}
                >
                  View →
                </button>
              </div>
            ))}
            {previewServices.length === 0 && (
              <p style={{ color: 'var(--text-muted)', padding: '40px 0' }}>Loading services…</p>
            )}
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 5 — Deals Preview
      ══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', background: 'var(--bg-primary)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 48 }} data-aos="fade-up">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, transparent, #C9748A)' }} />
              <span
                style={{ fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: '#C9748A', fontFamily: 'DM Sans', fontWeight: 600, padding: '6px 16px', borderRadius: 20, border: '1px solid rgba(201,116,138,0.3)', background: 'rgba(201,116,138,0.06)', cursor: 'default', transition: 'all 0.3s ease', display: 'inline-block' }}
                onMouseEnter={e => { e.target.style.background = 'rgba(201,116,138,0.15)'; e.target.style.borderColor = 'rgba(201,116,138,0.6)'; e.target.style.color = '#D4A853'; e.target.style.letterSpacing = '4px'; }}
                onMouseLeave={e => { e.target.style.background = 'rgba(201,116,138,0.06)'; e.target.style.borderColor = 'rgba(201,116,138,0.3)'; e.target.style.color = '#C9748A'; e.target.style.letterSpacing = '3px'; }}
              >LIMITED TIME</span>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, #C9748A, transparent)' }} />
            </div>
            <h2 style={{ fontFamily: 'Cormorant Garamond', fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, background: 'linear-gradient(135deg, #C9748A 0%, #D4A853 50%, #9B4F9E 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: 0, lineHeight: 1.2, display: 'inline-block' }}>Exclusive Deals</h2>
          </div>

          <div className="row g-4">
            {previewDeals.length === 0 ? (
              <p style={{ color: 'var(--text-muted)', padding: '40px 0' }}>No deals available yet.</p>
            ) : previewDeals.map((deal, i) => (
              <div key={deal._id || i} className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={i * 110}>
                <div className="prem-deal-card h-100">

                  {/* Image wrapper */}
                  <div className="prem-deal-img-wrap">
                    {deal.imageUrl ? (
                      <img src={deal.imageUrl} alt={deal.title} className="prem-deal-img" loading="lazy" />
                    ) : (
                      <div className="prem-deal-placeholder">🎁</div>
                    )}
                    {/* Gradient overlay on image */}
                    <div className="prem-deal-img-overlay" />
                    {/* HOT DEAL chip */}
                    <div className="prem-deal-chip">🔥 Hot Deal</div>
                    {/* Discount % badge */}
                    {deal.originalPrice > 0 && (
                      <div className="prem-deal-discount">
                        -{Math.round(100 - (deal.dealPrice / deal.originalPrice) * 100)}%
                      </div>
                    )}
                  </div>

                  {/* Body */}
                  <div className="prem-deal-body">
                    <h4 className="prem-deal-title">{deal.title}</h4>

                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 14 }}>
                      {(Array.isArray(deal.services) ? deal.services : []).map((s, j) => (
                        <span key={j} className="prem-deal-badge">{typeof s === 'object' ? s.name : s}</span>
                      ))}
                    </div>

                    <div className="prem-deal-price-row">
                      <span className="prem-deal-original">Rs. {(deal.originalPrice || 0).toLocaleString()}</span>
                      <span className="prem-deal-sale">Rs. {(deal.dealPrice || 0).toLocaleString()}</span>
                    </div>

                    <Link to="/booking" className="prem-deal-btn">Avail This Deal</Link>
                  </div>

                  {/* Shimmer on hover */}
                  <div className="prem-deal-shimmer" />
                </div>
              </div>
            ))}
          </div>

          <div style={{ textAlign: 'left', marginTop: 40 }} data-aos="fade-up">
            <Link to="/deals" className="btn-outline-gold">View All Deals →</Link>
          </div>
        </div>

        <style>{`
          /* ── Premium Deal Card ── */
          .prem-deal-card {
            position: relative;
            border-radius: 24px;
            overflow: hidden;
            background: rgba(255,255,255,0.82);
            backdrop-filter: blur(16px);
            border: 1px solid rgba(212,96,122,0.13);
            box-shadow: 0 4px 20px rgba(180,80,110,0.07);
            transition: transform 0.38s cubic-bezier(0.175,0.885,0.32,1.275),
                        box-shadow 0.38s ease,
                        border-color 0.38s ease;
            cursor: pointer;
          }
          .prem-deal-card:hover {
            transform: translateY(-12px) scale(1.012);
            box-shadow: 0 28px 60px rgba(180,80,110,0.18), 0 6px 20px rgba(180,80,110,0.10);
            border-color: rgba(212,96,122,0.38);
          }

          /* Image area */
          .prem-deal-img-wrap {
            position: relative;
            height: 210px;
            overflow: hidden;
          }
          .prem-deal-img {
            width: 100%; height: 100%;
            object-fit: cover;
            transition: transform 0.55s cubic-bezier(0.25,0.46,0.45,0.94);
            display: block;
          }
          .prem-deal-card:hover .prem-deal-img { transform: scale(1.09); }

          .prem-deal-placeholder {
            width: 100%; height: 100%;
            background: linear-gradient(135deg, rgba(232,160,180,0.15), rgba(249,203,217,0.20));
            display: flex; align-items: center; justify-content: center;
            font-size: 52px;
          }

          .prem-deal-img-overlay {
            position: absolute; inset: 0;
            background: linear-gradient(to top, rgba(45,21,48,0.55) 0%, transparent 55%);
            transition: opacity 0.4s;
          }
          .prem-deal-card:hover .prem-deal-img-overlay {
            background: linear-gradient(to top, rgba(45,21,48,0.70) 0%, rgba(45,21,48,0.15) 60%, transparent 100%);
          }

          /* Chips / badges on image */
          .prem-deal-chip {
            position: absolute; top: 14px; left: 14px;
            background: linear-gradient(135deg, #E8849C, #C9607A);
            color: #fff;
            padding: 5px 13px;
            border-radius: 30px;
            font-family: 'DM Sans', sans-serif;
            font-size: 11px;
            font-weight: 700;
            letter-spacing: 0.5px;
            z-index: 2;
            box-shadow: 0 3px 12px rgba(212,96,122,0.35);
          }
          .prem-deal-discount {
            position: absolute; top: 14px; right: 14px;
            background: linear-gradient(135deg, #C4893A, #d4a04a);
            color: #fff;
            padding: 5px 11px;
            border-radius: 20px;
            font-family: 'DM Sans', sans-serif;
            font-size: 12px;
            font-weight: 800;
            z-index: 2;
            box-shadow: 0 3px 12px rgba(196,137,58,0.35);
          }

          /* Body */
          .prem-deal-body {
            padding: 22px 22px 24px;
            position: relative;
            z-index: 1;
          }
          .prem-deal-title {
            font-family: 'Cormorant Garamond', Georgia, serif;
            font-size: 1.3rem;
            font-weight: 700;
            color: var(--text-primary);
            margin-bottom: 12px;
            line-height: 1.25;
            transition: color 0.3s;
          }
          .prem-deal-card:hover .prem-deal-title { color: var(--accent-rose); }

          .prem-deal-badge {
            background: linear-gradient(135deg, rgba(232,160,180,0.18), rgba(249,203,217,0.22));
            color: var(--accent-rose);
            padding: 3px 11px;
            border-radius: 20px;
            font-size: 0.72rem;
            font-weight: 600;
            border: 1px solid rgba(212,96,122,0.18);
            font-family: 'DM Sans', sans-serif;
          }

          .prem-deal-price-row {
            display: flex;
            align-items: baseline;
            gap: 10px;
            margin-bottom: 18px;
          }
          .prem-deal-original {
            text-decoration: line-through;
            color: var(--text-muted);
            font-size: 13px;
            font-family: 'DM Sans', sans-serif;
          }
          .prem-deal-sale {
            font-family: 'Cormorant Garamond', Georgia, serif;
            font-size: 1.5rem;
            font-weight: 800;
            background: var(--gradient-rose);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
          }

          .prem-deal-btn {
            display: block;
            text-align: center;
            justify-content: center;
            padding: 12px;
            border-radius: 50px;
            background: var(--gradient-rose);
            color: #fff !important;
            font-family: 'DM Sans', sans-serif;
            font-size: 0.85rem;
            font-weight: 700;
            letter-spacing: 0.5px;
            text-decoration: none !important;
            transition: all 0.3s cubic-bezier(0.175,0.885,0.32,1.275);
            box-shadow: 0 4px 16px rgba(212,96,122,0.28);
          }
          .prem-deal-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(212,96,122,0.40);
          }

          /* Shimmer sweep on hover */
          .prem-deal-shimmer {
            position: absolute;
            top: 0; left: -100%;
            width: 60%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255,255,255,0.12), transparent);
            transform: skewX(-20deg);
            transition: none;
            pointer-events: none;
            z-index: 2;
          }
          .prem-deal-card:hover .prem-deal-shimmer {
            left: 160%;
            transition: left 0.65s ease;
          }
        `}</style>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 6 — Gallery
      ══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '80px 0', background: 'var(--bg-secondary)', overflow: 'hidden' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 48 }} data-aos="fade-up">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, transparent, #C9748A)' }} />
              <span style={{ fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: '#C9748A', fontFamily: 'DM Sans', fontWeight: 600, padding: '6px 16px', borderRadius: 20, border: '1px solid rgba(201,116,138,0.3)', background: 'rgba(201,116,138,0.06)' }}>OUR WORK</span>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, #C9748A, transparent)' }} />
            </div>
            <h2 style={{ fontFamily: 'Cormorant Garamond', fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, background: 'linear-gradient(135deg, #C9748A 0%, #D4A853 50%, #9B4F9E 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: 0, lineHeight: 1.2, display: 'inline-block' }}>Beauty Gallery</h2>
            <p style={{ color: 'var(--text-muted)', fontFamily: '"DM Sans", sans-serif', fontSize: 14, marginTop: 12 }}>A glimpse of our world-class salon experience</p>
          </div>

          {/* ── Row 1: Feature hero left + 2 stacked right ── */}
          <div className="glry-row1" data-aos="fade-up" data-aos-delay="0">
            <div className="glry-card glry-hero">
              <img src="https://images.unsplash.com/photo-1609299248765-2af20aab6de1?w=1600&q=90&auto=format&fit=crop" alt="Bridal Transformation" loading="lazy" />
              <div className="glry-ov">
                <div className="glry-tag">✨ Bridal Transformation</div>
                <div className="glry-sub">Where dreams become reality</div>
              </div>
            </div>
            <div className="glry-stack">
              <div className="glry-card">
                <img src="https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=1200&q=90&auto=format&fit=crop" alt="Nail Art Design" loading="lazy" />
                <div className="glry-ov"><div className="glry-tag">💅 Nail Artistry</div></div>
              </div>
              <div className="glry-card">
                <img src="https://images.unsplash.com/photo-1516975080664-ed2fc6a32937?w=1200&q=90&auto=format&fit=crop" alt="Facial Treatment" loading="lazy" />
                <div className="glry-ov"><div className="glry-tag">🌸 Facial Treatment</div></div>
              </div>
            </div>
          </div>

          {/* ── Row 2: 4 equal cards ── */}
          <div className="glry-row2" data-aos="fade-up" data-aos-delay="80">
            <div className="glry-card">
              <img src="https://images.unsplash.com/photo-1522337160520-5d78e9e4b3df?w=1200&q=90&auto=format&fit=crop" alt="Hair Styling" loading="lazy" />
              <div className="glry-ov"><div className="glry-tag">✂ Hair Styling</div></div>
            </div>
            <div className="glry-card">
              <img src="https://images.unsplash.com/photo-1526045612212-70caf35c14df?w=1200&q=90&auto=format&fit=crop" alt="Makeup Artist" loading="lazy" />
              <div className="glry-ov"><div className="glry-tag">💄 Makeup Art</div></div>
            </div>
            <div className="glry-card">
              <img src="https://images.unsplash.com/photo-1570172619644-dfd03ed5d881?w=1200&q=90&auto=format&fit=crop" alt="Skincare Ritual" loading="lazy" />
              <div className="glry-ov"><div className="glry-tag">🫧 Skincare Ritual</div></div>
            </div>
            <div className="glry-card">
              <img src="https://images.unsplash.com/photo-1600948836101-f9ffda59d250?w=1200&q=90&auto=format&fit=crop" alt="Luxury Spa" loading="lazy" />
              <div className="glry-ov"><div className="glry-tag">💆 Luxury Spa</div></div>
            </div>
          </div>

        </div>
        <style>{`
          .glry-row1 {
            display: grid;
            grid-template-columns: 1.65fr 1fr;
            gap: 14px;
            height: 480px;
            margin-bottom: 14px;
          }
          .glry-stack { display: flex; flex-direction: column; gap: 14px; }
          .glry-stack .glry-card { flex: 1; }
          .glry-row2 {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 14px;
            height: 240px;
          }
          .glry-card {
            position: relative;
            border-radius: 20px;
            overflow: hidden;
            cursor: pointer;
            box-shadow: 0 6px 30px rgba(0,0,0,0.22);
          }
          .glry-hero { border-radius: 24px; }
          .glry-card img {
            width: 100%; height: 100%;
            object-fit: cover; display: block;
            transition: transform 0.65s cubic-bezier(0.25,0.46,0.45,0.94), filter 0.5s ease;
            filter: brightness(0.87) saturate(1.12);
          }
          .glry-card:hover img { transform: scale(1.09); filter: brightness(0.6) saturate(1.35); }
          .glry-ov {
            position: absolute; inset: 0;
            background: linear-gradient(160deg, transparent 25%, rgba(20,6,22,0.5) 65%, rgba(20,6,22,0.9) 100%);
            display: flex; flex-direction: column; justify-content: flex-end;
            padding: 22px 24px;
            opacity: 0; transition: opacity 0.45s ease;
          }
          .glry-card:hover .glry-ov { opacity: 1; }
          .glry-tag {
            font-family: 'DM Sans', sans-serif;
            font-size: 11px; font-weight: 800;
            color: #fff; letter-spacing: 1.5px; text-transform: uppercase;
            background: rgba(232,160,180,0.2); backdrop-filter: blur(10px);
            border: 1px solid rgba(232,160,180,0.45);
            padding: 5px 14px; border-radius: 30px;
            display: inline-block; width: fit-content;
          }
          .glry-sub { font-family: 'DM Sans', sans-serif; font-size: 12px; color: rgba(255,255,255,0.7); margin-top: 8px; font-style: italic; }
          .glry-card::before {
            content: ''; position: absolute; inset: 0; border-radius: inherit;
            border: 2px solid transparent;
            background: linear-gradient(#1C0A1A,#1C0A1A) padding-box,
                        linear-gradient(135deg,#E8A0B4,#D4A853,#9B4F9E) border-box;
            opacity: 0; transition: opacity 0.4s; pointer-events: none; z-index: 2;
          }
          .glry-card:hover::before { opacity: 1; }

          /* ── Item base ── */
          .g-item {
            position: relative;
            border-radius: 16px;
            overflow: hidden;
            height: 240px;
            cursor: pointer;
            flex-shrink: 0;
          }
          .g-item.g-item-tall { height: 340px; }
          .g-item.g-wide { height: 300px; }

          .g-item img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            display: block;
            transition: transform 0.55s cubic-bezier(0.25,0.46,0.45,0.94),
                        filter 0.4s ease;
            filter: brightness(0.92) saturate(1.05);
          }
          .g-item:hover img {
            transform: scale(1.08);
            filter: brightness(0.75) saturate(1.2);
          }

          /* ── Overlay label ── */
          .g-overlay {
            position: absolute;
            inset: 0;
            background: linear-gradient(
              to top,
              rgba(28,10,26,0.80) 0%,
              rgba(28,10,26,0.15) 45%,
              transparent 70%
            );
            display: flex;
            align-items: flex-end;
            padding: 18px 20px;
            opacity: 0;
            transition: opacity 0.4s ease;
          }
          .g-item:hover .g-overlay { opacity: 1; }

          .g-label {
            font-family: 'DM Sans', sans-serif;
            font-size: 13px;
            font-weight: 700;
            color: #fff;
            letter-spacing: 1px;
            text-transform: uppercase;
            padding: 6px 14px;
            border-radius: 20px;
            background: rgba(232,160,180,0.25);
            backdrop-filter: blur(8px);
            border: 1px solid rgba(232,160,180,0.4);
          }

          /* ── Shimmer border on hover ── */
          .g-item::after {
            content: '';
            position: absolute;
            inset: 0;
            border-radius: 16px;
            border: 2px solid transparent;
            background: linear-gradient(#1C0A1A, #1C0A1A) padding-box,
                        linear-gradient(135deg, #E8A0B4, #D4A853, #9B4F9E) border-box;
            opacity: 0;
            transition: opacity 0.4s;
            pointer-events: none;
          }
          .g-item:hover::after { opacity: 1; }

          /* ── Responsive ── */
          @media (max-width: 900px) {
            .gallery-masonry { grid-template-columns: repeat(2, 1fr); }
            .gallery-col:last-child { display: none; }
            .gallery-wide-row { grid-template-columns: 1fr 1fr; }
            .g-wide { grid-column: span 2; height: 220px; }
          }
          @media (max-width: 560px) {
            .gallery-masonry { grid-template-columns: 1fr; }
            .gallery-col:not(:first-child) { display: none; }
            .gallery-wide-row { grid-template-columns: 1fr; }
            .g-wide { grid-column: span 1; }
          }
        `}</style>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 7 — Testimonials
      ══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '90px 0', background: 'var(--bg-primary)' }}>
        <div className="container">
          <div style={{ textAlign: 'center', marginBottom: 50 }} data-aos="fade-up">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, transparent, #C9748A)' }} />
              <span
                style={{ fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: '#C9748A', fontFamily: 'DM Sans', fontWeight: 600, padding: '6px 16px', borderRadius: 20, border: '1px solid rgba(201,116,138,0.3)', background: 'rgba(201,116,138,0.06)', cursor: 'default', transition: 'all 0.3s ease', display: 'inline-block' }}
                onMouseEnter={e => { e.target.style.background = 'rgba(201,116,138,0.15)'; e.target.style.borderColor = 'rgba(201,116,138,0.6)'; e.target.style.color = '#D4A853'; e.target.style.letterSpacing = '4px'; }}
                onMouseLeave={e => { e.target.style.background = 'rgba(201,116,138,0.06)'; e.target.style.borderColor = 'rgba(201,116,138,0.3)'; e.target.style.color = '#C9748A'; e.target.style.letterSpacing = '3px'; }}
              >CLIENT LOVE</span>
              <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, #C9748A, transparent)' }} />
            </div>
            <h2 style={{ fontFamily: 'Cormorant Garamond', fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, background: 'linear-gradient(135deg, #C9748A 0%, #D4A853 50%, #9B4F9E 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: 0, lineHeight: 1.2, display: 'inline-block' }}>What They Say</h2>
          </div>
          <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto' }} data-aos="fade-up" data-aos-delay="150">
            <div style={{ marginBottom: 24 }}>
              {Array.from({ length: testimonials[testimonialIndex].rating }, (_, i) => (
                <FaStar key={i} style={{ color: 'var(--accent-rose)', fontSize: '1rem', marginRight: 3 }} />
              ))}
            </div>
            <p style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', fontSize: 'clamp(18px, 2.5vw, 26px)', fontStyle: 'italic', color: 'var(--text-primary)', lineHeight: 1.65, marginBottom: 28 }}>
              "{testimonials[testimonialIndex].review}"
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{ width: 48, height: 48, borderRadius: '50%', background: 'var(--gradient-rose)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, color: '#fff' }}>
                {testimonials[testimonialIndex].name.split(' ').map(n => n[0]).join('')}
              </div>
              <div style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', letterSpacing: 2, textTransform: 'uppercase' }}>
                {testimonials[testimonialIndex].name}
              </div>
              <div style={{ width: 28, height: 2, background: 'var(--gradient-rose)', borderRadius: 2 }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 10, marginTop: 28 }}>
              {[FaChevronLeft, FaChevronRight].map((Icon, idx) => (
                <button
                  key={idx}
                  onClick={() => setTestimonialIndex(p => idx === 0 ? (p - 1 + testimonials.length) % testimonials.length : (p + 1) % testimonials.length)}
                  style={{ background: 'rgba(212,96,122,0.08)', border: '1px solid rgba(212,96,122,0.2)', borderRadius: '50%', width: 40, height: 40, color: 'var(--accent-rose)', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(212,96,122,0.18)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'rgba(212,96,122,0.08)'}
                >
                  <Icon style={{ fontSize: 13 }} />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ══════════════════════════════════════════════════════════
          SECTION 8 — Booking CTA
      ══════════════════════════════════════════════════════════ */}
      <section style={{ padding: '90px 20px', background: 'var(--bg-secondary)', textAlign: 'center', position: 'relative', overflow: 'hidden' }}>
        {/* Soft decorative orb */}
        <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', width: 400, height: 400, borderRadius: '50%', background: 'radial-gradient(circle, rgba(212,96,122,0.08) 0%, transparent 70%)', pointerEvents: 'none' }} />
        <div data-aos="zoom-in" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12, marginBottom: 16 }}>
            <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, transparent, #C9748A)' }} />
            <span
              style={{ fontSize: 13, letterSpacing: 3, textTransform: 'uppercase', color: '#C9748A', fontFamily: 'DM Sans', fontWeight: 600, padding: '6px 16px', borderRadius: 20, border: '1px solid rgba(201,116,138,0.3)', background: 'rgba(201,116,138,0.06)', cursor: 'default', transition: 'all 0.3s ease', display: 'inline-block' }}
              onMouseEnter={e => { e.target.style.background = 'rgba(201,116,138,0.15)'; e.target.style.borderColor = 'rgba(201,116,138,0.6)'; e.target.style.color = '#D4A853'; e.target.style.letterSpacing = '4px'; }}
              onMouseLeave={e => { e.target.style.background = 'rgba(201,116,138,0.06)'; e.target.style.borderColor = 'rgba(201,116,138,0.3)'; e.target.style.color = '#C9748A'; e.target.style.letterSpacing = '3px'; }}
            >BOOK YOUR VISIT</span>
            <div style={{ width: 60, height: 1, background: 'linear-gradient(90deg, #C9748A, transparent)' }} />
          </div>
          <h2 style={{ fontFamily: 'Cormorant Garamond', fontSize: 'clamp(36px, 6vw, 72px)', fontWeight: 700, background: 'linear-gradient(135deg, #C9748A 0%, #D4A853 50%, #9B4F9E 100%)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', backgroundClip: 'text', margin: '0 0 14px', lineHeight: 1.2, display: 'inline-block' }}>
            Ready To Feel Beautiful?
          </h2>
          <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 15, color: 'var(--text-secondary)', maxWidth: 440, margin: '0 auto 36px' }}>
            Book your appointment today and let our experts take care of you.
          </p>
          <Link to="/booking" className="btn-gold" style={{ padding: '14px 44px', fontSize: '0.95rem', borderRadius: 40, display: 'inline-flex', alignItems: 'center', gap: 10 }}>
            Book Now <FaArrowRight style={{ fontSize: 12 }} />
          </Link>
        </div>
      </section>

    </PageTransition>
  );
}

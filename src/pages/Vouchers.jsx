import { useState, useEffect, useRef } from 'react';
import { FaCopy, FaCheck, FaGift, FaTicketAlt } from 'react-icons/fa';
import { MdCelebration } from 'react-icons/md';
import PageTransition from '../components/PageTransition';
import BackButton from '../components/BackButton';
import API from '../utils/api';

const PAGE_TITLE = 'Special Vouchers';

const EVENT_CONFIG = {
  eid:          { color: '#6DBE6D', accent: '#FFD700', bg: 'linear-gradient(135deg, #0D2137 0%, #1A3A2A 60%, #0D2137 100%)', emoji: '🌙' },
  newyear:      { color: '#FFD700', accent: '#00CED1', bg: 'linear-gradient(135deg, #0A0A1A 0%, #1A1040 60%, #0A0A1A 100%)', emoji: '🎆' },
  independence: { color: '#4CAF50', accent: '#FFFFFF', bg: 'linear-gradient(135deg, #053C1A 0%, #0B5C2A 60%, #053C1A 100%)', emoji: '🇵🇰' },
  christmas:   { color: '#FF5252', accent: '#FFD700', bg: 'linear-gradient(135deg, #0D200D 0%, #1A3A1A 60%, #0D200D 100%)', emoji: '🎄' },
  holiday:     { color: '#E8A0B4', accent: '#D4A853', bg: 'linear-gradient(135deg, #1C0A1A 0%, #2A1228 60%, #1C0A1A 100%)', emoji: '🎉' },
  custom:      { color: '#E8A0B4', accent: '#D4A853', bg: 'linear-gradient(135deg, #1C0A1A 0%, #2A1228 60%, #1C0A1A 100%)', emoji: '✨' },
};

function PublicVoucherCard({ v, onCopy, copied }) {
  const cfg = EVENT_CONFIG[v.eventType] || EVENT_CONFIG.custom;
  const accentClr = v.accentColor || cfg.accent;
  const [hover, setHover] = useState(false);

  return (
    <div
      onMouseEnter={() => setHover(true)}
      onMouseLeave={() => setHover(false)}
      style={{
        background: cfg.bg,
        borderRadius: 20,
        overflow: 'hidden',
        position: 'relative',
        boxShadow: hover
          ? `0 24px 60px rgba(0,0,0,0.6), 0 0 0 1.5px ${accentClr}44`
          : `0 8px 40px rgba(0,0,0,0.45), 0 0 0 1px ${accentClr}22`,
        transform: hover ? 'translateY(-6px) scale(1.01)' : 'translateY(0) scale(1)',
        transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
        cursor: 'default'
      }}
    >
      {/* Decorative floral overlay */}
      <div style={{ position: 'absolute', top: 0, right: 0, width: 160, height: 160, opacity: 0.1, pointerEvents: 'none', overflow: 'hidden' }}>
        <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%', fill: accentClr }}>
          <path d="M170 10 C130 50, 80 40, 60 90 C40 140, 70 180, 120 170 C170 160, 200 130, 200 80 C200 30, 170 10 170 10Z" />
          <circle cx="160" cy="30" r="8" opacity="0.6" />
          <circle cx="140" cy="10" r="5" opacity="0.5" />
          <circle cx="180" cy="55" r="4" opacity="0.4" />
        </svg>
      </div>

      {/* Small circles decoration */}
      <div style={{ position: 'absolute', bottom: 20, left: 10, opacity: 0.15, pointerEvents: 'none' }}>
        <svg viewBox="0 0 80 60" style={{ width: 70 }}>
          <circle cx="12" cy="12" r="10" fill={accentClr} />
          <circle cx="35" cy="20" r="6" fill={accentClr} />
          <circle cx="55" cy="10" r="8" fill={accentClr} />
          <circle cx="20" cy="40" r="5" fill={accentClr} />
          <circle cx="50" cy="45" r="4" fill={accentClr} />
        </svg>
      </div>

      {/* Main card layout — left image + right content */}
      <div style={{ display: 'flex', minHeight: 200 }}>
        {/* Left photo strip */}
        <div style={{
          width: '38%', position: 'relative', overflow: 'hidden',
          background: 'rgba(0,0,0,0.3)',
          clipPath: 'polygon(0 0, 85% 0, 100% 100%, 0 100%)'
        }}>
          {v.imageUrl ? (
            <img src={v.imageUrl} alt={v.title} style={{
              width: '100%', height: '100%', objectFit: 'cover',
              transform: hover ? 'scale(1.08)' : 'scale(1)', transition: 'transform 0.5s'
            }} />
          ) : (
            <div style={{
              width: '100%', height: '100%', minHeight: 200,
              display: 'flex', flexDirection: 'column', alignItems: 'center',
              justifyContent: 'center', color: accentClr, opacity: 0.5, gap: 8
            }}>
              <FaGift size={36} />
              <span style={{ fontSize: '0.75rem' }}>{cfg.emoji}</span>
            </div>
          )}
          {/* Sale badge */}
          <div style={{
            position: 'absolute', top: 16, left: 14,
            background: accentClr, color: '#1C0A1A',
            borderRadius: 8, padding: '4px 12px',
            fontSize: '0.75rem', fontWeight: 800, letterSpacing: 1,
            boxShadow: `0 4px 12px ${accentClr}66`
          }}>Sale!</div>
        </div>

        {/* Right content */}
        <div style={{ flex: 1, padding: '16px 20px 14px 12px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {/* Top right logo */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 8 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: accentClr, fontSize: '0.62rem', letterSpacing: 2, textTransform: 'uppercase', opacity: 0.8 }}>Beauty Salon</div>
            </div>
            <div style={{
              marginLeft: 7, width: 30, height: 30, borderRadius: '50%',
              border: `1.5px solid ${accentClr}66`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: accentClr, fontSize: 13
            }}>✿</div>
          </div>

          {/* Event label — cursive style */}
          <div style={{
            fontFamily: 'Georgia, serif', fontStyle: 'italic', fontWeight: 600,
            color: cfg.color, fontSize: '1rem', marginBottom: 3,
            textShadow: `0 0 20px ${cfg.color}88`
          }}>
            {v.eventLabel || v.title}
          </div>

          {/* Main heading */}
          <div style={{
            fontSize: '1.7rem', fontWeight: 900, color: '#FFFFFF',
            letterSpacing: '-0.5px', lineHeight: 1.05,
            textTransform: 'uppercase', marginBottom: 3
          }}>
            {v.title}
          </div>

          {/* Discount value */}
          <div style={{
            fontSize: '1.1rem', fontWeight: 700, color: accentClr,
            letterSpacing: 1.5, marginBottom: 8
          }}>
            {v.discountValue}{v.discountType === 'percentage' ? '%' : ' Rs.'} DISCOUNT
          </div>

          {/* Wave decoration */}
          <div style={{ marginBottom: 8, opacity: 0.5 }}>
            <svg viewBox="0 0 80 12" style={{ width: 65, height: 9 }}>
              <path d="M0 6 Q10 0 20 6 Q30 12 40 6 Q50 0 60 6 Q70 12 80 6" fill="none" stroke={accentClr} strokeWidth="1.5" />
            </svg>
          </div>

          {/* Tagline */}
          <p style={{
            color: 'rgba(255,255,255,0.6)', fontSize: '0.7rem',
            lineHeight: 1.5, margin: '0 0 12px 0'
          }}>
            {v.tagline || 'Exclusive offer for our valued customers. Book now and save!'}
          </p>

          {/* Footer row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.6rem' }}>
              beautifyhub.com
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              {/* Social icons placeholder */}
              {['ⓕ', 'ⓣ', 'ⓘ'].map((s, i) => (
                <span key={i} style={{ color: 'rgba(255,255,255,0.3)', fontSize: '0.85rem' }}>{s}</span>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom: Copy code section */}
      <div style={{
        padding: '14px 20px',
        background: 'rgba(0,0,0,0.3)',
        borderTop: `1px solid ${accentClr}22`,
        display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12
      }}>
        <div>
          <div style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.65rem', marginBottom: 3, letterSpacing: 1 }}>VOUCHER CODE</div>
          <div style={{
            fontFamily: 'monospace', fontWeight: 800,
            letterSpacing: 3, fontSize: '1.1rem', color: accentClr
          }}>{v.code}</div>
          {v.validTo && (
            <div style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.6rem', marginTop: 2 }}>
              Valid till {new Date(v.validTo).toLocaleDateString('en-PK', { day: '2-digit', month: 'long', year: 'numeric' })}
            </div>
          )}
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
          <button
            onClick={() => onCopy(v.code)}
            style={{
              background: copied === v.code ? 'rgba(102,187,106,0.15)' : `${accentClr}18`,
              border: `1.5px solid ${copied === v.code ? '#66BB6A' : accentClr}`,
              color: copied === v.code ? '#66BB6A' : accentClr,
              borderRadius: 10, padding: '8px 20px',
              fontWeight: 700, fontSize: '0.78rem',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8,
              transition: 'all 0.3s', letterSpacing: 0.5,
              transform: copied === v.code ? 'scale(0.96)' : 'scale(1)'
            }}
          >
            {copied === v.code ? <><FaCheck /> Copied!</> : <><FaCopy /> Copy Code</>}
          </button>
          {v.minOrderAmount > 0 && (
            <span style={{ color: 'rgba(255,255,255,0.35)', fontSize: '0.6rem' }}>
              Min. order: Rs. {v.minOrderAmount.toLocaleString()}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default function Vouchers() {
  const twRef = useRef(null);
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedCode, setCopiedCode] = useState('');
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    if (loading) return;
    const el = twRef.current;
    if (!el) return;
    let charIdx = 0, timer;
    const tick = () => {
      el.textContent = PAGE_TITLE.slice(0, ++charIdx);
      if (charIdx < PAGE_TITLE.length) timer = setTimeout(tick, 80);
    };
    timer = setTimeout(tick, 80);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    API.get('/vouchers')
      .then(res => setVouchers(res.data.data || res.data))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleCopy = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(''), 2500);
  };

  const eventTypes = ['all', ...new Set(vouchers.map(v => v.eventType))];
  const cfg = EVENT_CONFIG;

  const filtered = filter === 'all' ? vouchers : vouchers.filter(v => v.eventType === filter);

  if (loading) return (
    <PageTransition>
      <BackButton />
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
        <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
      </div>
    </PageTransition>
  );

  return (
    <PageTransition>
      <BackButton />

      {/* Hero */}
      <div className="page-hero">
        <div className="container">
          <h1 className="gradient-heading" style={{ minHeight: '60px' }}>
            <span ref={twRef}></span>
            <span style={{ borderRight: '3px solid var(--accent-gold)', animation: 'blink 1s infinite' }}></span>
          </h1>
          <p style={{ color: 'var(--text-secondary)' }} data-aos="fade-up" data-aos-delay="400">
            Exclusive event vouchers for Eid, New Year, holidays & more
          </p>
          <div className="gold-divider" />
        </div>
        <style>{`@keyframes blink { 50% { border-color: transparent } }`}</style>
      </div>

      <section style={{ padding: '50px 0 100px', background: 'var(--gradient-bg)' }}>
        <div className="container">

          {/* Filter tags */}
          {eventTypes.length > 1 && (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 40, justifyContent: 'center' }} data-aos="fade-up">
              {eventTypes.map(type => {
                const label = type === 'all' ? '🎟 All' : `${cfg[type]?.emoji || '✨'} ${type.charAt(0).toUpperCase() + type.slice(1)}`;
                const isActive = filter === type;
                const clr = type === 'all' ? 'var(--accent-rose)' : (cfg[type]?.color || 'var(--accent-rose)');
                return (
                  <button key={type} onClick={() => setFilter(type)} style={{
                    padding: '8px 20px', borderRadius: 30,
                    border: isActive ? `1.5px solid ${clr}` : '1px solid rgba(255,255,255,0.12)',
                    background: isActive ? `${clr}18` : 'rgba(255,255,255,0.04)',
                    color: isActive ? clr : 'var(--text-muted)',
                    cursor: 'pointer', fontWeight: isActive ? 700 : 400,
                    fontSize: '0.82rem', transition: 'all 0.25s'
                  }}>{label}</button>
                );
              })}
            </div>
          )}

          {/* Voucher grid */}
          <div className="row g-4">
            {filtered.map((v, i) => (
              <div key={v._id} className="col-lg-6 col-xl-4" data-aos="flip-up" data-aos-delay={i * 120}>
                <PublicVoucherCard v={v} onCopy={handleCopy} copied={copiedCode} />
              </div>
            ))}
            {filtered.length === 0 && (
              <div className="col-12 text-center" style={{ padding: '60px 20px' }}>
                <MdCelebration size={56} style={{ color: 'var(--accent-rose)', opacity: 0.3, marginBottom: 16 }} />
                <p style={{ color: 'var(--text-muted)' }}>No active vouchers at the moment. Check back soon!</p>
              </div>
            )}
          </div>

          {/* Bottom note */}
          {filtered.length > 0 && (
            <div style={{ textAlign: 'center', marginTop: 50 }} data-aos="fade-up">
              <div style={{
                display: 'inline-flex', alignItems: 'center', gap: 10,
                padding: '14px 28px', borderRadius: 50,
                background: 'rgba(232,160,180,0.06)',
                border: '1px solid rgba(232,160,180,0.15)',
                color: 'var(--text-muted)', fontSize: '0.8rem'
              }}>
                <FaTicketAlt style={{ color: 'var(--accent-rose)' }} />
                Copy the voucher code and apply it at checkout during booking
              </div>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}

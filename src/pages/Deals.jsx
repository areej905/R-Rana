import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import BackButton from '../components/BackButton';
import API from '../utils/api';
import { getCached, setCached } from '../utils/dataCache';

const DEALS_TITLE = 'Exclusive Deals';

export default function Deals() {
  const isExpired = (endDate) => new Date(endDate) < new Date();
  const twRef = useRef(null);
  const [deals, setDeals] = useState(() => getCached('dealsCache') || []);
  const [loading, setLoading] = useState(!getCached('dealsCache'));

  // Smooth one-shot typewriter — direct DOM, zero React re-renders
  useEffect(() => {
    if (loading) return;
    const el = twRef.current;
    if (!el) return;
    let charIdx = 0, timer;
    const tick = () => {
      el.textContent = DEALS_TITLE.slice(0, ++charIdx);
      if (charIdx < DEALS_TITLE.length) timer = setTimeout(tick, 80);
    };
    timer = setTimeout(tick, 80);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    API.get('/deals')
      .then(res => {
        const d = res.data.data || res.data;
        setDeals(d);
        setCached('dealsCache', d);
      })
      .finally(() => setLoading(false));
  }, []);

  // Only show skeleton if TRULY no data (no cache + still loading)
  if (loading && deals.length === 0) {
    return (
      <PageTransition>
        <BackButton />
        <div style={{ padding: '80px 40px' }}>
          <div style={{ height: 48, width: '30%', borderRadius: 12, background: 'rgba(212,96,122,0.10)', marginBottom: 32, animation: 'skPulse 1.2s ease-in-out infinite' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(300px,1fr))', gap: 20 }}>
            {[1,2,3].map(i => (
              <div key={i} style={{ height: 360, borderRadius: 20, background: 'rgba(212,96,122,0.07)', animation: `skPulse 1.2s ${i*0.12}s ease-in-out infinite` }} />
            ))}
          </div>
          <style>{`@keyframes skPulse{0%,100%{opacity:.6}50%{opacity:.2}}`}</style>
        </div>
      </PageTransition>
    );
  }

  return (
    <PageTransition>
      <BackButton />
      <div className="page-hero">
        <div className="container">
          <h1 className="gradient-heading" style={{ minHeight: '60px' }}>
            <span ref={twRef}></span>
            <span style={{ borderRight: '3px solid var(--accent-gold)', animation: 'blink 1s infinite' }}></span>
          </h1>
          <p style={{ color: 'var(--text-secondary)' }} data-aos="fade-up" data-aos-delay="500">Premium packages at irresistible prices</p>
          <div className="gold-divider" />
        </div>
        <style>{`@keyframes blink { 50% { border-color: transparent } }`}</style>
      </div>

      <section style={{ padding: '60px 0 100px', background: 'var(--gradient-bg)' }}>
        <div className="container">
          <div className="row g-4">
            {deals.map((deal, i) => (
              <div key={deal._id} className="col-lg-4 col-md-6" data-aos="flip-up" data-aos-delay={i * 150}>
                <div className={`deal-card h-100 ${deal.status === 'expired' || isExpired(deal.endDate) ? 'expired' : ''}`}>

                  {/* Image Section */}
                  <div className="deal-img-wrap" style={{ overflow: 'hidden', height: '220px', position: 'relative' }}>
                    {(deal.imageUrl || deal.image) ? (
                      <img src={deal.imageUrl || deal.image} alt={deal.title} className="deal-img" loading="lazy" />
                    ) : (
                      <div style={{
                        width: '100%', height: 220,
                        background: 'linear-gradient(135deg, rgba(232,160,180,0.18) 0%, rgba(212,168,83,0.12) 50%, rgba(155,79,158,0.14) 100%)',
                        borderBottom: '1px solid rgba(232,160,180,0.2)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 52, borderRadius: '24px 24px 0 0',
                      }}>🎁</div>
                    )}
                    {!(deal.status === 'expired' || isExpired(deal.endDate)) && <div className="ribbon">HOT DEAL</div>}
                  </div>

                  {/* Content Section */}
                  <div style={{ padding: '22px 20px 20px' }}>
                    <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.25rem', marginBottom: '10px', color: 'var(--text-primary)', fontWeight: 800 }}>{deal.title}</h4>
                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {(Array.isArray(deal.services) ? deal.services : []).map((s, j) => <span key={j} className="badge-rose">{typeof s === 'object' ? s.name : s}</span>)}
                    </div>

                    {/* Pricing */}
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8,
                      padding: '10px 14px',
                      background: 'linear-gradient(135deg, rgba(212,96,122,0.06), rgba(212,168,83,0.05))',
                      borderRadius: 12, border: '1px solid rgba(212,96,122,0.10)',
                    }}>
                      <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.88rem' }}>Rs. {(deal.originalPrice || 0).toLocaleString()}</span>
                      <span style={{
                        background: 'linear-gradient(135deg, #D4607A, #C4748A)',
                        WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                        fontSize: '1.45rem', fontWeight: 900, lineHeight: 1,
                      }}>Rs. {(deal.dealPrice || 0).toLocaleString()}</span>
                      {deal.originalPrice > 0 && (
                        <span style={{
                          marginLeft: 'auto', padding: '3px 10px',
                          background: 'linear-gradient(135deg, rgba(212,96,122,0.15), rgba(155,79,158,0.12))',
                          border: '1px solid rgba(212,96,122,0.2)', borderRadius: 20,
                          fontSize: '0.72rem', fontWeight: 800, color: 'var(--accent-rose)',
                        }}>
                          -{Math.round(((deal.originalPrice - deal.dealPrice) / deal.originalPrice) * 100)}% OFF
                        </span>
                      )}
                    </div>

                    <p style={{ color: 'var(--text-muted)', fontSize: '0.77rem', marginBottom: '16px', marginTop: 8 }}>
                      📅 {deal.startDate ? deal.startDate.split('T')[0] : ''} → {deal.endDate ? deal.endDate.split('T')[0] : ''}
                    </p>
                    {!(deal.status === 'expired' || isExpired(deal.endDate)) && (
                      <Link to="/booking" className="btn-gold w-100 d-block text-center" style={{ borderRadius: 14 }}>
                        ✨ Avail This Deal
                      </Link>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

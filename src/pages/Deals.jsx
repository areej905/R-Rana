import { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import PageTransition from '../components/PageTransition';
import BackButton from '../components/BackButton';
import API from '../utils/api';

const DEALS_TITLE = 'Exclusive Deals';

export default function Deals() {
  const isExpired = (endDate) => new Date(endDate) < new Date();
  const twRef = useRef(null);
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);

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
      .then(res => setDeals(res.data.data || res.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <PageTransition>
        <BackButton />
        <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
          <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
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
                  <div style={{ overflow: 'hidden', height: '220px', position: 'relative' }}>
                    {(deal.imageUrl || deal.image) ? (
                      <img src={deal.imageUrl || deal.image} alt={deal.title} className="deal-img" loading="lazy" />
                    ) : (
                      <div style={{ width: '100%', height: 220, background: 'rgba(232,160,180,0.08)', borderBottom: '1px solid rgba(232,160,180,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 48, borderRadius: '12px 12px 0 0' }}>🎁</div>
                    )}
                    {!(deal.status === 'expired' || isExpired(deal.endDate)) && <div className="ribbon">HOT DEAL</div>}
                  </div>
                  <div style={{ padding: '20px' }}>
                    <h4 style={{ fontFamily: 'var(--font-heading)', fontSize: '1.3rem', marginBottom: '12px', color: 'var(--text-primary)' }}>{deal.title}</h4>
                    <div className="d-flex flex-wrap gap-1 mb-3">
                      {(Array.isArray(deal.services) ? deal.services : []).map((s, j) => <span key={j} className="badge-rose">{typeof s === 'object' ? s.name : s}</span>)}
                    </div>
                    <div className="d-flex align-items-center gap-2 mb-2">
                      <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)' }}>Rs. {(deal.originalPrice || 0).toLocaleString()}</span>
                      <span style={{ color: 'var(--accent-rose)', fontSize: '1.4rem', fontWeight: 700 }}>Rs. {(deal.dealPrice || 0).toLocaleString()}</span>
                    </div>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: '16px' }}>
                      Valid: {deal.startDate ? deal.startDate.split('T')[0] : ''} — {deal.endDate ? deal.endDate.split('T')[0] : ''}
                    </p>
                    {!(deal.status === 'expired' || isExpired(deal.endDate)) && <Link to="/booking" className="btn-gold w-100 d-block text-center">Avail This Deal</Link>}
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

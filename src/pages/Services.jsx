import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import PageTransition from '../components/PageTransition';
import BackButton from '../components/BackButton';
import ServicesBentoGrid from '../components/ServicesBentoGrid';
import API from '../utils/api';
import { getCached, setCached } from '../utils/dataCache';

export default function Services() {
  const navigate = useNavigate();
  const location = useLocation();
  const [services, setServices] = useState(() => getCached('servicesCache') || []);
  const [categories, setCategories] = useState(() => getCached('categoriesCache') || []);
  const [activeFilter, setActiveFilter] = useState('All');
  const [loading, setLoading] = useState(!getCached('servicesCache') || !getCached('categoriesCache'));
  const twRef = useRef(null);

  // ── Re-apply category filter every time location.state changes ──
  // This fires when footer navigates here again with a new category
  useEffect(() => {
    if (location.state?.filterCategory) {
      setActiveFilter(location.state.filterCategory);
    } else {
      setActiveFilter('All');
    }
  }, [location.state]);

  // Smooth one-shot typewriter — direct DOM, zero React re-renders
  useEffect(() => {
    if (loading) return;
    const el = twRef.current;
    if (!el) return;
    const word = 'Our Services';
    let charIdx = 0, timer;
    const tick = () => {
      el.textContent = word.slice(0, ++charIdx);
      if (charIdx < word.length) timer = setTimeout(tick, 80);
    };
    timer = setTimeout(tick, 80);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    Promise.all([
      API.get('/services'),
      API.get('/services/categories/all')
    ]).then(([s, c]) => {
      const sData = s.data.data || s.data;
      const cData = c.data.data || c.data;
      setServices(sData);
      setCategories(cData);
      setCached('servicesCache', sData);
      setCached('categoriesCache', cData);
    }).finally(() => setLoading(false));
  }, []);

  const filtered = activeFilter === 'All'
    ? services
    : services.filter(s => s.category?.name === activeFilter);

  // Only show a skeleton if TRULY no data yet (no cache + still loading)
  if (loading && services.length === 0) {
    return (
      <PageTransition>
        <BackButton />
        <div style={{ padding: '80px 40px' }}>
          <div style={{ height: 48, width: '30%', borderRadius: 12, background: 'rgba(212,96,122,0.10)', marginBottom: 32, animation: 'skPulse 1.2s ease-in-out infinite' }} />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(280px,1fr))', gap: 20 }}>
            {[1,2,3,4,5,6].map(i => (
              <div key={i} style={{ height: 280, borderRadius: 20, background: 'rgba(212,96,122,0.07)', animation: `skPulse 1.2s ${i*0.1}s ease-in-out infinite` }} />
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

      {/* ── Page Hero ──────────────────────────────────────────────── */}
      <div className="page-hero">
        <div className="container">
          <h1 className="gradient-heading" style={{ minHeight: '60px' }}>
            <span ref={twRef}></span>
            <span style={{ borderRight: '3px solid var(--accent-gold)', animation: 'blink 1s infinite' }}></span>
          </h1>
          <p style={{ color: 'var(--text-secondary)' }} data-aos="fade-up" data-aos-delay="300">
            Premium beauty treatments for every occasion
          </p>
          <div className="gold-divider" />
        </div>
        <style>{`
          @keyframes blink { 50% { border-color: transparent } }
          @keyframes bounceIn {
            0% { opacity: 0; transform: scale(0.3); }
            50% { opacity: 1; transform: scale(1.05); }
            70% { transform: scale(0.9); }
            100% { transform: scale(1); }
          }
        `}</style>
      </div>

      {/* ── Main Section ───────────────────────────────────────────── */}
      <section style={{ padding: '60px 0 100px', background: 'var(--gradient-bg)' }}>
        <div className="container">

          {/* Header row — title left, count right */}
          <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: 32, flexWrap: 'wrap', gap: 16 }} data-aos="fade-up">
            <div>
              <p style={{ fontSize: 11, letterSpacing: 4, textTransform: 'uppercase', color: 'var(--accent-rose)', fontFamily: '"DM Sans", sans-serif', marginBottom: 6 }}>
                Premium Beauty
              </p>
              <h2 className="gradient-heading" style={{ margin: 0 }}>
                Our Services
              </h2>
            </div>
            <div style={{ color: 'var(--text-muted)', fontFamily: '"DM Sans", sans-serif', fontSize: 14 }}>
              {filtered.length} service{filtered.length !== 1 ? 's' : ''} found
            </div>
          </div>

          {/* Filter Tabs */}
          <AnimatePresence mode="wait">
            <div className="filter-tabs mb-4" data-aos="fade-up">
              {['All', ...categories.map(c => c.name)].map((cat, i) => (
                <button
                  key={cat}
                  className={`filter-tab ${activeFilter === cat ? 'active' : ''}`}
                  onClick={() => setActiveFilter(cat)}
                  style={{ animation: `bounceIn 0.6s ${i * 0.1}s backwards` }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </AnimatePresence>

          {/* Bento Grid — first 4 in asymmetric bento, rest in 3-col below */}
          <AnimatePresence mode="popLayout">
            <motion.div
              key={activeFilter}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.35 }}
            >
              <ServicesBentoGrid services={filtered} max4={false} />
            </motion.div>
          </AnimatePresence>

          {/* Empty state */}
          {filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '80px 0', color: 'var(--text-muted)' }}>
              <div style={{ fontSize: 48, marginBottom: 16 }}>✨</div>
              <p style={{ fontFamily: '"DM Sans", sans-serif', fontSize: 16 }}>No services found in this category.</p>
            </div>
          )}
        </div>
      </section>
    </PageTransition>
  );
}

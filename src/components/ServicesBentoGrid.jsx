import { useNavigate } from 'react-router-dom';
import { formatDuration } from '../utils/dataCache';

/**
 * Shared Bento Grid component for Services sections.
 * Used in both Home.jsx (first 4) and Services.jsx (all).
 */
export default function ServicesBentoGrid({ services = [], max4 = false }) {
  const navigate = useNavigate();

  if (services.length === 0) {
    return (
      <p style={{ color: 'var(--text-muted)', padding: '40px 0', textAlign: 'center' }}>
        No services available yet.
      </p>
    );
  }

  const bentoServices = max4 ? services.slice(0, 4) : services.slice(0, 4);
  const extraServices = max4 ? [] : services.slice(4);

  return (
    <div>
      {/* ── Bento Grid (first 4) ──────────────────────────────────── */}
      <div className="services-bento-grid">
        {bentoServices.map((service, i) => (
          <BentoCard key={service._id || i} service={service} index={i} navigate={navigate} />
        ))}
      </div>

      {/* ── Extra services (5+) in 3-col grid ────────────────────── */}
      {extraServices.length > 0 && (
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
          gap: 16,
          marginTop: 16,
        }}>
          {extraServices.map((service, i) => (
            <BentoCard key={service._id || i} service={service} index={i + 4} navigate={navigate} fixedHeight={280} />
          ))}
        </div>
      )}

      <style>{`
        /* ── Grid layout ── */
        .services-bento-grid {
          display: grid;
          grid-template-columns: 1.6fr 1fr;
          grid-template-rows: 420px 300px;
          gap: 16px;
          width: 100%;
        }
        .services-bento-grid > *:nth-child(1) { grid-column: 1; grid-row: 1; }
        .services-bento-grid > *:nth-child(2) { grid-column: 2; grid-row: 1; }
        .services-bento-grid > *:nth-child(3) { grid-column: 1; grid-row: 2; }
        .services-bento-grid > *:nth-child(4) { grid-column: 2; grid-row: 2; }

        /* ── Bento card base ── */
        .service-bento-card {
          position: relative;
          overflow: hidden;
          border-radius: 22px;
          cursor: pointer;
          display: block;
          height: 100%;
          border: 1px solid rgba(212,96,122,0.12);
          box-shadow: 0 4px 20px rgba(180,80,110,0.07);
          transition: transform 0.42s cubic-bezier(0.175,0.885,0.32,1.275),
                      box-shadow 0.42s ease,
                      border-color 0.42s ease;
        }

        .service-bento-card:hover {
          transform: scale(1.025) translateY(-6px);
          box-shadow: 0 28px 60px rgba(180,80,110,0.22), 0 6px 20px rgba(180,80,110,0.12);
          border-color: rgba(212,96,122,0.40);
        }

        /* Image */
        .service-bento-card img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          transition: transform 0.65s cubic-bezier(0.25,0.46,0.45,0.94);
          display: block;
        }
        .service-bento-card:hover img { transform: scale(1.1); }

        /* ── Overlay — gradient layers ── */
        .service-bento-overlay {
          position: absolute;
          inset: 0;
          background:
            linear-gradient(to top,  rgba(28,10,26,0.90) 0%, rgba(28,10,26,0.25) 45%, transparent 100%),
            linear-gradient(to right, rgba(212,96,122,0.10) 0%, transparent 50%);
          transition: background 0.45s ease;
        }
        .service-bento-card:hover .service-bento-overlay {
          background:
            linear-gradient(to top,  rgba(28,10,26,0.96) 0%, rgba(45,21,48,0.45) 55%, rgba(212,96,122,0.08) 100%),
            linear-gradient(135deg, rgba(212,96,122,0.18) 0%, transparent 60%);
        }

        /* ── Rose gradient glow on hover (bottom edge) ── */
        .service-bento-card::after {
          content: '';
          position: absolute;
          bottom: 0; left: 0; right: 0;
          height: 3px;
          background: linear-gradient(90deg, rgba(212,96,122,0), rgba(212,96,122,0.8), rgba(212,96,122,0));
          opacity: 0;
          transition: opacity 0.4s;
          z-index: 5;
        }
        .service-bento-card:hover::after { opacity: 1; }

        /* ── Category badge ── */
        .service-bento-cat-badge {
          position: absolute;
          top: 16px;
          left: 16px;
          background: rgba(212,96,122,0.20);
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          border: 1px solid rgba(232,160,180,0.40);
          color: #FAF0F5;
          padding: 4px 13px;
          border-radius: 20px;
          font-size: 10px;
          font-family: "DM Sans", sans-serif;
          text-transform: uppercase;
          letter-spacing: 1.5px;
          z-index: 3;
          font-weight: 600;
          transition: background 0.3s;
        }
        .service-bento-card:hover .service-bento-cat-badge {
          background: rgba(212,96,122,0.35);
        }

        /* ── Price badge ── */
        .service-bento-price-badge {
          position: absolute;
          top: 16px;
          right: 16px;
          background: linear-gradient(135deg, rgba(196,137,58,0.85), rgba(212,168,83,0.75));
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          color: #fff;
          padding: 4px 13px;
          border-radius: 20px;
          font-size: 12px;
          font-weight: 700;
          z-index: 3;
          box-shadow: 0 3px 12px rgba(196,137,58,0.30);
          font-family: "DM Sans", sans-serif;
        }

        /* ── Book button ── */
        .service-bento-book-btn {
          background: rgba(255,255,255,0.12);
          backdrop-filter: blur(10px);
          -webkit-backdrop-filter: blur(10px);
          border: 1px solid rgba(255,255,255,0.30);
          color: #FAF0F5;
          padding: 8px 20px;
          border-radius: 30px;
          font-size: 12px;
          font-family: "DM Sans", sans-serif;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.32s cubic-bezier(0.175,0.885,0.32,1.275);
          white-space: nowrap;
          flex-shrink: 0;
          letter-spacing: 0.4px;
        }
        .service-bento-card:hover .service-bento-book-btn {
          background: linear-gradient(135deg, #E8849C, #C9607A);
          border-color: transparent;
          transform: translateX(5px);
          box-shadow: 0 6px 20px rgba(212,96,122,0.40);
        }

        /* ── Shimmer sweep on hover ── */
        .service-bento-shimmer {
          position: absolute;
          top: 0; left: -100%;
          width: 50%;
          height: 100%;
          background: linear-gradient(90deg, transparent, rgba(255,255,255,0.07), transparent);
          transform: skewX(-18deg);
          pointer-events: none;
          z-index: 4;
          transition: none;
        }
        .service-bento-card:hover .service-bento-shimmer {
          left: 160%;
          transition: left 0.7s ease;
        }

        @media (max-width: 768px) {
          .services-bento-grid {
            grid-template-columns: 1fr;
            grid-template-rows: repeat(4, 260px);
          }
          .services-bento-grid > * { grid-column: 1 !important; grid-row: auto !important; }
        }
      `}</style>
    </div>
  );
}

function BentoCard({ service, index, navigate, fixedHeight }) {
  const price = service.discount > 0
    ? Math.round(service.price * (1 - service.discount / 100))
    : service.price;

  return (
    <div
      className="service-bento-card"
      style={fixedHeight ? { height: fixedHeight } : {}}
      data-aos="fade-up"
      data-aos-delay={index * 80}
      onClick={() => navigate(`/services/${service._id}`)}
    >
      {service.imageUrl ? (
        <img src={service.imageUrl} alt={service.name} loading="lazy" />
      ) : (
        <div style={{
          width: '100%', height: '100%',
          background: 'linear-gradient(135deg, rgba(232,160,180,0.12), rgba(249,203,217,0.18))',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 52, borderRadius: 22,
        }}>✂</div>
      )}

      <div className="service-bento-overlay" />
      <div className="service-bento-shimmer" />

      {/* Category badge */}
      {service.category?.name && (
        <span className="service-bento-cat-badge">{service.category.name}</span>
      )}

      {/* Price badge */}
      <span className="service-bento-price-badge">Rs. {price}</span>

      {/* Bottom content */}
      <div style={{
        position: 'absolute', bottom: 0, left: 0, right: 0,
        padding: '22px 24px',
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
        zIndex: 3,
      }}>
        <div>
          <p style={{
            fontFamily: '"Cormorant Garamond", Georgia, serif',
            fontSize: 22, fontWeight: 700,
            color: '#FAF0F5',
            textTransform: 'uppercase',
            letterSpacing: 1,
            margin: 0, lineHeight: 1.2,
            textShadow: '0 2px 10px rgba(0,0,0,0.6)',
          }}>{service.name}</p>
          {service.duration && (
            <p style={{
              fontSize: 11, color: 'rgba(232,200,210,0.75)',
              margin: '5px 0 0', fontFamily: '"DM Sans", sans-serif',
              letterSpacing: 1.5, textTransform: 'uppercase',
            }}>
              ⏱ {formatDuration(service.duration)}
            </p>
          )}
          {service.discount > 0 && (
            <span style={{
              display: 'inline-block', marginTop: 6,
              background: 'linear-gradient(135deg,#E8849C,#C9607A)',
              color: '#fff', fontSize: 10, fontWeight: 700,
              padding: '2px 10px', borderRadius: 20,
              fontFamily: '"DM Sans", sans-serif', letterSpacing: 1,
            }}>
              {service.discount}% OFF
            </span>
          )}
        </div>
        <button
          className="service-bento-book-btn"
          onClick={e => { e.stopPropagation(); navigate(`/services/${service._id}`); }}
        >
          View →
        </button>
      </div>
    </div>
  );
}

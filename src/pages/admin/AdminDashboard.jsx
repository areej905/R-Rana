import { useEffect, useState, useRef, useCallback } from 'react';
import { Line, Bar } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler, Tooltip, Legend } from 'chart.js';
import { FaMoneyBillWave, FaChartLine, FaShoppingBag, FaCalendarAlt, FaHourglassHalf, FaCheckCircle } from 'react-icons/fa';
import { useNavigate } from 'react-router-dom';
import API from '../../utils/api';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, Filler, Tooltip, Legend);

// ── Count-up animation ──────────────────────────────────────
function CountUp({ end, duration = 900 }) {
  const [count, setCount] = useState(0);
  const ref = useRef(null);
  useEffect(() => {
    let startTime = null;
    const step = (ts) => {
      if (!startTime) startTime = ts;
      const progress = Math.min((ts - startTime) / duration, 1);
      setCount(Math.floor(progress * end));
      if (progress < 1) ref.current = requestAnimationFrame(step);
    };
    ref.current = requestAnimationFrame(step);
    return () => cancelAnimationFrame(ref.current);
  }, [end, duration]);
  return <>{count.toLocaleString()}</>;
}

// ── Skeleton loaders ─────────────────────────────────────────
const SkeletonCard = () => (
  <div className="stat-card" style={{ borderLeft: '3px solid rgba(232,160,180,0.15)' }}>
    <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(255,255,255,0.06)', marginBottom: 14, animation: 'skPulse 1.4s ease-in-out infinite' }} />
    <div style={{ height: 26, width: '55%', borderRadius: 6, background: 'rgba(255,255,255,0.06)', marginBottom: 8, animation: 'skPulse 1.4s ease-in-out infinite 0.1s' }} />
    <div style={{ height: 13, width: '38%', borderRadius: 4, background: 'rgba(255,255,255,0.04)', animation: 'skPulse 1.4s ease-in-out infinite 0.2s' }} />
  </div>
);

const SkeletonRow = () => (
  <tr>
    {[140, 110, 90, 80, 70, 70].map((w, i) => (
      <td key={i}>
        <div style={{ height: 13, width: w, borderRadius: 4, background: 'rgba(255,255,255,0.05)', animation: `skPulse 1.4s ease-in-out infinite ${i * 0.05}s` }} />
      </td>
    ))}
  </tr>
);

export default function AdminDashboard() {
  const navigate = useNavigate();
  const adminName = localStorage.getItem('adminName') || 'Admin';

  const initCache = () => {
    try { return JSON.parse(localStorage.getItem('dashboardCache') || 'null'); }
    catch { return null; }
  };
  const cached = initCache();

  const [stats, setStats] = useState(cached?.data?.stats || null);
  const [recentBookings, setRecentBookings] = useState(cached?.data?.recentBookings || null);
  const [lowStockItems, setLowStockItems] = useState(cached?.data?.lowStockItems || []);
  const [weeklyData, setWeeklyData] = useState(cached?.data?.weeklyData || { labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], data: [0, 0, 0, 0, 0, 0, 0], orderData: [0, 0, 0, 0, 0, 0, 0] });
  const [lastUpdated, setLastUpdated] = useState(cached?.cachedAt ? new Date(cached.cachedAt) : null);
  const [isLive, setIsLive] = useState(false);
  const pollRef = useRef(null);

  const applyData = useCallback((data) => {
    setStats(data.stats);
    setRecentBookings(data.recentBookings || []);
    setLowStockItems(data.lowStockItems || []);
    if (data.weeklyData) setWeeklyData(data.weeklyData);
    setLastUpdated(new Date());
    setIsLive(true);
    setTimeout(() => setIsLive(false), 2000);
  }, []);
  useEffect(() => {
    // 2️⃣ Fetch fresh immediately
    const refresh = () => {
      API.get('/reports/dashboard')
        .then(res => {
          applyData(res.data);
          localStorage.setItem('dashboardCache', JSON.stringify({ data: res.data, cachedAt: Date.now() }));
        })
        .catch(err => console.error('Dashboard refresh error:', err));
    };

    refresh();
    // 3️⃣ Real-time: poll every 30 seconds
    pollRef.current = setInterval(refresh, 30000);
    return () => clearInterval(pollRef.current);
  }, [applyData]);

const statCards = [
  { label: 'Combined Revenue', value: stats?.combinedRevenue || 0, prefix: 'Rs. ', borderColor: '#D4A853', icon: FaChartLine, glow: '0 12px 28px rgba(212,168,83,0.35)' },
  { label: 'Service Bookings Rev.', value: stats?.totalRevenue || 0, prefix: 'Rs. ', borderColor: '#E8A0B4', icon: FaMoneyBillWave, glow: '0 12px 28px rgba(232,160,180,0.35)' },
  { label: 'Product Sales Rev.', value: stats?.productOrderRevenue || 0, prefix: 'Rs. ', borderColor: '#66BB6A', icon: FaShoppingBag, glow: '0 12px 28px rgba(102,187,106,0.35)' },
  { label: 'Total Bookings', value: stats?.totalBookings || 0, prefix: '', borderColor: '#9B4F9E', icon: FaCalendarAlt, glow: '0 12px 28px rgba(155,79,158,0.35)' },
  { label: 'Pending', value: stats?.pendingBookings || 0, prefix: '', borderColor: '#FFB74D', icon: FaHourglassHalf, glow: '0 12px 28px rgba(255,183,77,0.35)' },
  { label: 'Completed', value: stats?.completedBookings || 0, prefix: '', borderColor: '#66BB6A', icon: FaCheckCircle, glow: '0 12px 28px rgba(102,187,106,0.35)' },
];

const chartData = {
  labels: weeklyData.labels,
  datasets: [
    {
      label: 'Booking Revenue (Rs.)',
      data: weeklyData.data,
      backgroundColor: 'rgba(232,160,180,0.75)',
      borderColor: '#E8A0B4',
      borderWidth: 2,
      borderRadius: 8,
      borderSkipped: false,
      hoverBackgroundColor: '#E8A0B4',
    },
    {
      label: 'Product Sales (Rs.)',
      data: weeklyData.orderData || weeklyData.data.map(() => 0),
      backgroundColor: 'rgba(102,187,106,0.70)',
      borderColor: '#66BB6A',
      borderWidth: 2,
      borderRadius: 8,
      borderSkipped: false,
      hoverBackgroundColor: '#66BB6A',
    },
  ],
};

const chartOptions = {
  responsive: true,
  maintainAspectRatio: true,
  animation: { duration: 600 },
  plugins: {
    legend: {
      labels: { color: '#D4A8B8', font: { family: 'DM Sans' }, padding: 16 },
      onClick: () => { },
    },
    tooltip: {
      backgroundColor: '#1C0A1A',
      titleColor: '#E8A0B4',
      bodyColor: '#FAF0F5',
      borderColor: 'rgba(232,160,180,0.2)',
      borderWidth: 1,
      callbacks: {
        label: (ctx) => ` Rs. ${ctx.parsed.y.toLocaleString()}`,
      },
    },
  },
  scales: {
    x: {
      grid: { color: 'rgba(232,160,180,0.05)' },
      ticks: { color: '#8B6070', font: { family: 'DM Sans', size: 11 } },
      stacked: false,
    },
    y: {
      grid: { color: 'rgba(232,160,180,0.05)' },
      ticks: {
        color: '#8B6070',
        font: { family: 'DM Sans', size: 11 },
        callback: (v) => `Rs. ${v.toLocaleString()}`,
      },
      beginAtZero: true,
    },
  },
};

return (
  <div>
    <style>{`
        @keyframes skPulse {
          0%, 100% { opacity: 1 }
          50%       { opacity: 0.35 }
        }
        @keyframes liveGlow {
          0%, 100% { opacity: 1 }
          50% { opacity: 0.4 }
        }
      `}</style>

    {/* ── Top bar ── */}
    <div className="topbar">
      <h2 className="gradient-heading-sm">Dashboard</h2>
      <div className="d-flex align-items-center gap-3">
        {/* Live indicator */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span style={{
            width: 7, height: 7, borderRadius: '50%',
            background: isLive ? '#66BB6A' : 'rgba(102,187,106,0.4)',
            display: 'inline-block',
            transition: 'background 0.5s',
            animation: 'liveGlow 2s infinite',
          }} />
          {lastUpdated ? `Live · ${lastUpdated.toLocaleTimeString()}` : 'Connecting…'}
        </div>
        <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{adminName}</span>
        <div className="initials-avatar-sm">{adminName[0]?.toUpperCase() || 'A'}</div>
      </div>
    </div>

    {/* ── Stat Cards ── */}
    <div className="row g-4 mb-4">
      {statCards.map((s, i) => (
        <div key={i} className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={i * 70}>
          {!stats
            ? <SkeletonCard />
            : (
              <div
                style={{
                  background: 'var(--glass-bg)',
                  border: '1px solid var(--glass-border)',
                  borderRadius: '24px',
                  padding: '24px',
                  display: 'flex',
                  flexDirection: 'column',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275)',
                  cursor: 'pointer',
                  boxShadow: 'var(--shadow-card)',
                }}
                onMouseEnter={e => {
                  e.currentTarget.style.transform = 'translateY(-6px)';
                  e.currentTarget.style.boxShadow = s.glow;
                  e.currentTarget.style.borderColor = `${s.borderColor}88`;
                }}
                onMouseLeave={e => {
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.boxShadow = 'var(--shadow-card)';
                  e.currentTarget.style.borderColor = 'var(--glass-border)';
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '22px' }}>
                  <div style={{
                    width: '56px', height: '56px',
                    borderRadius: '18px',
                    background: `linear-gradient(135deg, ${s.borderColor}33, ${s.borderColor}11)`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: s.borderColor, fontSize: '1.8rem',
                    border: `1px solid ${s.borderColor}40`,
                    boxShadow: `inset 0 0 10px ${s.borderColor}11`
                  }}>
                    <s.icon />
                  </div>
                  <div style={{ width: '40px', height: '4px', borderRadius: '4px', background: s.borderColor, opacity: 0.4 }} />
                </div>

                <div>
                  <div style={{ fontSize: '2.1rem', fontWeight: '800', color: 'var(--text-primary)', lineHeight: '1.1', fontFamily: 'var(--font-heading)' }}>
                    <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)', fontWeight: 600, verticalAlign: 'middle', marginRight: 4 }}>{s.prefix}</span>
                    <CountUp end={s.value} />
                  </div>
                  <div style={{ fontSize: '0.9rem', color: 'var(--text-muted)', fontWeight: '600', marginTop: '10px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
                    {s.label}
                  </div>
                </div>
              </div>
            )
          }
        </div>
      ))}
    </div>


    {/* ── Chart + Quick Actions ── */}
    <div className="row g-4 mb-4">
      <div className="col-lg-8" data-aos="fade-up">
        <div className="chart-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
            <div>
              <h3 style={{ fontSize: '1.4rem', fontWeight: 700, margin: 0 }}>Total Sales Overview</h3>
              <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: '4px 0 0' }}>Booking Revenue + Product Sales · Last 7 Days</p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--accent-gold)' }}>
                Rs. {((stats?.combinedRevenue) || 0).toLocaleString()}
              </div>
              <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Combined Total</div>
            </div>
          </div>
          <Bar data={chartData} options={chartOptions} />
        </div>
      </div>
      <div className="col-lg-4" data-aos="fade-up" data-aos-delay="80">
        <div className="glass-card p-4" style={{ height: '100%', display: 'flex', flexDirection: 'column' }}>
          <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>Quick Actions</h3>
          <div className="d-flex flex-column gap-3">
            <button className="btn-gold" onClick={() => navigate('/admin/services')}>+ Add Service</button>
            <button className="btn-gold" onClick={() => navigate('/admin/deals')}>+ Add Deal</button>
            <button className="btn-outline-gold" onClick={() => navigate('/admin/staff')}>+ Add Staff</button>
          </div>

          {/* Low Stock Alerts */}
          <div style={{ marginTop: 24, flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12 }}>
              <span style={{ fontSize: '1rem' }}>⚠️</span>
              <h5 style={{ color: '#EF5350', fontSize: '0.88rem', fontWeight: 800, margin: 0, letterSpacing: 0.5 }}>Low Stock Alerts</h5>
              {lowStockItems.length > 0 && (
                <span style={{ marginLeft: 'auto', background: 'rgba(239,83,80,0.12)', color: '#EF5350', border: '1px solid rgba(239,83,80,0.3)', borderRadius: 20, padding: '1px 10px', fontSize: '0.7rem', fontWeight: 800 }}>
                  {lowStockItems.length} items
                </span>
              )}
            </div>

            {lowStockItems.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                <div style={{ fontSize: '1.5rem', marginBottom: 6 }}>✅</div>
                All stock levels OK
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {lowStockItems.map((item, i) => (
                  <div key={i} style={{
                    background: 'rgba(239,83,80,0.05)',
                    border: '1px solid rgba(239,83,80,0.18)',
                    borderLeft: '3px solid #EF5350',
                    borderRadius: 10,
                    padding: '8px 12px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 8,
                  }}>
                    {/* Product name */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        📦 {item.productName}
                      </div>
                      {item.unit && (
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: 2 }}>
                          Unit: <strong style={{ color: 'var(--text-secondary)' }}>{item.unit}</strong>
                        </div>
                      )}
                    </div>
                    {/* Quantity badge */}
                    <div style={{ textAlign: 'center', flexShrink: 0 }}>
                      <div style={{
                        background: item.quantity <= 5 ? 'rgba(239,83,80,0.18)' : 'rgba(255,183,77,0.15)',
                        color: item.quantity <= 5 ? '#EF5350' : '#FFB74D',
                        border: `1px solid ${item.quantity <= 5 ? 'rgba(239,83,80,0.35)' : 'rgba(255,183,77,0.35)'}`,
                        borderRadius: 8,
                        padding: '3px 10px',
                        fontWeight: 800,
                        fontSize: '0.88rem',
                        lineHeight: 1.3,
                      }}>
                        {item.quantity}
                      </div>
                      <div style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {item.unit || 'units'} left
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>

    {/* ── Recent Bookings ── */}
    <div className="glass-card p-4" data-aos="fade-up">
      <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', fontSize: '1.4rem', fontWeight: 700, marginBottom: 20 }}>Recent Bookings</h3>
      <div className="table-responsive">
        <table className="table-dark-custom" style={{ minWidth: 700 }}>
          <thead>
            <tr style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: '0.05em' }}>
              <th>ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Payment</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {!recentBookings
              ? [1, 2, 3, 4, 5].map(i => <SkeletonRow key={i} />)
              : recentBookings.length === 0
                ? <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No bookings yet</td></tr>
                : recentBookings.map((b, i) => (
                  <tr key={b._id || i}>
                    <td style={{ color: 'var(--accent-rose)', fontWeight: 600 }}>{b.bookingId}</td>
                    <td>{b.customerName}</td>
                    <td>{b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : '—'}</td>
                    <td>Rs. {(b.totalAmount || 0).toLocaleString()}</td>
                    <td>
                      <span className={
                        /easypaisa/i.test(b.paymentStatus) ? 'badge-easypaisa' :
                          /jazz/i.test(b.paymentStatus) ? 'badge-jazzcash' :
                            'badge-cash'
                      } style={{ borderRadius: 4, fontWeight: 700, fontSize: '0.82rem', padding: '4px 10px' }}>
                        {b.paymentStatus}
                      </span>
                    </td>
                    <td><span className={`status-badge status-${b.status}`} style={{ borderRadius: 4, fontWeight: 700, fontSize: '0.82rem', padding: '4px 10px' }}>{b.status}</span></td>
                  </tr>
                ))
            }
          </tbody>
        </table>
      </div>
    </div>
  </div>
);
}

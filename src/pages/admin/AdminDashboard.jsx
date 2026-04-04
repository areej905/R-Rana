import { useEffect, useState, useRef } from 'react';
import { FaDollarSign, FaCalendarCheck, FaClock, FaExclamationTriangle, FaPlus } from 'react-icons/fa';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend } from 'chart.js';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-toastify';
import API from '../../utils/api';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

function CountUp({ end, duration = 1500 }) {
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

export default function AdminDashboard() {
  const navigate = useNavigate();
  const adminName = localStorage.getItem('adminName') || 'Admin';

  const [stats, setStats] = useState({
    totalBookings: 0, completedBookings: 0,
    cancelledBookings: 0, pendingBookings: 0,
    totalRevenue: 0
  });
  const [recentBookings, setRecentBookings] = useState([]);
  const [lowStockItems, setLowStockItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await API.get('/reports/dashboard');
        setStats(res.data.stats);
        setRecentBookings(res.data.recentBookings || []);
        setLowStockItems(res.data.lowStockItems || []);
      } catch (err) {
        console.error(err);
        toast.error('Failed to load dashboard data');
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  const statCards = [
    { label: "Total Revenue", value: stats.totalRevenue, prefix: 'Rs. ', icon: FaDollarSign, borderColor: '#D4A853', iconBg: 'rgba(212,168,83,0.12)', iconColor: '#D4A853', hoverGlow: 'var(--glow-gold)' },
    { label: 'Total Bookings', value: stats.totalBookings, prefix: '', icon: FaCalendarCheck, borderColor: '#9B4F9E', iconBg: 'rgba(155,79,158,0.12)', iconColor: '#9B4F9E', hoverGlow: 'var(--glow-purple)' },
    { label: 'Pending', value: stats.pendingBookings, prefix: '', icon: FaClock, borderColor: '#FFB74D', iconBg: 'rgba(255,183,77,0.12)', iconColor: '#FFB74D', hoverGlow: '0 0 30px rgba(255,183,77,0.3)' },
    { label: 'Completed', value: stats.completedBookings, prefix: '', icon: FaExclamationTriangle, borderColor: '#66BB6A', iconBg: 'rgba(102,187,106,0.12)', iconColor: '#66BB6A', hoverGlow: '0 0 30px rgba(102,187,106,0.3)' },
  ];

  const chartData = {
    labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
    datasets: [{
      label: 'Revenue (Rs.)',
      data: [8500, 14000, 12800, 9500, 18000, 21000, 16500],
      borderColor: '#E8A0B4', backgroundColor: 'rgba(232,160,180,0.08)',
      fill: true, tension: 0.4, pointBackgroundColor: '#E8A0B4', pointRadius: 5,
      pointHoverRadius: 8, pointBorderColor: '#1C0A1A', pointBorderWidth: 2
    }]
  };

  const chartOptions = {
    responsive: true,
    animation: { duration: 2000 },
    plugins: { legend: { labels: { color: '#D4A8B8', font: { family: 'DM Sans' } } }, tooltip: { backgroundColor: '#1C0A1A', titleColor: '#E8A0B4', bodyColor: '#FAF0F5', borderColor: 'rgba(232,160,180,0.2)', borderWidth: 1 } },
    scales: { x: { grid: { color: 'rgba(232,160,180,0.05)' }, ticks: { color: '#8B6070' } }, y: { grid: { color: 'rgba(232,160,180,0.05)' }, ticks: { color: '#8B6070' } } }
  };

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
      <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
    </div>
  );

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Dashboard</h2>
        <div className="d-flex align-items-center gap-3">
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{adminName}</span>
          <div className="initials-avatar-sm">{adminName[0]?.toUpperCase() || 'A'}</div>
        </div>
      </div>

      <div className="row g-4 mb-4">
        {statCards.map((stat, i) => (
          <div key={i} className="col-lg-3 col-md-6" data-aos="fade-up" data-aos-delay={i * 100}>
            <div className="stat-card" style={{ borderLeft: `3px solid ${stat.borderColor}` }} onMouseEnter={e => e.currentTarget.style.boxShadow = stat.hoverGlow} onMouseLeave={e => e.currentTarget.style.boxShadow = 'var(--shadow-card)'}>
              <stat.icon className="stat-bg-icon" />
              <div className="stat-icon" style={{ background: stat.iconBg, color: stat.iconColor }}><stat.icon /></div>
              <div className="stat-value">{stat.prefix}<CountUp end={stat.value} /></div>
              <div className="stat-label">{stat.label}</div>
            </div>
          </div>
        ))}
      </div>

      <div className="row g-4 mb-4">
        <div className="col-lg-8" data-aos="fade-up">
          <div className="chart-card">
            <h3>Weekly Revenue</h3>
            <Line data={chartData} options={chartOptions} />
          </div>
        </div>
        <div className="col-lg-4" data-aos="fade-up" data-aos-delay="100">
          <div className="glass-card p-4 h-100">
            <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>Quick Actions</h3>
            <div className="d-flex flex-column gap-3">
              <button className="btn-gold" onClick={() => navigate('/admin/services')}><FaPlus /> Add Service</button>
              <button className="btn-gold" onClick={() => navigate('/admin/deals')}><FaPlus /> Add Deal</button>
              <button className="btn-outline-gold" onClick={() => navigate('/admin/staff')}><FaPlus /> Add Staff</button>
            </div>
            {lowStockItems.length > 0 && (
              <div className="mt-4">
                <h5 style={{ color: '#EF5350', fontSize: '0.85rem', marginBottom: 10 }}>⚠ Low Stock Alerts</h5>
                {lowStockItems.map((item, i) => (
                  <div key={i} style={{ fontSize: '0.78rem', color: 'var(--text-muted)', padding: '4px 0', borderBottom: '1px solid var(--glass-border)' }}>
                    {item.productName} — <span style={{ color: '#EF5350', fontWeight: 600 }}>{item.quantity} {item.unit}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="glass-card p-4" data-aos="fade-up">
        <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>Recent Bookings</h3>
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: '700px' }}>
            <thead><tr><th>ID</th><th>Customer</th><th>Date</th><th>Amount</th><th>Payment</th><th>Status</th></tr></thead>
            <tbody>
              {recentBookings.slice(0, 5).map((b, i) => (
                <tr key={b._id || i} data-aos="fade-up" data-aos-delay={i * 50}>
                  <td style={{ color: 'var(--accent-rose)', fontWeight: 600 }}>{b.bookingId}</td>
                  <td>{b.customerName}</td>
                  <td>{b.bookingDate ? new Date(b.bookingDate).toLocaleDateString() : '—'}</td>
                  <td>Rs. {(b.totalAmount || 0).toLocaleString()}</td>
                  <td><span className="badge-gold">{b.paymentStatus}</span></td>
                  <td><span className={`status-badge status-${b.status}`}>{b.status}</span></td>
                </tr>
              ))}
              {recentBookings.length === 0 && (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No bookings yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

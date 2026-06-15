import { useState, useEffect, useCallback } from 'react';
import { FaMoneyBillWave, FaShoppingBag, FaChartLine, FaTimesCircle, FaCheckCircle, FaClock, FaTruck } from 'react-icons/fa';
import { Bar, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend } from 'chart.js';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

const getToken = () => localStorage.getItem('financeToken') || localStorage.getItem('adminToken');

const StatCard = ({ icon: Icon, label, value, color, sub }) => (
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
      height: '100%',
    }}
    onMouseEnter={e => {
      e.currentTarget.style.transform = 'translateY(-6px)';
      e.currentTarget.style.boxShadow = `0 12px 28px ${color}40`;
      e.currentTarget.style.borderColor = `${color}88`;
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
        background: `linear-gradient(135deg, ${color}33, ${color}11)`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: color, fontSize: '1.8rem',
        border: `1px solid ${color}40`,
        boxShadow: `inset 0 0 10px ${color}11`
      }}>
        {Icon && <Icon />}
      </div>
      <div style={{ width: '40px', height: '4px', borderRadius: '4px', background: color, opacity: 0.4 }} />
    </div>

    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div style={{ fontSize: '1.9rem', fontWeight: '800', color: 'var(--text-primary)', lineHeight: '1.1', fontFamily: 'var(--font-heading)' }}>
        {value}
      </div>
      <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: '600', marginTop: '10px', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
        {label}
      </div>
      {sub && <div style={{ fontSize: '0.75rem', color, marginTop: '8px', fontWeight: '700' }}>{sub}</div>}
    </div>
  </div>
);

export default function FinanceDashboard() {
  const [summary, setSummary]     = useState(() => getCached('finSummary') || {});
  const [orderSum, setOrderSum]   = useState(() => getCached('finOrderSum') || {});
  const [mySalary, setMySalary]   = useState(() => getCached('finMySalary') || []);
  const [loading, setLoading]     = useState(!getCached('finSummary'));
  const [dateRange, setDateRange] = useState({ from: '', to: '' });

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange.from) params.from = dateRange.from;
      if (dateRange.to)   params.to   = dateRange.to;

      const [rptRes, ordRes, salRes] = await Promise.all([
        API.get('/reports/revenue/summary', { params, headers: { Authorization: `Bearer ${getToken()}` } }),
        API.get('/orders/finance-summary',  { params, headers: { Authorization: `Bearer ${getToken()}` } }),
        API.get('/salary/mine',             { headers: { Authorization: `Bearer ${getToken()}` } }),
      ]);
      setSummary(rptRes.data.data || {});
      setOrderSum(ordRes.data.data || {});
      setMySalary(salRes.data.data || []);
      if (!params.from && !params.to) {
        setCached('finSummary', rptRes.data.data || {});
        setCached('finOrderSum', ordRes.data.data || {});
        setCached('finMySalary', salRes.data.data || []);
      }
    } catch { toast.error('Failed to load finance data'); }
    finally { setLoading(false); }
  }, [dateRange]);

  useEffect(() => { fetchAll(); }, []);

  const serviceRev = summary.totalRevenue || 0;
  const productRev = orderSum.totalRevenue || 0;
  const combined   = serviceRev + productRev;
  const codPending = orderSum.codPending || 0;

  const handleClaimSalary = async (cycleId) => {
    try {
      await API.put(`/salary/${cycleId}/claim`, {}, { headers: { Authorization: `Bearer ${getToken()}` } });
      toast.success('Salary claimed successfully!');
      fetchAll();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to claim salary');
    }
  };

  const doughnutData = {
    labels: ['Service Revenue', 'Product Revenue'],
    datasets: [{ data: [serviceRev, productRev], backgroundColor: ['#E8A0B4', '#D4A853'], borderWidth: 0 }],
  };

  const PIE_OPTS = {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { color: '#D4A8B8', font: { size: 12 }, padding: 16, boxWidth: 14 } },
      tooltip: { backgroundColor: '#1C0A1A', titleColor: '#E8A0B4', bodyColor: '#FAF0F5', callbacks: { label: ctx => ` Rs. ${ctx.parsed.toLocaleString()}` } }
    }
  };

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm" style={{ background: 'linear-gradient(135deg,#D4A853,#F0C875)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Finance Dashboard
        </h2>
        <button onClick={async () => { await fetchAll(); toast.success('Dashboard Refreshed!', { autoClose: 1500 }); }} className="btn-gold" style={{ padding: '8px 18px', fontSize: '0.85rem' }}>
          ↺ Refresh
        </button>
      </div>

      {/* Date Filter */}
      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <div className="row g-3 align-items-end">
          <div className="col-md-4">
            <label className="form-label-gold">From Date</label>
            <input type="date" className="form-control form-control-dark" value={dateRange.from} onChange={e => setDateRange(p => ({ ...p, from: e.target.value }))} />
          </div>
          <div className="col-md-4">
            <label className="form-label-gold">To Date</label>
            <input type="date" className="form-control form-control-dark" value={dateRange.to} onChange={e => setDateRange(p => ({ ...p, to: e.target.value }))} />
          </div>
          <div className="col-md-4 d-flex align-items-center gap-2">
            <button onClick={async () => { await fetchAll(); toast.success('Filter Applied!', { autoClose: 1500 }); }} className="btn-gold" style={{ flex: 1, padding: '10px', height: '46px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              Apply Filter
            </button>
            <button onClick={async () => { setDateRange({ from: '', to: '' }); await new Promise(r => setTimeout(r, 50)); await fetchAll(); toast.success('Showing All Time Data', { autoClose: 1500 }); }} className="btn-outline-gold" style={{ padding: '10px 14px', whiteSpace: 'nowrap', height: '46px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              All Time
            </button>
          </div>
        </div>
      </div>

      {/* My Salary Card */}
      {mySalary.length > 0 && (
        <div className="glass-card p-4 mb-4" data-aos="fade-up" style={{ borderLeft: '4px solid #66BB6A' }}>
          <h3 style={{ color: '#66BB6A', marginBottom: 16, fontFamily: 'var(--font-heading)', display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaMoneyBillWave /> My Salary Claims
          </h3>
          <div className="row g-3">
            {mySalary.map(cycle => (
              <div key={cycle._id} className="col-12 col-md-6 col-lg-4">
                <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: 12, padding: '16px' }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 4 }}>
                    {new Date(cycle.year, cycle.month - 1).toLocaleString('default', { month: 'long' })} {cycle.year}
                  </div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                    Rs. {cycle.finalAmount.toLocaleString()}
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 12 }}>
                    <span style={{
                      padding: '4px 10px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 700,
                      background: cycle.status === 'claimed' ? 'rgba(102,187,106,0.1)' : cycle.status === 'sent' ? 'rgba(255,183,77,0.1)' : 'rgba(255,255,255,0.05)',
                      color: cycle.status === 'claimed' ? '#66BB6A' : cycle.status === 'sent' ? '#FFB74D' : 'var(--text-muted)'
                    }}>
                      {cycle.status === 'claimed' ? '✅ Claimed' : cycle.status === 'sent' ? '⏳ Pending Claim' : 'Pending'}
                    </span>
                    {cycle.status === 'sent' && (
                      <button onClick={() => handleClaimSalary(cycle._id)} className="btn-gold" style={{ padding: '6px 12px', fontSize: '0.8rem' }}>
                        Confirm Receipt
                      </button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Revenue Cards */}
      <div className="row g-3 mb-4" data-aos="fade-up">
            <div className="col-6 col-lg-3">
              <StatCard icon={FaMoneyBillWave} label="Service Revenue" value={`Rs. ${serviceRev.toLocaleString()}`} color="#E8A0B4" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard icon={FaShoppingBag} label="Product Revenue" value={`Rs. ${productRev.toLocaleString()}`} color="#D4A853" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard icon={FaChartLine} label="Combined Revenue" value={`Rs. ${combined.toLocaleString()}`} color="#66BB6A" sub="▲ Total Income" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard icon={FaClock} label="COD Pending" value={`Rs. ${codPending.toLocaleString()}`} color="#FFB74D" sub="Cash to collect" />
            </div>
          </div>

          {/* Order Stats */}
          <div className="row g-3 mb-4" data-aos="fade-up">
            <div className="col-6 col-lg-3">
              <StatCard icon={FaShoppingBag} label="Total Orders" value={orderSum.totalOrders || 0} color="#42A5F5" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard icon={FaClock} label="Pending Orders" value={orderSum.pendingOrders || 0} color="#FFB74D" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard icon={FaTruck} label="Delivered" value={orderSum.delivered || 0} color="#66BB6A" />
            </div>
            <div className="col-6 col-lg-3">
              <StatCard icon={FaTimesCircle} label="Cancelled" value={orderSum.cancelled || 0} color="#EF5350" />
            </div>
          </div>

          {/* Chart */}
          <div className="glass-card p-4 mb-4" data-aos="fade-up">
            <h3 style={{ color: '#D4A853', marginBottom: 16, fontFamily: 'var(--font-heading)' }}>Revenue Split</h3>
            <div style={{ height: 260 }}>
              {combined > 0
                ? <Doughnut data={doughnutData} options={PIE_OPTS} />
                : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>No revenue data yet</div>
              }
            </div>
          </div>

          {/* Booking summary from reports */}
          <div className="glass-card p-4" data-aos="fade-up">
            <h3 style={{ color: '#D4A853', marginBottom: 16, fontFamily: 'var(--font-heading)' }}>Bookings Summary</h3>
            <div className="row g-3">
              {[
                { label: 'Total Bookings', value: summary.totalBookings || 0, color: '#E8A0B4' },
                { label: 'Completed',      value: summary.completed || 0,     color: '#66BB6A' },
                { label: 'Pending',        value: summary.pending || 0,       color: '#FFB74D' },
                { label: 'Cancelled',      value: summary.cancelled || 0,     color: '#EF5350' },
              ].map(s => (
                <div key={s.label} className="col-6 col-md-3">
                  <div style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', borderRadius: 12, padding: '16px', textAlign: 'center' }}>
                    <div style={{ fontSize: 28, fontWeight: 900, color: s.color }}>{s.value}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>{s.label}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
    </div>
  );
}

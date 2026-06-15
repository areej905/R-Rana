import { useState, useEffect, useCallback, useRef } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Filler, Tooltip, Legend } from 'chart.js';
import { FaChartLine, FaMoneyBillWave, FaShoppingBag, FaFileInvoiceDollar, FaChartPie, FaCalendarAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Filler, Tooltip, Legend);

const CHART_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: {
    legend: { labels: { color: '#D4A8B8', font: { family: 'DM Sans', size: 12 } } },
    tooltip: { backgroundColor: '#1C0A1A', titleColor: '#E8A0B4', bodyColor: '#FAF0F5', borderColor: 'rgba(232,160,180,0.2)', borderWidth: 1, padding: 12 }
  },
  scales: {
    x: { grid: { color: 'rgba(232,160,180,0.05)' }, ticks: { color: '#8B6070', font: { size: 11 } } },
    y: { grid: { color: 'rgba(232,160,180,0.05)' }, ticks: { color: '#8B6070', font: { size: 11 }, callback: v => `Rs.${(v/1000).toFixed(0)}k` } }
  }
};
const PIE_OPTS = {
  responsive: true, maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { color: '#D4A8B8', font: { family: 'DM Sans', size: 12 }, padding: 16, boxWidth: 14 } },
    tooltip: { backgroundColor: '#1C0A1A', titleColor: '#E8A0B4', bodyColor: '#FAF0F5', callbacks: { label: ctx => ` Rs. ${ctx.parsed.toLocaleString()}` } }
  }
};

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

export default function Reports() {
  const cachedData = getCached('reportsCache') || {};
  const [daily,    setDaily]    = useState(cachedData.daily || []);
  const [summary,  setSummary]  = useState(cachedData.summary || {});
  const [expenses, setExpenses] = useState(cachedData.expenses || []);
  const [loading,  setLoading]  = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [expenseForm, setExpenseForm] = useState({ title: '', amount: '', category: '', date: '', notes: '' });
  const [showExpForm, setShowExpForm] = useState(false);
  const [activeChart, setActiveChart] = useState('bar'); // 'bar' | 'line'
  const [lastUpdated, setLastUpdated] = useState(null);
  const pollRef = useRef(null);

  const fetchAll = useCallback(async (showRefresh = false) => {
    if (showRefresh) setRefreshing(true); else setLoading(true);
    try {
      const params = {};
      if (dateRange.from) params.from = dateRange.from;
      if (dateRange.to)   params.to   = dateRange.to;

      const [dailyRes, summaryRes, expRes] = await Promise.all([
        API.get('/reports/revenue',         { params }),
        API.get('/reports/revenue/summary', { params }),
        API.get('/reports/expenses'),
      ]);
      const dailyData = dailyRes.data.data || [];
      const summaryData = summaryRes.data.data || {};
      const expData = expRes.data || [];
      
      setDaily(dailyData);
      setSummary(summaryData);
      setExpenses(expData);
      setLastUpdated(new Date());

      // Only cache if no date filters are applied (default view)
      if (!dateRange.from && !dateRange.to) {
        setCached('reportsCache', { daily: dailyData, summary: summaryData, expenses: expData });
      }

    } catch (err) {
      toast.error('Failed to load report data');
    } finally {
      setLoading(false); setRefreshing(false);
    }
  }, [dateRange]);

  useEffect(() => {
    fetchAll();
    // Auto-refresh every 60s (real-time revenue updates)
    pollRef.current = setInterval(() => fetchAll(true), 60000);
    return () => clearInterval(pollRef.current);
  }, []);  // eslint-disable-line

  const handleFilter = () => fetchAll(true);

  // ── Add Expense ──────────────────────────────────────
  const handleAddExpense = async () => {
    if (!expenseForm.title || !expenseForm.amount) return toast.warn('Title and amount required');
    try {
      await API.post('/reports/expenses', expenseForm);
      localStorage.removeItem('reportsCache');
      toast.success('Expense added!');
      setExpenseForm({ title: '', amount: '', category: '', date: '', notes: '' });
      setShowExpForm(false);
      fetchAll(true);
    } catch { toast.error('Failed to add expense'); }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await API.delete(`/reports/expenses/${id}`);
      localStorage.removeItem('reportsCache');
      toast.success('Expense deleted!');
      fetchAll(true);
    } catch { toast.error('Failed to delete'); }
  };

  // ── PDF Download ──────────────────────────────────────
  const handleDownloadPDF = async () => {
    try {
      const params = {};
      if (dateRange.from) params.from = dateRange.from;
      if (dateRange.to)   params.to   = dateRange.to;

      const res = await API.get('/reports/revenue/download', { responseType: 'blob', params });
      const blob = new Blob([res.data], { type: 'application/pdf' });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `BeautifyHub-Revenue-${new Date().toISOString().split('T')[0]}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (err) {
      console.error('PDF download error:', err.message);
    }
  };

  // ── Chart data ────────────────────────────────────────
  const labels   = daily.map(d => d.date);
  const revData  = daily.map(d => d.totalRevenue || 0);
  const totalRev = revData.reduce((a, b) => a + b, 0);
  const totalExp = expenses.reduce((s, e) => s + (e.amount || 0), 0);

  const barData = {
    labels,
    datasets: [{
      label: 'Revenue (Rs.)',
      data: revData,
      backgroundColor: 'rgba(232,160,180,0.7)',
      borderColor: '#E8A0B4',
      borderWidth: 1,
      borderRadius: 8,
      barThickness: labels.length > 14 ? 'flex' : 32,
    }]
  };

  const lineData = {
    labels,
    datasets: [{
      label: 'Revenue (Rs.)',
      data: revData,
      borderColor: '#E8A0B4',
      backgroundColor: 'rgba(232,160,180,0.08)',
      borderWidth: 2,
      pointBackgroundColor: '#E8A0B4',
      pointRadius: 4,
      fill: true,
      tension: 0.4,
    }]
  };

  const doughnutData = {
    labels: ['Cash', 'JazzCash', 'EasyPaisa'],
    datasets: [{
      data: [summary.cashRev || 0, summary.jazzcashRev || 0, summary.easypaisaRev || 0],
      backgroundColor: ['#D4A853', '#E8A0B4', '#9B4F9E'],
      borderWidth: 0,
    }]
  };

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Reports & Analytics</h2>
        <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
          {lastUpdated && (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#66BB6A', display: 'inline-block', animation: 'liveGlow 2s infinite' }} />
              {lastUpdated.toLocaleTimeString()}
            </span>
          )}
          <button onClick={() => fetchAll(true)} disabled={refreshing} className="btn-outline-gold" style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}>
            {refreshing ? '...' : 'Refresh'}
          </button>
        </div>
      </div>
      <style>{`@keyframes spin { to { transform:rotate(360deg) } } @keyframes liveGlow { 0%,100%{opacity:1} 50%{opacity:0.3} }`}</style>

      {/* ── Date Filter ── */}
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
          <div className="col-md-4 d-flex gap-2">
            <button onClick={handleFilter} className="btn-gold w-100" style={{ padding: '10px', fontSize: '0.85rem' }}>Apply Filter</button>
            <button onClick={() => { setDateRange({ from: '', to: '' }); setTimeout(() => fetchAll(true), 100); }} className="btn-outline-gold" style={{ padding: '10px 14px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}>All Time</button>
          </div>
        </div>
      </div>

      {/* ── Summary Cards ── */}
      <div className="row g-3 mb-4" data-aos="fade-up">
        <div className="col-6 col-lg-2">
          <StatCard icon={FaChartLine} label="Combined Revenue" value={`Rs. ${(totalRev + (summary.totalOrderRevenue||0)).toLocaleString()}`} color="#D4A853" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard icon={FaMoneyBillWave} label="Service Revenue" value={`Rs. ${totalRev.toLocaleString()}`} color="#E8A0B4" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard icon={FaShoppingBag} label="Product Sales" value={`Rs. ${(summary.totalOrderRevenue||0).toLocaleString()}`} color="#66BB6A" sub={`${summary.totalOrders||0} orders`} />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard icon={FaFileInvoiceDollar} label="Total Expenses" value={`Rs. ${totalExp.toLocaleString()}`} color="#EF5350" />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard icon={FaChartPie} label="Net Profit" value={`Rs. ${((totalRev + (summary.totalOrderRevenue||0)) - totalExp).toLocaleString()}`} color={(totalRev + (summary.totalOrderRevenue||0)) - totalExp >= 0 ? '#66BB6A' : '#EF5350'} sub={(totalRev + (summary.totalOrderRevenue||0)) - totalExp >= 0 ? '▲ Profitable' : '▼ Loss'} />
        </div>
        <div className="col-6 col-lg-2">
          <StatCard icon={FaCalendarAlt} label="Total Bookings" value={summary.totalBookings || 0} color="#E8A0B4"
            sub={`✔ ${(summary.completed || 0) + (summary.confirmed || 0)} · ✘ ${summary.cancelled || 0} · ⏳ ${summary.pending || 0}`}
          />
        </div>
      </div>

      {/* ── Charts Row ── */}
      <div className="row g-4 mb-4">
        <div className="col-lg-8" data-aos="fade-up">
          <div className="chart-card" style={{ height: 320 }}>
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 style={{ margin: 0 }}>Revenue Chart</h3>
              <div style={{ display: 'flex', gap: 8 }}>
                <button onClick={() => setActiveChart('bar')} style={{ padding: '4px 12px', borderRadius: 8, border: `1px solid ${activeChart === 'bar' ? 'var(--accent-rose)' : 'var(--glass-border)'}`, background: activeChart === 'bar' ? 'rgba(232,160,180,0.12)' : 'transparent', color: activeChart === 'bar' ? 'var(--accent-rose)' : 'var(--text-muted)', fontSize: '0.78rem', cursor: 'pointer' }}>Bar</button>
                <button onClick={() => setActiveChart('line')} style={{ padding: '4px 12px', borderRadius: 8, border: `1px solid ${activeChart === 'line' ? 'var(--accent-rose)' : 'var(--glass-border)'}`, background: activeChart === 'line' ? 'rgba(232,160,180,0.12)' : 'transparent', color: activeChart === 'line' ? 'var(--accent-rose)' : 'var(--text-muted)', fontSize: '0.78rem', cursor: 'pointer' }}>Line</button>
                <button onClick={handleDownloadPDF} className="btn-outline-gold" style={{ padding: '4px 12px', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: 4 }}>PDF Report</button>
              </div>
            </div>
            <div style={{ height: 240 }}>
              {daily.length === 0
                ? <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No revenue data for selected period</div>
                : activeChart === 'bar'
                  ? <Bar data={barData} options={CHART_OPTS} />
                  : <Line data={lineData} options={CHART_OPTS} />
              }
            </div>
          </div>
        </div>

        <div className="col-lg-4" data-aos="fade-up" data-aos-delay="100">
          <div className="chart-card" style={{ height: 320 }}>
            <h3 style={{ margin: '0 0 12px' }}>Payment Split</h3>
            <div style={{ height: 240 }}>
              {(summary.cashRev || summary.jazzcashRev || summary.easypaisaRev)
                ? <Doughnut data={doughnutData} options={PIE_OPTS} />
                : <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)', fontSize: '0.85rem' }}>No payment data</div>
              }
            </div>
          </div>
        </div>
      </div>

      {/* ── Daily Breakdown Table ── */}
      {daily.length > 0 && (
        <div className="glass-card p-4 mb-4" data-aos="fade-up">
          <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 16 }}>Daily Breakdown</h3>
          <div className="table-responsive">
            <table className="table-dark-custom" style={{ minWidth: 800 }}>
              <thead>
                <tr>
                  <th>Date</th><th>Revenue (Rs.)</th><th>Bookings</th>
                  <th style={{ color: '#66BB6A' }}>Confirmed</th>
                  <th style={{ color: '#42A5F5' }}>Completed</th>
                  <th style={{ color: '#EF5350' }}>Cancelled</th>
                  <th style={{ color: '#FFB74D' }}>Pending</th>
                  <th>Cash</th><th>JazzCash</th><th>EasyPaisa</th>
                </tr>
              </thead>
              <tbody>
                {daily.map(d => (
                  <tr key={d.date}>
                    <td style={{ fontFamily: 'monospace', fontWeight: 600, color: '#E8A0B4' }}>{d.date}</td>
                    <td style={{ fontWeight: 800, color: '#1C0A1A' }}>Rs. {(d.totalRevenue || 0).toLocaleString()}</td>
                    <td style={{ fontWeight: 600 }}>{d.totalBookings || 0}</td>
                    <td style={{ color: '#66BB6A' }}>{d.confirmed || 0}</td>
                    <td style={{ color: '#42A5F5' }}>{d.completed || 0}</td>
                    <td style={{ color: '#EF5350' }}>{d.cancelled || 0}</td>
                    <td style={{ color: '#FFB74D' }}>{d.pending || 0}</td>
                    <td style={{ fontSize: 12 }}>{d.cashRev ? `Rs.${d.cashRev.toLocaleString()}` : '—'}</td>
                    <td style={{ fontSize: 12 }}>{d.jazzcashRev ? `Rs.${d.jazzcashRev.toLocaleString()}` : '—'}</td>
                    <td style={{ fontSize: 12 }}>{d.easypaisaRev ? `Rs.${d.easypaisaRev.toLocaleString()}` : '—'}</td>
                  </tr>
                ))}
                {/* Totals row */}
                <tr style={{ borderTop: '2px solid rgba(232,160,180,0.2)', background: 'rgba(232,160,180,0.04)' }}>
                  <td style={{ fontWeight: 800, color: '#1C0A1A' }}>TOTAL</td>
                  <td style={{ fontWeight: 900, color: '#1C0A1A' }}>Rs. {totalRev.toLocaleString()}</td>
                  <td style={{ fontWeight: 800 }}>{summary.totalBookings || 0}</td>
                  <td style={{ color: '#66BB6A', fontWeight: 700 }}>{summary.confirmed || 0}</td>
                  <td style={{ color: '#42A5F5', fontWeight: 700 }}>{summary.completed || 0}</td>
                  <td style={{ color: '#EF5350', fontWeight: 700 }}>{summary.cancelled || 0}</td>
                  <td style={{ color: '#FFB74D', fontWeight: 700 }}>{summary.pending || 0}</td>
                  <td style={{ fontWeight: 700 }}>{summary.cashRev ? `Rs.${summary.cashRev.toLocaleString()}` : '—'}</td>
                  <td style={{ fontWeight: 700 }}>{summary.jazzcashRev ? `Rs.${summary.jazzcashRev.toLocaleString()}` : '—'}</td>
                  <td style={{ fontWeight: 700 }}>{summary.easypaisaRev ? `Rs.${summary.easypaisaRev.toLocaleString()}` : '—'}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Expenses ── */}
      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0 }}>Expenses</h3>
          <button className="btn-gold d-flex align-items-center gap-2" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={() => setShowExpForm(!showExpForm)}>
            + Add Expense
          </button>
        </div>
        {showExpForm && (
          <div className="row g-3 mb-4 p-3" style={{ background: 'rgba(232,160,180,0.04)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
            <div className="col-md-4"><label className="form-label-gold">Title *</label><input className="form-control form-control-dark" value={expenseForm.title} onChange={e => setExpenseForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Rent" /></div>
            <div className="col-md-3"><label className="form-label-gold">Amount (Rs.) *</label><input type="number" className="form-control form-control-dark" value={expenseForm.amount} onChange={e => setExpenseForm(p => ({ ...p, amount: e.target.value }))} /></div>
            <div className="col-md-3"><label className="form-label-gold">Category</label><input className="form-control form-control-dark" value={expenseForm.category} onChange={e => setExpenseForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g. Utilities" /></div>
            <div className="col-md-2"><label className="form-label-gold">Date</label><input type="date" className="form-control form-control-dark" value={expenseForm.date} onChange={e => setExpenseForm(p => ({ ...p, date: e.target.value }))} /></div>
            <div className="col-12"><label className="form-label-gold">Notes</label><input className="form-control form-control-dark" value={expenseForm.notes} onChange={e => setExpenseForm(p => ({ ...p, notes: e.target.value }))} /></div>
            <div className="col-12 d-flex gap-2">
              <button className="btn-gold" onClick={handleAddExpense}>Save</button>
              <button className="btn-outline-gold" onClick={() => setShowExpForm(false)}>Cancel</button>
            </div>
          </div>
        )}
        <div className="table-responsive">
          <table className="table-dark-custom">
            <thead><tr><th>Title</th><th>Category</th><th>Amount</th><th>Date</th><th>Notes</th><th>Action</th></tr></thead>
            <tbody>
              {expenses.map(e => (
                <tr key={e._id}>
                  <td style={{ fontWeight: 600 }}>{e.title}</td>
                  <td><span className="badge-gold">{e.category || '—'}</span></td>
                  <td style={{ color: '#EF5350', fontWeight: 600 }}>Rs. {(e.amount || 0).toLocaleString()}</td>
                  <td>{e.date ? new Date(e.date).toLocaleDateString() : '—'}</td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{e.notes || '—'}</td>
                  <td><button onClick={() => handleDeleteExpense(e._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}>Delete</button></td>
                </tr>
              ))}
              {expenses.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No expenses recorded</td></tr>}
            </tbody>
          </table>
        </div>
        {expenses.length > 0 && (
          <div style={{ marginTop: 12, textAlign: 'right' }}>
            Total Expenses: <span style={{ color: '#EF5350', fontWeight: 700 }}>Rs. {totalExp.toLocaleString()}</span>
            {' · '}Net: <span style={{ color: totalRev - totalExp >= 0 ? '#66BB6A' : '#EF5350', fontWeight: 700 }}>Rs. {(totalRev - totalExp).toLocaleString()}</span>
          </div>
        )}
      </div>
    </div>
  );
}

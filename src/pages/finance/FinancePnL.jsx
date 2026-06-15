import { useState, useEffect, useCallback } from 'react';
import { FaFileInvoiceDollar, FaPrint, FaArrowUp, FaArrowDown, FaBalanceScale, FaTimes, FaChevronRight, FaChartBar } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

const getToken = () => localStorage.getItem('financeToken') || localStorage.getItem('adminToken');
const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

/* ── Drill-down modal ─────────────────────────────────────────── */
function DrillModal({ title, color, items, columns, onClose }) {
  if (!items) return null;
  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,0.75)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }} onClick={onClose}>
      <div style={{
        background: 'var(--glass-bg)', border: `1px solid ${color}44`,
        borderRadius: 20, width: '100%', maxWidth: 720, maxHeight: '82vh',
        overflow: 'hidden', display: 'flex', flexDirection: 'column',
        boxShadow: `0 0 60px ${color}30`
      }} onClick={e => e.stopPropagation()}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid var(--glass-border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: `${color}10` }}>
          <h4 style={{ margin: 0, color, fontWeight: 800, fontSize: '1.1rem', display: 'flex', alignItems: 'center', gap: 8 }}>
            <FaChartBar /> {title}
          </h4>
          <button onClick={onClose} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: '1.2rem', cursor: 'pointer', padding: 4 }}>
            <FaTimes />
          </button>
        </div>
        <div style={{ overflowY: 'auto', padding: '16px 24px 24px' }}>
          {items.length === 0 ? (
            <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48, fontSize: '0.9rem' }}>No records for this period.</div>
          ) : (
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.875rem', minWidth: 500 }}>
                <thead>
                  <tr style={{ background: `${color}0D` }}>
                    {columns.map(col => (
                      <th key={col.key} style={{ padding: '10px 12px', textAlign: col.align || 'left', color, fontWeight: 700, borderBottom: `1px solid ${color}33`, whiteSpace: 'nowrap', fontSize: '0.78rem', textTransform: 'uppercase', letterSpacing: 0.5 }}>
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, i) => (
                    <tr key={i} style={{ borderBottom: '1px solid rgba(255,255,255,0.04)', transition: 'background 0.15s' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.03)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      {columns.map(col => (
                        <td key={col.key} style={{ padding: '10px 12px', textAlign: col.align || 'left', color: col.color ? col.color(item) : 'var(--text-primary)' }}>
                          {col.render ? col.render(item) : item[col.key] ?? '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Main Component ──────────────────────────────────────────── */
export default function FinancePnL() {
  const [summary, setSummary] = useState(() => getCached('finPnL') || {});
  const [loading, setLoading] = useState(!getCached('finPnL'));
  const [modal, setModal] = useState(null);

  const now = new Date();
  const fmt = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
  const [dateRange, setDateRange] = useState({
    from: fmt(new Date(now.getFullYear(), now.getMonth(), 1)),
    to:   fmt(new Date(now.getFullYear(), now.getMonth()+1, 0))
  });

  const fetchPnL = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (dateRange.from) params.from = dateRange.from;
      if (dateRange.to)   params.to   = dateRange.to;
      const res = await API.get('/reports/revenue/summary', { params, headers: { Authorization: `Bearer ${getToken()}` } });
      setSummary(res.data.data || {});
      setCached('finPnL', res.data.data || {});
    } catch {
      toast.error('Failed to load P&L data');
    } finally { setLoading(false); }
  }, [dateRange]);

  useEffect(() => { fetchPnL(); }, [fetchPnL]);

  const serviceRev   = summary.totalRevenue      || 0;
  const productRev   = summary.totalOrderRevenue || 0;
  const totalIncome  = serviceRev + productRev;
  const expenses     = summary.totalExpenses     || 0;
  const salaries     = summary.totalSalariesPaid || 0;
  const totalOutflow = expenses + salaries;
  const netProfit    = totalIncome - totalOutflow;
  const isProfit     = netProfit >= 0;
  const prevNetProfit   = summary.prevNetProfit    || 0;
  const prevTotalIncome  = summary.prevTotalIncome  || 0;
  const prevTotalOutflow = summary.prevTotalOutflow || 0;

  const bookingsList = summary.bookingsList || [];
  const ordersList   = summary.ordersList   || [];
  const expensesList = summary.expensesList || [];
  const salariesList = summary.salariesList || [];

  const openModal = (type) => {
    const defs = {
      bookings: {
        title: 'Service Bookings — Detail',
        color: '#66BB6A',
        items: bookingsList,
        columns: [
          { key: 'bookingId',    label: 'ID',     render: r => r.bookingId || '—' },
          { key: 'customerName', label: 'Customer' },
          { key: 'bookingDate',  label: 'Date',   render: r => r.bookingDate ? new Date(r.bookingDate).toLocaleDateString() : '—' },
          { key: 'paymentStatus',label: 'Status', render: r => <span style={{ color: r.paymentStatus === 'paid' ? '#66BB6A' : '#F0C875', fontWeight: 700, textTransform: 'capitalize' }}>{r.paymentStatus}</span> },
          { key: 'totalAmount',  label: 'Amount', align: 'right', render: r => `Rs. ${(r.totalAmount||0).toLocaleString()}` },
        ]
      },
      orders: {
        title: 'Product Orders — Detail',
        color: '#42A5F5',
        items: ordersList,
        columns: [
          { key: 'orderId',      label: 'Order ID', render: r => r.orderId || '—' },
          { key: 'customerName', label: 'Customer' },
          { key: 'createdAt',    label: 'Date',   render: r => new Date(r.createdAt).toLocaleDateString() },
          { key: 'status',       label: 'Status', render: r => <span style={{ textTransform: 'capitalize' }}>{r.status}</span> },
          { key: 'totalAmount',  label: 'Amount', align: 'right', render: r => `Rs. ${(r.totalAmount||0).toLocaleString()}` },
        ]
      },
      expenses: {
        title: 'Overhead Expenses — Detail',
        color: '#EF5350',
        items: expensesList,
        columns: [
          { key: 'title',    label: 'Title' },
          { key: 'category', label: 'Category' },
          { key: 'date',     label: 'Date',   render: r => r.date ? new Date(r.date).toLocaleDateString() : '—' },
          { key: 'amount',   label: 'Amount', align: 'right', render: r => `Rs. ${(r.amount||0).toLocaleString()}` },
        ]
      },
      salaries: {
        title: 'Staff Salaries — Detail',
        color: '#FFA726',
        items: salariesList,
        columns: [
          { key: 'staffName',   label: 'Staff Name' },
          { key: 'month',       label: 'Month', render: r => `${MONTHS[(r.month||1)-1]} ${r.year}` },
          { key: 'sentAt',      label: 'Paid On', render: r => r.sentAt ? new Date(r.sentAt).toLocaleDateString() : '—' },
          { key: 'status',      label: 'Status', render: r => <span style={{ textTransform: 'capitalize', color: r.status === 'claimed' ? '#66BB6A' : '#F0C875', fontWeight: 700 }}>{r.status}</span> },
          { key: 'finalAmount', label: 'Amount', align: 'right', render: r => `Rs. ${(r.finalAmount||0).toLocaleString()}` },
        ]
      }
    };
    setModal(defs[type]);
  };

  /* ── Percent bar for income vs outflow ── */
  const incPct  = totalIncome + totalOutflow === 0 ? 50 : Math.round((totalIncome / (totalIncome + totalOutflow)) * 100);
  const outPct  = 100 - incPct;

  /* ── Comparison calc ── */
  const pctChange = prevNetProfit === 0 ? null : (((netProfit - prevNetProfit) / Math.abs(prevNetProfit)) * 100).toFixed(1);

  return (
    <div>
      <style>{`
        @keyframes fadeUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
        @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }
        .drill-row:hover { background: rgba(255,255,255,0.04) !important; transform: translateX(3px); }
        .drill-row { transition: all 0.18s; border-radius: 10px !important; }
        @media print {
          body * { visibility: hidden; }
          .pnl-printable, .pnl-printable * { visibility: visible; }
          .pnl-printable { position: absolute; left: 0; top: 0; width: 100%; padding: 20px; color: #000 !important; background: #fff !important; }
          .no-print { display: none !important; }
        }
      `}</style>

      {modal && <DrillModal title={modal.title} color={modal.color} items={modal.items} columns={modal.columns} onClose={() => setModal(null)} />}

      {/* Top Bar */}
      <div className="topbar no-print">
        <h2 style={{ background: 'linear-gradient(135deg,#D4A853,#F0C875)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent', display: 'flex', alignItems: 'center', gap: 10, margin: 0 }}>
          <FaFileInvoiceDollar style={{ WebkitTextFillColor: '#D4A853' }} /> Profit &amp; Loss Statement
        </h2>
        <button onClick={() => window.print()} className="btn-gold d-flex align-items-center gap-2">
          <FaPrint /> Export PDF
        </button>
      </div>

      {/* Date Filter */}
      <div className="glass-card p-4 mb-4 no-print" data-aos="fade-up">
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
            <button onClick={() => { fetchPnL(); toast.success('Report Updated!', { autoClose: 1200 }); }} className="btn-gold w-100" style={{ padding: '10px' }}>Generate Report</button>
            <button onClick={() => { const y = now.getFullYear(), m = now.getMonth(); setDateRange({ from: fmt(new Date(y,m,1)), to: fmt(new Date(y,m+1,0)) }); }} className="btn-outline-gold" style={{ padding: '10px 14px', whiteSpace: 'nowrap', fontSize: '0.8rem' }}>This Month</button>
          </div>
        </div>
      </div>

      {loading && Object.keys(summary).length === 0 ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 60, animation: 'pulse 1.5s infinite' }}>
          <FaFileInvoiceDollar style={{ fontSize: '2.5rem', marginBottom: 12, opacity: 0.4 }} />
          <div>Generating Statement…</div>
        </div>
      ) : (
        <div className="pnl-printable" style={{ animation: 'fadeUp 0.5s ease' }}>

          {/* Document Header */}
          <div className="glass-card p-5 mb-4" style={{ textAlign: 'center', background: 'linear-gradient(135deg, rgba(212,168,83,0.06), rgba(232,160,180,0.04))' }}>
            <div style={{ fontSize: '2.2rem', fontWeight: 900, fontFamily: 'var(--font-heading)', color: '#D4A853', letterSpacing: 2 }}>✦ BEAUTIFY HUB</div>
            <div style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)', marginTop: 6 }}>Profit &amp; Loss Statement</div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 8 }}>
              Period: {dateRange.from ? new Date(dateRange.from+'T00:00:00').toLocaleDateString('en-PK', { year: 'numeric', month: 'long', day: 'numeric' }) : 'All Time'}
              {' — '}
              {dateRange.to ? new Date(dateRange.to+'T00:00:00').toLocaleDateString('en-PK', { year: 'numeric', month: 'long', day: 'numeric' }) : 'Present'}
            </div>
          </div>

          {/* Top KPI Cards */}
          <div className="row g-3 mb-4">
            {[
              { label: 'Gross Income',  value: totalIncome,  color: '#66BB6A', icon: '📈', sub: `${bookingsList.length + ordersList.length} transactions` },
              { label: 'Total Outflow', value: totalOutflow, color: '#EF5350', icon: '📉', sub: `${expensesList.length} expenses + ${salariesList.length} salaries` },
              { label: 'Net Profit',    value: netProfit,    color: isProfit ? '#66BB6A' : '#EF5350', icon: isProfit ? '🏆' : '⚠️', sub: isProfit ? 'Operating Profit' : 'Operating Loss' },
            ].map(kpi => (
              <div key={kpi.label} className="col-md-4">
                <div style={{
                  background: 'var(--glass-bg)', border: `1px solid ${kpi.color}33`,
                  borderRadius: 16, padding: '22px 24px',
                  boxShadow: `0 4px 20px ${kpi.color}15`
                }}>
                  <div style={{ fontSize: '1.5rem', marginBottom: 8 }}>{kpi.icon}</div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 1.5, fontWeight: 700, marginBottom: 6 }}>{kpi.label}</div>
                  <div style={{ fontSize: '1.9rem', fontWeight: 900, color: kpi.color, fontFamily: 'var(--font-heading)', lineHeight: 1 }}>
                    {kpi.value < 0 ? '−' : ''}Rs. {Math.abs(kpi.value).toLocaleString()}
                  </div>
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 6 }}>{kpi.sub}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Visual Balance Bar */}
          <div className="glass-card p-4 mb-4">
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>Income vs Expenses Ratio</div>
            <div style={{ height: 12, borderRadius: 12, overflow: 'hidden', background: 'rgba(255,255,255,0.05)', display: 'flex' }}>
              <div style={{ width: `${incPct}%`, background: 'linear-gradient(90deg,#2E7D32,#66BB6A)', transition: 'width 0.8s ease', borderRadius: '12px 0 0 12px' }} />
              <div style={{ width: `${outPct}%`, background: 'linear-gradient(90deg,#C62828,#EF5350)', borderRadius: '0 12px 12px 0' }} />
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              <span style={{ color: '#66BB6A', fontWeight: 700 }}>Income {incPct}%</span>
              <span style={{ color: '#EF5350', fontWeight: 700 }}>Expenses {outPct}%</span>
            </div>
          </div>

          {/* Income + Expenses Detail */}
          <div className="row g-4 mb-4">
            {/* Income */}
            <div className="col-md-6">
              <div className="glass-card p-4 h-100" style={{ borderColor: 'rgba(102,187,106,0.25)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, paddingBottom: 14, borderBottom: '2px solid rgba(102,187,106,0.3)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(102,187,106,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#66BB6A' }}><FaArrowUp /></div>
                  <span style={{ fontWeight: 800, color: '#66BB6A', fontSize: '1rem' }}>Income / Revenue</span>
                </div>

                <div className="drill-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 10px', cursor: 'pointer', marginBottom: 6 }} onClick={() => openModal('bookings')}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    💆 Service Bookings <FaChevronRight style={{ fontSize: '0.65rem', color: '#66BB6A' }} />
                  </span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Rs. {serviceRev.toLocaleString()}</span>
                </div>

                <div className="drill-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 10px', cursor: 'pointer', marginBottom: 16 }} onClick={() => openModal('orders')}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    🛍️ Product Sales <FaChevronRight style={{ fontSize: '0.65rem', color: '#66BB6A' }} />
                  </span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Rs. {productRev.toLocaleString()}</span>
                </div>

                <div style={{ background: 'rgba(102,187,106,0.12)', borderRadius: 10, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', border: '1px solid rgba(102,187,106,0.25)' }}>
                  <span style={{ fontWeight: 700, color: '#66BB6A' }}>Total Gross Income</span>
                  <span style={{ fontWeight: 900, color: '#66BB6A', fontSize: '1.15rem' }}>Rs. {totalIncome.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {/* Expenses */}
            <div className="col-md-6">
              <div className="glass-card p-4 h-100" style={{ borderColor: 'rgba(239,83,80,0.25)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 20, paddingBottom: 14, borderBottom: '2px solid rgba(239,83,80,0.3)' }}>
                  <div style={{ width: 36, height: 36, borderRadius: 10, background: 'rgba(239,83,80,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#EF5350' }}><FaArrowDown /></div>
                  <span style={{ fontWeight: 800, color: '#EF5350', fontSize: '1rem' }}>Expenses / Outflow</span>
                </div>

                <div className="drill-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 10px', cursor: 'pointer', marginBottom: 6 }} onClick={() => openModal('expenses')}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    🏢 Overhead Expenses <FaChevronRight style={{ fontSize: '0.65rem', color: '#EF5350' }} />
                  </span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Rs. {expenses.toLocaleString()}</span>
                </div>

                <div className="drill-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px 10px', cursor: 'pointer', marginBottom: 16 }} onClick={() => openModal('salaries')}>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    💼 Staff Salaries <FaChevronRight style={{ fontSize: '0.65rem', color: '#EF5350' }} />
                  </span>
                  <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>Rs. {salaries.toLocaleString()}</span>
                </div>

                <div style={{ background: 'rgba(239,83,80,0.12)', borderRadius: 10, padding: '14px 16px', display: 'flex', justifyContent: 'space-between', border: '1px solid rgba(239,83,80,0.25)' }}>
                  <span style={{ fontWeight: 700, color: '#EF5350' }}>Total Outflow</span>
                  <span style={{ fontWeight: 900, color: '#EF5350', fontSize: '1.15rem' }}>Rs. {totalOutflow.toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Net Profit Hero */}
          <div style={{
            borderRadius: 24,
            background: isProfit
              ? 'linear-gradient(135deg, #1B5E20, #2E7D32, #388E3C)'
              : 'linear-gradient(135deg, #7F0000, #B71C1C, #C62828)',
            boxShadow: isProfit
              ? '0 12px 48px rgba(76,175,80,0.4), inset 0 1px 0 rgba(255,255,255,0.1)'
              : '0 12px 48px rgba(244,67,54,0.4), inset 0 1px 0 rgba(255,255,255,0.1)',
            padding: '44px 40px',
            textAlign: 'center',
            color: '#fff',
            marginBottom: 24,
            position: 'relative',
            overflow: 'hidden'
          }}>
            {/* Background decorative circle */}
            <div style={{ position: 'absolute', top: -40, right: -40, width: 200, height: 200, borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
            <div style={{ position: 'absolute', bottom: -60, left: -60, width: 250, height: 250, borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />

            <div style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>{isProfit ? '🏆' : '📊'}</div>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, marginBottom: 10 }}>
                <FaBalanceScale style={{ opacity: 0.7 }} />
                <span style={{ fontSize: '0.82rem', textTransform: 'uppercase', letterSpacing: 3, fontWeight: 700, opacity: 0.85 }}>Net Profit / (Loss)</span>
              </div>
              <div style={{ fontSize: '4rem', fontWeight: 900, fontFamily: 'var(--font-heading)', letterSpacing: '-2px', lineHeight: 1, textShadow: '0 2px 20px rgba(0,0,0,0.3)' }}>
                {netProfit < 0 ? '−' : '+'} Rs. {Math.abs(netProfit).toLocaleString()}
              </div>
              <div style={{ marginTop: 12, fontSize: '1rem', fontWeight: 600, opacity: 0.9 }}>
                {isProfit ? '✅ Business is operating at a profit.' : '⚠️ Business is operating at a loss.'}
              </div>

              {pctChange !== null && (
                <div style={{ marginTop: 16, display: 'inline-flex', background: 'rgba(255,255,255,0.15)', borderRadius: 24, padding: '6px 18px', alignItems: 'center', gap: 6, fontSize: '0.85rem', fontWeight: 700 }}>
                  {parseFloat(pctChange) >= 0 ? '▲' : '▼'} {Math.abs(pctChange)}% vs last period
                </div>
              )}

              <div style={{ marginTop: 20, display: 'flex', justifyContent: 'center', gap: 32, flexWrap: 'wrap', fontSize: '0.8rem', opacity: 0.75 }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.65rem', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>Prev Income</div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>Rs. {prevTotalIncome.toLocaleString()}</div>
                </div>
                <div style={{ width: 1, background: 'rgba(255,255,255,0.2)', alignSelf: 'stretch' }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.65rem', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>Prev Expenses</div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>Rs. {prevTotalOutflow.toLocaleString()}</div>
                </div>
                <div style={{ width: 1, background: 'rgba(255,255,255,0.2)', alignSelf: 'stretch' }} />
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '0.65rem', letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: 4 }}>Prev Net</div>
                  <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>{prevNetProfit >= 0 ? '+' : '−'}Rs. {Math.abs(prevNetProfit).toLocaleString()}</div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.75rem', paddingBottom: 10 }}>
            <p>Generated by Beautify Hub Finance System — {new Date().toLocaleString('en-PK')}</p>
            <p style={{ marginTop: 4, opacity: 0.6 }}>💡 Click on any row to see the full transaction breakdown.</p>
          </div>
        </div>
      )}
    </div>
  );
}

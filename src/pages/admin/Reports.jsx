import { useState, useEffect } from 'react';
import { FaFileCsv, FaFilePdf, FaPlus, FaTrash } from 'react-icons/fa';
import { Bar, Line, Pie, Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Filler, Tooltip, Legend } from 'chart.js';
import { toast } from 'react-toastify';
import API from '../../utils/api';

ChartJS.register(CategoryScale, LinearScale, BarElement, PointElement, LineElement, ArcElement, Filler, Tooltip, Legend);

const rosePalette = ['#E8A0B4', '#9B4F9E', '#D4A853', '#66BB6A', '#42A5F5', '#FFB74D'];

const chartOptions = {
  responsive: true,
  plugins: { legend: { labels: { color: '#D4A8B8', font: { family: 'DM Sans' } } }, tooltip: { backgroundColor: '#1C0A1A', titleColor: '#E8A0B4', bodyColor: '#FAF0F5', borderColor: 'rgba(232,160,180,0.2)', borderWidth: 1 } },
  scales: { x: { grid: { color: 'rgba(232,160,180,0.05)' }, ticks: { color: '#8B6070' } }, y: { grid: { color: 'rgba(232,160,180,0.05)' }, ticks: { color: '#8B6070' } } }
};

const pieOptions = {
  responsive: true,
  plugins: { legend: { position: 'bottom', labels: { color: '#D4A8B8', font: { family: 'DM Sans' }, padding: 16 } }, tooltip: { backgroundColor: '#1C0A1A', titleColor: '#E8A0B4', bodyColor: '#FAF0F5' } }
};

export default function Reports() {
  const [revenue, setRevenue] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [feedback, setFeedback] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState({ from: '', to: '' });
  const [expenseForm, setExpenseForm] = useState({ title: '', amount: 0, category: '', date: '', notes: '' });
  const [showExpenseForm, setShowExpenseForm] = useState(false);

  useEffect(() => { fetchRevenue(); fetchExpenses(); fetchFeedback(); }, []);

  const fetchRevenue = async () => {
    try {
      const res = await API.get('/reports/revenue');
      setRevenue(res.data.data || res.data);
    } catch (err) { console.error(err); }
  };

  const fetchExpenses = async () => {
    try {
      const res = await API.get('/reports/expenses');
      setExpenses(res.data.data || res.data);
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const fetchFeedback = async () => {
    try {
      const res = await API.get('/reports/feedback');
      setFeedback(res.data.data || res.data);
    } catch (err) { console.error(err); }
  };

  const handleAddExpense = async () => {
    if (!expenseForm.title || !expenseForm.amount) return toast.warn('Title and amount required');
    try {
      await API.post('/reports/expenses', expenseForm);
      toast.success('Expense added!');
      fetchExpenses();
      setExpenseForm({ title: '', amount: 0, category: '', date: '', notes: '' });
      setShowExpenseForm(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add expense');
    }
  };

  const handleDeleteExpense = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try {
      await API.delete(`/reports/expenses/${id}`);
      toast.success('Expense deleted!');
      fetchExpenses();
    } catch (err) {
      toast.error('Failed to delete expense');
    }
  };

  const handleDownloadPDF = async () => {
    try {
      const res = await API.get('/reports/revenue/download', { responseType: 'blob' });
      const url = URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'revenue-report.pdf';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error('Failed to download PDF');
    }
  };

  const exportCSV = () => {
    if (revenue.length === 0) return toast.warn('No revenue data to export');
    const headers = ['Date', 'Total Revenue (Rs.)', 'Total Bookings', 'Completed', 'Cancelled'];
    const rows = revenue.map(d => [
      d.date || d._id, d.totalRevenue || d.revenue || 0,
      d.totalBookings || d.bookings || 0,
      d.completed || 0, d.cancelled || 0
    ]);
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `revenue-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Build chart data from API or fallback to empty
  const revenueLabels = revenue.map(r => r.date || r._id || '');
  const revenueData = revenue.map(r => r.totalRevenue || r.revenue || 0);

  const dailyRevenue = {
    labels: revenueLabels.length ? revenueLabels : ['No Data'],
    datasets: [{ label: 'Revenue (Rs.)', data: revenueData.length ? revenueData : [0], backgroundColor: '#E8A0B4', borderRadius: 8, barThickness: 32 }]
  };

  const totalExpense = expenses.reduce((sum, e) => sum + (e.amount || 0), 0);
  const totalRev = revenueData.reduce((a, b) => a + b, 0);

  const paymentBreakdown = { labels: ['JazzCash', 'EasyPaisa', 'Cash'], datasets: [{ data: [45, 30, 25], backgroundColor: ['#E8A0B4', '#9B4F9E', '#D4A853'], borderWidth: 0 }] };

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
      <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
    </div>
  );

  return (
    <div>
      <style>{`
        @media print {
          body * { visibility: hidden; }
          .printable-report, .printable-report * { visibility: visible; }
          .printable-report { position: absolute; left: 0; top: 0; width: 100%; }
          .sidebar, .topbar { display: none !important; }
        }
      `}</style>
      <div className="topbar"><h2 className="gradient-heading-sm">Reports & Analytics</h2></div>

      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <div className="row g-3 align-items-end">
          <div className="col-md-4"><label className="form-label-gold">From Date</label><input type="date" className="form-control form-control-dark" value={dateRange.from} onChange={e => setDateRange({ ...dateRange, from: e.target.value })} /></div>
          <div className="col-md-4"><label className="form-label-gold">To Date</label><input type="date" className="form-control form-control-dark" value={dateRange.to} onChange={e => setDateRange({ ...dateRange, to: e.target.value })} /></div>
          <div className="col-md-4 d-flex gap-2 align-items-end">
            <div style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
              Total Revenue: <span style={{ color: 'var(--accent-gold)', fontWeight: 700 }}>Rs. {totalRev.toLocaleString()}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4 printable-report">
        <div className="col-lg-8" data-aos="fade-up">
          <div className="chart-card">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 style={{ margin: 0 }}>Daily Revenue</h3>
              <div className="d-flex gap-2">
                <button onClick={exportCSV} className="btn-outline-gold" style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}><FaFileCsv /> Export CSV</button>
                <button onClick={handleDownloadPDF} className="btn-outline-gold" style={{ padding: '6px 14px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '6px' }}><FaFilePdf /> Export PDF</button>
              </div>
            </div>
            <Bar data={dailyRevenue} options={chartOptions} />
          </div>
        </div>
        <div className="col-lg-4" data-aos="fade-up" data-aos-delay="100"><div className="chart-card h-100"><div className="d-flex justify-content-between align-items-center mb-3"><h3 style={{ margin: 0 }}>Payment Split</h3></div><Doughnut data={paymentBreakdown} options={pieOptions} /></div></div>

        {/* Expenses Section */}
        <div className="col-12" data-aos="fade-up">
          <div className="glass-card p-4">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0 }}>Expenses</h3>
              <button className="btn-gold d-flex align-items-center gap-2" style={{ padding: '8px 16px', fontSize: '0.85rem' }} onClick={() => setShowExpenseForm(!showExpenseForm)}>
                <FaPlus /> Add Expense
              </button>
            </div>
            {showExpenseForm && (
              <div className="row g-3 mb-4 p-3" style={{ background: 'rgba(232,160,180,0.04)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
                <div className="col-md-4"><label className="form-label-gold">Title</label><input className="form-control form-control-dark" value={expenseForm.title} onChange={e => setExpenseForm({ ...expenseForm, title: e.target.value })} /></div>
                <div className="col-md-3"><label className="form-label-gold">Amount (Rs.)</label><input type="number" className="form-control form-control-dark" value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: e.target.value })} /></div>
                <div className="col-md-3"><label className="form-label-gold">Category</label><input className="form-control form-control-dark" value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })} /></div>
                <div className="col-md-2"><label className="form-label-gold">Date</label><input type="date" className="form-control form-control-dark" value={expenseForm.date} onChange={e => setExpenseForm({ ...expenseForm, date: e.target.value })} /></div>
                <div className="col-12"><label className="form-label-gold">Notes</label><input className="form-control form-control-dark" value={expenseForm.notes} onChange={e => setExpenseForm({ ...expenseForm, notes: e.target.value })} /></div>
                <div className="col-12 d-flex gap-2">
                  <button className="btn-gold" onClick={handleAddExpense}>Save Expense</button>
                  <button className="btn-outline-gold" onClick={() => setShowExpenseForm(false)}>Cancel</button>
                </div>
              </div>
            )}
            <div className="table-responsive">
              <table className="table-dark-custom">
                <thead><tr><th>Title</th><th>Category</th><th>Amount</th><th>Date</th><th>Notes</th><th>Actions</th></tr></thead>
                <tbody>
                  {expenses.map(e => (
                    <tr key={e._id}>
                      <td style={{ fontWeight: 600 }}>{e.title}</td>
                      <td><span className="badge-gold">{e.category}</span></td>
                      <td style={{ color: '#EF5350', fontWeight: 600 }}>Rs. {(e.amount || 0).toLocaleString()}</td>
                      <td>{e.date ? new Date(e.date).toLocaleDateString() : '—'}</td>
                      <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{e.notes || '—'}</td>
                      <td><button onClick={() => handleDeleteExpense(e._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaTrash /></button></td>
                    </tr>
                  ))}
                  {expenses.length === 0 && (
                    <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No expenses recorded</td></tr>
                  )}
                </tbody>
              </table>
            </div>
            {expenses.length > 0 && (
              <div style={{ marginTop: 16, textAlign: 'right', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                Total Expenses: <span style={{ color: '#EF5350', fontWeight: 700 }}>Rs. {totalExpense.toLocaleString()}</span>
              </div>
            )}
          </div>
        </div>

        {/* Feedback Section */}
        {feedback.length > 0 && (
          <div className="col-12" data-aos="fade-up">
            <div className="glass-card p-4">
              <h3 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>Customer Feedback</h3>
              <div className="table-responsive">
                <table className="table-dark-custom">
                  <thead><tr><th>Customer</th><th>Rating</th><th>Comment</th><th>Date</th></tr></thead>
                  <tbody>
                    {feedback.map(f => (
                      <tr key={f._id}>
                        <td style={{ fontWeight: 600 }}>{f.customerName}</td>
                        <td><span className="badge-gold">{'⭐'.repeat(f.rating || 5)}</span></td>
                        <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>{f.comment}</td>
                        <td>{f.createdAt ? new Date(f.createdAt).toLocaleDateString() : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

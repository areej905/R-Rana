import { useState, useEffect } from 'react';
import { FaPlus, FaTrash } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const getToken = () => localStorage.getItem('financeToken') || localStorage.getItem('adminToken');
const authH = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

export default function FinanceExpenses() {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading]   = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ title: '', amount: '', category: '', date: '', notes: '' });

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const res = await API.get('/reports/expenses', authH());
      setExpenses(res.data || []);
    } catch { toast.error('Failed to load expenses'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchExpenses(); }, []);

  const handleAdd = async () => {
    if (!form.title || !form.amount) return toast.warn('Title and amount required');
    try {
      await API.post('/reports/expenses', form, authH());
      toast.success('Expense added!');
      setForm({ title: '', amount: '', category: '', date: '', notes: '' });
      setShowForm(false);
      fetchExpenses();
    } catch { toast.error('Failed to add expense'); }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this expense?')) return;
    try { await API.delete(`/reports/expenses/${id}`, authH()); toast.success('Deleted!'); fetchExpenses(); }
    catch { toast.error('Failed to delete'); }
  };

  const total = expenses.reduce((s, e) => s + (e.amount || 0), 0);

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm" style={{ background: 'linear-gradient(135deg,#D4A853,#F0C875)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
          Expense Manager
        </h2>
        <button className="btn-gold d-flex align-items-center gap-2" onClick={() => setShowForm(!showForm)}>
          <FaPlus /> Add Expense
        </button>
      </div>

      {/* Add Expense Form */}
      {showForm && (
        <div className="glass-card p-4 mb-4" data-aos="fade-up">
          <div className="row g-3">
            <div className="col-md-4">
              <label className="form-label-gold">Title *</label>
              <input className="form-control form-control-dark" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} placeholder="e.g. Rent" />
            </div>
            <div className="col-md-3">
              <label className="form-label-gold">Amount (Rs.) *</label>
              <input type="number" className="form-control form-control-dark" value={form.amount} onChange={e => setForm(p => ({ ...p, amount: e.target.value }))} />
            </div>
            <div className="col-md-3">
              <label className="form-label-gold">Category</label>
              <input className="form-control form-control-dark" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))} placeholder="e.g. Utilities" />
            </div>
            <div className="col-md-2">
              <label className="form-label-gold">Date</label>
              <input type="date" className="form-control form-control-dark" value={form.date} onChange={e => setForm(p => ({ ...p, date: e.target.value }))} />
            </div>
            <div className="col-12">
              <label className="form-label-gold">Notes</label>
              <input className="form-control form-control-dark" value={form.notes} onChange={e => setForm(p => ({ ...p, notes: e.target.value }))} />
            </div>
            <div className="col-12 d-flex gap-2">
              <button className="btn-gold" onClick={handleAdd}>Save Expense</button>
              <button className="btn-outline-gold" onClick={() => setShowForm(false)}>Cancel</button>
            </div>
          </div>
        </div>
      )}

      {/* Expenses Table */}
      <div className="glass-card p-4" data-aos="fade-up">
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h3 style={{ fontFamily: 'var(--font-heading)', color: '#D4A853', margin: 0 }}>All Expenses</h3>
          <span style={{ fontWeight: 700, color: '#EF5350' }}>Total: Rs. {total.toLocaleString()}</span>
        </div>
        {loading ? <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48 }}>Loading…</div> : (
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
                    <td><button onClick={() => handleDelete(e._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaTrash /></button></td>
                  </tr>
                ))}
                {expenses.length === 0 && <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No expenses recorded</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

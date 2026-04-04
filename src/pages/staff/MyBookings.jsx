import { useState, useEffect } from 'react';
import { toast } from 'react-toastify';
import API from '../../utils/api';

export default function MyBookings() {
  const staffName = localStorage.getItem('staffName') || 'Staff';
  const staffId = localStorage.getItem('staffId');
  const [bookings, setBookings] = useState([]);
  const [dateFilter, setDateFilter] = useState('');

  useEffect(() => {
    API.get('/bookings').then(res => {
      const allBooks = res.data.data || res.data;
      setBookings(allBooks.filter(b => b.staffAssigned?.name === staffName || b.staffAssigned === staffId || b.staffAssigned?._id === staffId));
    }).catch(console.error);
  }, [staffName, staffId]);

  const filtered = dateFilter ? bookings.filter(b => (b.bookingDate || b.date)?.startsWith(dateFilter)) : bookings;

  const markComplete = async (id) => { 
    try {
      await API.put(`/bookings/${id}`, { status: 'completed' });
      setBookings(prev => prev.map(b => (b._id || b.id) === id ? { ...b, status: 'completed' } : b)); 
      toast.success('Booking completed!'); 
    } catch(err) {
      toast.error('Failed to update booking status');
    }
  };

  return (
    <div style={{ width: '100%' }}>
      <div className="topbar"><h2 className="gradient-heading-sm">My Bookings</h2></div>
      <div className="glass-card p-4 mb-4" data-aos="fade-up"><div className="row g-3"><div className="col-md-4"><label className="form-label-gold">Filter by Date</label><input type="date" className="form-control form-control-dark" value={dateFilter} onChange={e => setDateFilter(e.target.value)} /></div><div className="col-md-4 d-flex align-items-end">{dateFilter && <button className="btn-outline-gold" onClick={() => setDateFilter('')}>Clear</button>}</div></div></div>
      <div className="glass-card p-4" data-aos="fade-up"><div className="table-responsive">
        <table className="table-dark-custom" style={{ width: '100%', minWidth: '700px', tableLayout: 'fixed' }}><thead><tr><th>ID</th><th>Customer</th><th>Services</th><th>Date</th><th>Time</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{filtered.map(b => (<tr key={b._id || b.id}><td style={{ color: 'var(--accent-rose)', fontWeight: 600, fontSize: '0.8rem' }}>{(b.bookingId || b._id || '').slice(-6).toUpperCase()}</td><td>{b.customerName}</td><td>{(b.services || b.selectedServices || []).map(s => s.name || s).join(', ')}</td><td>{(b.bookingDate || b.date)?.split('T')[0]}</td><td>{b.timeSlot || b.time}</td><td><span className={`status-badge status-${b.status}`}>{b.status}</span></td><td>{b.status !== 'completed' && b.status !== 'cancelled' ? <button onClick={() => markComplete(b._id || b.id)} style={{ background: 'rgba(76,175,80,0.08)', border: 'none', color: '#66BB6A', borderRadius: 8, padding: '6px 14px', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem', width: '100%' }}>✓ Complete</button> : <span style={{ color: 'var(--text-muted)' }}>—</span>}</td></tr>))}
          {filtered.length === 0 && <tr><td colSpan={7} className="text-center py-4" style={{ color: 'var(--text-muted)' }}>No bookings found</td></tr>}
          </tbody>
        </table></div></div>
    </div>
  );
}

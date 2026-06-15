import { useState, useEffect, useCallback, useRef } from 'react';
import { FaCalendarCheck, FaClock, FaCheckCircle, FaMoneyBillWave, FaSync } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

const now = () => new Date();

// Parse timeSlot like "3:00 PM", "09:30 AM", "14:00" into hours & minutes
const parseTimeSlot = (slot) => {
  if (!slot) return null;
  const clean = slot.trim();
  // 12-hour format: "3:00 PM" or "03:30 AM"
  const match12 = clean.match(/(\d{1,2}):(\d{2})\s*(AM|PM)/i);
  if (match12) {
    let h = parseInt(match12[1]);
    const m = parseInt(match12[2]);
    const period = match12[3].toUpperCase();
    if (period === 'AM' && h === 12) h = 0;
    if (period === 'PM' && h !== 12) h += 12;
    return { h, m };
  }
  // 24-hour format: "14:30"
  const match24 = clean.match(/(\d{1,2}):(\d{2})/);
  if (match24) return { h: parseInt(match24[1]), m: parseInt(match24[2]) };
  return null;
};

// Returns true if the booking's scheduled date+time has already arrived
const bookingTimeArrived = (b) => {
  const bookingDate = new Date(b.bookingDate);
  const parsed = parseTimeSlot(b.timeSlot);
  if (parsed) {
    bookingDate.setHours(parsed.h, parsed.m, 0, 0);
  } else {
    // No time slot → allow on the day itself (fallback)
    bookingDate.setHours(0, 0, 0, 0);
  }
  return now() >= bookingDate;
};

export default function MyBookings() {
  const staffName = localStorage.getItem('staffName') || '';
  const staffId   = localStorage.getItem('staffId')   || '';

  const [bookings, setBookings]         = useState(() => getCached('staffBookings') || []);
  const [loading, setLoading]           = useState(false);
  const [dateFilter, setDateFilter]     = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [completing, setCompleting]     = useState(null);
  const [payingId, setPayingId]         = useState(null);
  const [lastUpdated, setLastUpdated]   = useState(null);
  const pollRef = useRef(null);

  // ── Fetch my bookings ──────────────────────────────────────────────────────
  const fetchBookings = useCallback(async (silent = false) => {
    try {
      const res = await API.get('/bookings');
      const all = res.data.data || res.data;
      const mine = all.filter(b => {
        const byName = b.preferredStaffName?.trim().toLowerCase() === staffName.trim().toLowerCase();
        const byId   = b.staffAssigned && (b.staffAssigned === staffId || b.staffAssigned?._id?.toString() === staffId);
        return byName || byId;
      });
      mine.sort((a, b) => {
        const da = new Date(a.bookingDate), db = new Date(b.bookingDate);
        const cancelled = s => s === 'cancelled' || s === 'no-show' || s === 'completed';
        if (cancelled(a.status) !== cancelled(b.status)) return cancelled(a.status) ? 1 : -1;
        return da - db;
      });
      setBookings(mine);
      setCached('staffBookings', mine);
      setLastUpdated(new Date());
    } catch (err) {
      if (!silent) toast.error('Failed to load bookings');
    }
  }, [staffName, staffId]);

  // Initial load + real-time polling every 30 seconds
  useEffect(() => {
    fetchBookings();
    pollRef.current = setInterval(() => fetchBookings(true), 30000);
    return () => clearInterval(pollRef.current);
  }, [fetchBookings]);

  // ── Mark Complete ──────────────────────────────────────────────────────────
  const markComplete = async (b) => {
    // Guard: booking date+time must have arrived
    if (!bookingTimeArrived(b)) {
      const timeLabel = b.timeSlot ? `at ${b.timeSlot}` : '';
      const dateLabel = new Date(b.bookingDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' });
      toast.warn(`⏳ This booking is scheduled for ${dateLabel} ${timeLabel} — you can only mark it done after the appointment time.`);
      return;
    }
    if (!window.confirm(`Mark booking for ${b.customerName} as COMPLETED?`)) return;
    setCompleting(b._id);
    try {
      await API.put(`/bookings/${b._id}`, { status: 'completed' });
      setBookings(prev => prev.map(x => x._id === b._id ? { ...x, status: 'completed' } : x));
      toast.success(`✅ Booking #${b.bookingId?.slice(-6)} marked as completed!`);
    } catch {
      toast.error('Failed to update booking');
    } finally {
      setCompleting(null);
    }
  };

  // ── Mark Payment Received ──────────────────────────────────────────────────
  const markPaymentReceived = async (b) => {
    if (!window.confirm(`Confirm you received Rs.${b.totalAmount?.toLocaleString()} from ${b.customerName}?`)) return;
    setPayingId(b._id);
    try {
      await API.put(`/bookings/${b._id}/payment-received`);
      setBookings(prev => prev.map(x => x._id === b._id ? { ...x, paymentStatus: 'paid' } : x));
      toast.success('💳 Payment confirmed! Admin has been notified.');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm payment');
    } finally {
      setPayingId(null);
    }
  };

  // ── Helpers ────────────────────────────────────────────────────────────────
  const isUpcoming = (b) => {
    const d = new Date(b.bookingDate);
    d.setHours(23, 59, 59, 999);
    return d >= now() && b.status !== 'cancelled' && b.status !== 'no-show' && b.status !== 'completed';
  };
  const isToday = (b) => {
    const d = new Date(b.bookingDate);
    const t = now();
    return d.getDate() === t.getDate() && d.getMonth() === t.getMonth() && d.getFullYear() === t.getFullYear();
  };

  const upcoming  = bookings.filter(isUpcoming);
  const today     = bookings.filter(b => isToday(b) && b.status !== 'cancelled' && b.status !== 'no-show');
  const past      = bookings.filter(b => !isUpcoming(b) || b.status === 'completed');

  const statusColor = s =>
    s === 'completed' ? '#66BB6A' : s === 'cancelled' ? '#EF5350' :
    s === 'confirmed' ? '#64B5F6' : s === 'in-progress' ? '#FFB74D' : 'var(--text-muted)';

  const payColor = s =>
    s === 'paid' ? '#66BB6A' : s === 'partial' ? '#FFB74D' : '#EF5350';

  // Apply filters only to the main list
  let filtered = [...bookings];
  if (dateFilter)   filtered = filtered.filter(b => (b.bookingDate || '')?.startsWith(dateFilter));
  if (statusFilter) filtered = filtered.filter(b => b.status === statusFilter);



  return (
    <div style={{ width: '100%' }}>
      {/* ── Topbar ── */}
      <div className="topbar">
        <div>
          <h2 className="gradient-heading-sm" style={{ marginBottom: 4 }}>📅 My Bookings</h2>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
            Assigned to <strong style={{ color: 'var(--accent-rose)' }}>{staffName}</strong>
            {lastUpdated && <span style={{ marginLeft: 8 }}>· Updated {lastUpdated.toLocaleTimeString()}</span>}
          </div>
        </div>
        <button onClick={() => fetchBookings()}
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)', color: 'var(--text-muted)',
            borderRadius: 10, padding: '8px 16px', cursor: 'pointer', fontSize: '0.82rem', display: 'flex', alignItems: 'center', gap: 6 }}>
          <FaSync size={12} /> Refresh
        </button>
      </div>

      {/* ── Stats ── */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Total',      val: bookings.length,                                          color: 'var(--text-primary)', icon: '📋' },
          { label: "Today's",    val: today.length,                                             color: '#FFB74D',             icon: '☀️' },
          { label: 'Upcoming',   val: upcoming.length,                                          color: '#64B5F6',             icon: '📆' },
          { label: 'Completed',  val: bookings.filter(b => b.status === 'completed').length,    color: '#66BB6A',             icon: '✅' },
        ].map((st, i) => (
          <div key={i} className="col-6 col-md-3">
            <div className="glass-card p-3 text-center">
              <div style={{ fontSize: '1.4rem' }}>{st.icon}</div>
              <div style={{ color: st.color, fontWeight: 800, fontSize: '1.3rem', fontFamily: 'var(--font-heading)' }}>{st.val}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{st.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Today's Bookings ── */}
      {today.length > 0 && (
        <div className="glass-card p-4 mb-4" data-aos="fade-up"
          style={{ border: '1px solid rgba(255,183,77,0.25)', background: 'rgba(255,183,77,0.03)' }}>
          <h4 style={{ fontFamily: 'var(--font-heading)', color: '#FFB74D', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaClock /> Today's Schedule
            <span style={{ background: '#FFB74D', color: '#000', fontSize: 11, fontWeight: 800,
              borderRadius: 10, padding: '2px 10px', animation: 'pulse 2s infinite' }}>
              {today.length} booking{today.length > 1 ? 's' : ''}
            </span>
          </h4>
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }`}</style>
          <div className="row g-3">
            {today.map(b => (
              <div key={b._id} className="col-md-6">
                <BookingCard b={b} completing={completing} payingId={payingId}
                  onComplete={markComplete} onPayment={markPaymentReceived}
                  statusColor={statusColor} payColor={payColor} highlight />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Upcoming Bookings ── */}
      {upcoming.filter(b => !isToday(b)).length > 0 && (
        <div className="glass-card p-4 mb-4" data-aos="fade-up">
          <h4 style={{ fontFamily: 'var(--font-heading)', color: '#64B5F6', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaCalendarCheck /> Upcoming Bookings
          </h4>
          <div className="row g-3">
            {upcoming.filter(b => !isToday(b)).map(b => (
              <div key={b._id} className="col-md-6 col-lg-4">
                <BookingCard b={b} completing={completing} payingId={payingId}
                  onComplete={markComplete} onPayment={markPaymentReceived}
                  statusColor={statusColor} payColor={payColor} />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── No upcoming ── */}
      {upcoming.length === 0 && bookings.length > 0 && (
        <div className="glass-card p-4 mb-4 text-center" data-aos="fade-up">
          <div style={{ fontSize: '2rem', marginBottom: 6 }}>📭</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No upcoming bookings. Enjoy your free time! 🎉</div>
        </div>
      )}

      {/* ── All Bookings Table (filterable) ── */}
      <div className="glass-card p-4" data-aos="fade-up">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
          <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0 }}>
            All Bookings History
          </h4>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <input type="date" className="form-control form-control-dark" style={{ width: 170, fontSize: '0.82rem' }}
              value={dateFilter} onChange={e => setDateFilter(e.target.value)} placeholder="Filter by date" />
            <select className="form-select form-select-dark" style={{ width: 150, fontSize: '0.82rem' }}
              value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
              <option value="">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="in-progress">In Progress</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
            {(dateFilter || statusFilter) && (
              <button style={{ padding: '6px 14px', background: 'rgba(255,255,255,0.04)', border: '1px solid var(--glass-border)',
                color: 'var(--text-muted)', borderRadius: 8, cursor: 'pointer', fontSize: '0.82rem' }}
                onClick={() => { setDateFilter(''); setStatusFilter(''); }}>
                ✕ Clear
              </button>
            )}
          </div>
        </div>

        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: 750 }}>
            <thead>
              <tr>
                <th>ID</th><th>Customer</th><th>Phone</th>
                <th>Services</th><th>Date</th><th>Time</th>
                <th>Amount</th><th>Payment</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map(b => {
                const isBusy = completing === b._id || payingId === b._id;
                return (
                  <tr key={b._id} style={{ opacity: b.status === 'cancelled' ? 0.6 : 1 }}>
                    <td style={{ color: 'var(--accent-rose)', fontWeight: 700, fontSize: '0.8rem' }}>
                      #{(b.bookingId || b._id || '').slice(-6).toUpperCase()}
                    </td>
                    <td style={{ fontWeight: 600 }}>{b.customerName}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{b.phone || '—'}</td>
                    <td style={{ fontSize: '0.8rem' }}>{(b.selectedServices || []).map(s => s.name || s).join(', ') || '—'}</td>
                    <td style={{ fontSize: '0.8rem' }}>
                      {b.bookingDate ? new Date(b.bookingDate).toLocaleDateString('en-PK') : '—'}
                      {isToday(b) && <span style={{ display: 'block', fontSize: '0.68rem', color: '#FFB74D', fontWeight: 700 }}>TODAY</span>}
                    </td>
                    <td style={{ fontSize: '0.82rem' }}>{b.timeSlot || '—'}</td>
                    <td style={{ color: '#66BB6A', fontWeight: 600 }}>Rs.{b.totalAmount?.toLocaleString()}</td>
                    <td>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: payColor(b.paymentStatus),
                        background: payColor(b.paymentStatus) + '18', padding: '2px 8px', borderRadius: 8 }}>
                        {b.paymentStatus || 'pending'}
                      </span>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.75rem', fontWeight: 700, color: statusColor(b.status),
                        background: statusColor(b.status) + '18', padding: '3px 10px', borderRadius: 8 }}>
                        {b.status}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                        {/* Complete button */}
                        {b.status !== 'completed' && b.status !== 'cancelled' && (() => {
                          const canComplete = bookingTimeArrived(b);
                          const dateLabel = new Date(b.bookingDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
                          const timeLabel = b.timeSlot || '';
                          return (
                            <button disabled={isBusy || !canComplete} onClick={() => markComplete(b)}
                              title={!canComplete ? `Appointment: ${dateLabel} ${timeLabel} — not arrived yet` : 'Mark as completed'}
                              style={{ padding: '5px 10px', background: canComplete ? 'rgba(102,187,106,0.08)' : 'rgba(255,255,255,0.03)',
                                border: `1px solid ${canComplete ? 'rgba(102,187,106,0.3)' : 'rgba(255,255,255,0.1)'}`,
                                color: canComplete ? '#66BB6A' : 'var(--text-muted)', borderRadius: 7, cursor: canComplete ? 'pointer' : 'not-allowed',
                                fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap', opacity: canComplete ? 1 : 0.5 }}>
                              {completing === b._id ? '⏳' : canComplete ? '✓ Done' : `🕐 ${timeLabel || dateLabel}`}
                            </button>
                          );
                        })()}
                        {/* Payment received */}
                        {b.paymentStatus !== 'paid' && b.status !== 'cancelled' && b.paymentMethod?.toLowerCase() !== 'cash' && (
                          <button disabled={isBusy} onClick={() => markPaymentReceived(b)}
                            style={{ padding: '5px 10px', background: 'rgba(212,168,83,0.08)', border: '1px solid rgba(212,168,83,0.3)',
                              color: 'var(--accent-gold)', borderRadius: 7, cursor: 'pointer', fontSize: '0.75rem', fontWeight: 700, whiteSpace: 'nowrap' }}>
                            {payingId === b._id ? '⏳' : '💳 Paid'}
                          </button>
                        )}
                        {b.status === 'completed' && b.paymentStatus === 'paid' && (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={10} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
                    {bookings.length === 0
                      ? `No bookings assigned to ${staffName} yet.`
                      : 'No bookings match your filters.'}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── Card Component for Today / Upcoming ─────────────────────────────────────
function BookingCard({ b, completing, payingId, onComplete, onPayment, statusColor, payColor, highlight }) {
  const isBusy = completing === b._id || payingId === b._id;
  const serviceNames = (b.selectedServices || []).map(s => s.name || s).join(', ');

  return (
    <div style={{
      padding: 18, borderRadius: 16,
      background: highlight ? 'rgba(255,183,77,0.04)' : 'rgba(100,181,246,0.03)',
      border: `1px solid ${highlight ? 'rgba(255,183,77,0.25)' : 'rgba(100,181,246,0.2)'}`,
      transition: 'transform 0.2s',
    }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.95rem' }}>{b.customerName}</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 2 }}>{b.phone}</div>
        </div>
        <span style={{ padding: '4px 12px', borderRadius: 10, fontSize: '0.72rem', fontWeight: 700,
          color: statusColor(b.status), background: statusColor(b.status) + '18' }}>
          {b.status}
        </span>
      </div>

      {/* Details */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 5, fontSize: '0.8rem', marginBottom: 14 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>📅 Date</span>
          <span style={{ fontWeight: 600 }}>
            {new Date(b.bookingDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
          </span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>🕐 Time</span>
          <span style={{ fontWeight: 600, color: highlight ? '#FFB74D' : '#64B5F6' }}>{b.timeSlot || '—'}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>💅 Services</span>
          <span style={{ fontWeight: 600, maxWidth: '60%', textAlign: 'right', fontSize: '0.75rem' }}>{serviceNames || '—'}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.06)', paddingTop: 5, marginTop: 2 }}>
          <span style={{ color: 'var(--text-muted)' }}>💰 Amount</span>
          <span style={{ fontWeight: 800, color: '#66BB6A', fontFamily: 'var(--font-heading)' }}>Rs.{b.totalAmount?.toLocaleString()}</span>
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between' }}>
          <span style={{ color: 'var(--text-muted)' }}>💳 Payment</span>
          <span style={{ fontWeight: 700, fontSize: '0.75rem', color: payColor(b.paymentStatus) }}>
            {b.paymentStatus || 'pending'} — {b.paymentMethod}
          </span>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: 8 }}>
      {/* Mark Complete */}
        {b.status !== 'completed' && b.status !== 'cancelled' && (() => {
          const canComplete = bookingTimeArrived(b);
          const dateLabel = new Date(b.bookingDate).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' });
          const timeLabel = b.timeSlot || dateLabel;
          return (
            <button disabled={isBusy || !canComplete} onClick={() => onComplete(b)}
              title={!canComplete ? `Appointment at ${b.timeSlot || dateLabel} — can only complete after that time` : 'Mark as completed'}
              style={{ flex: 1, padding: '9px 0', borderRadius: 10, fontWeight: 700, fontSize: '0.82rem',
                cursor: canComplete ? 'pointer' : 'not-allowed', opacity: canComplete ? 1 : 0.55,
                background: canComplete ? 'rgba(102,187,106,0.1)' : 'rgba(255,255,255,0.03)',
                border: `1.5px solid ${canComplete ? 'rgba(102,187,106,0.35)' : 'rgba(255,255,255,0.1)'}`,
                color: canComplete ? '#66BB6A' : 'var(--text-muted)',
                display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
              {completing === b._id ? '⏳ Updating...'
                : canComplete ? <><FaCheckCircle size={12} /> Mark Done</>
                : <><FaClock size={12} /> {timeLabel}</>}
            </button>
          );
        })()}

        {/* Mark Payment Received - Removed so only Admin can mark it paid */}

        {b.status === 'completed' && b.paymentStatus === 'paid' && (
          <div style={{ flex: 1, textAlign: 'center', padding: '9px 0', borderRadius: 10, fontSize: '0.82rem',
            background: 'rgba(102,187,106,0.05)', border: '1px solid rgba(102,187,106,0.2)', color: '#66BB6A', fontWeight: 700 }}>
            ✅ All Done
          </div>
        )}
      </div>
    </div>
  );
}

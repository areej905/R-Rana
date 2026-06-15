import { useState, useEffect, useRef } from 'react';
import { toast } from 'react-toastify';
import { FaBell, FaCalendarTimes } from 'react-icons/fa';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

export default function LeaveApply() {
  const [leaves, setLeaves]           = useState(() => getCached('myLeaves') || []);
  const [form, setForm]               = useState({ fromDate: '', toDate: '', reason: '' });
  const [submitting, setSubmitting]   = useState(false);
  const [notification, setNotification] = useState(null); // in-page banner

  // Track previous statuses to detect changes
  const prevStatusRef = useRef({});

  // ── Initial load + real-time polling ──────────────────────────────────────
  useEffect(() => {
    fetchMyLeaves();

    // Poll every 7 seconds for status changes
    const interval = setInterval(() => {
      fetchMyLeaves(true); // silent = true → no loading flash
    }, 7000);

    return () => clearInterval(interval);
  }, []);

  const fetchMyLeaves = async (silent = false) => {
    try {
      const res   = await API.get('/staff/leaves/mine');
      const fresh = res.data.data || [];

      // Compare each leave's status with what we had before
      fresh.forEach(leave => {
        const prev = prevStatusRef.current[leave._id];
        if (prev && prev !== leave.status) {
          // Status changed!
          if (leave.status === 'approved') {
            const from = new Date(leave.fromDate).toDateString();
            const to   = new Date(leave.toDate).toDateString();
            toast.success(`✅ Your leave was APPROVED!\nYou are not available from ${from} to ${to}.`, {
              autoClose: 8000,
              position: 'top-right',
            });
            setNotification({
              type: 'approved',
              fromDate: leave.fromDate,
              toDate: leave.toDate,
            });
          } else if (leave.status === 'rejected') {
            toast.error('❌ Your leave request was rejected by the admin.', {
              autoClose: 6000,
              position: 'top-right',
            });
            setNotification({ type: 'rejected' });
          }
        }
        // Update our tracking
        prevStatusRef.current[leave._id] = leave.status;
      });

      setLeaves(fresh);
      setCached('myLeaves', fresh);
    } catch (err) {
      if (!silent) console.error('Fetch leaves error:', err.response?.data || err.message);
    }
  };
  const handleReturnEarly = async (leaveId) => {
    const reason = window.prompt('Optional: Why are you returning early?', 'Returned to work early');
    if (reason === null) return; // user cancelled the prompt
    try {
      await API.put(`/staff/leaves/${leaveId}/cancel-request`, { cancelReason: reason });
      toast.success('✅ Early return request sent to admin!');
      fetchMyLeaves();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to send request');
    }
  };


  const handleSubmit = async (e) => {

    e.preventDefault();
    if (!form.fromDate || !form.toDate || !form.reason) return toast.warn('Please fill all fields');
    if (new Date(form.toDate) < new Date(form.fromDate)) return toast.warn('To Date cannot be before From Date');
    setSubmitting(true);
    try {
      await API.post('/staff/leaves/apply', {
        fromDate: form.fromDate,
        toDate:   form.toDate,
        reason:   form.reason,
      });
      toast.success('📋 Leave request submitted! Admin will be notified.');
      setForm({ fromDate: '', toDate: '', reason: '' });
      fetchMyLeaves();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to apply for leave');
    } finally {
      setSubmitting(false);
    }
  };

  // Upcoming approved leave covering today or future
  const upcomingApprovedLeave = leaves.find(l =>
    l.status === 'approved' && new Date(l.toDate) >= new Date()
  );

  return (
    <div style={{ width: '100%' }}>
      <div className="topbar"><h2 className="gradient-heading-sm">Leave Application</h2></div>

      {/* ── Availability Banner (approved leave) ────────────────── */}
      {upcomingApprovedLeave && (
        <div data-aos="fade-down" style={{
          background: 'rgba(239,83,80,0.08)',
          border: '1px solid rgba(239,83,80,0.3)',
          borderRadius: 14, padding: '16px 22px',
          marginBottom: 20,
          display: 'flex', alignItems: 'center', gap: 14,
        }}>
          <FaCalendarTimes style={{ fontSize: 22, color: '#EF5350', flexShrink: 0 }} />
          <div>
            <div style={{ fontWeight: 700, color: '#EF5350', fontSize: 14, marginBottom: 4 }}>
              ⚠️ You are NOT AVAILABLE during approved leave
            </div>
            <div style={{ color: 'var(--text-muted)', fontSize: 13 }}>
              From&nbsp;<strong style={{ color: 'var(--text-primary)' }}>{new Date(upcomingApprovedLeave.fromDate).toDateString()}</strong>
              &nbsp;to&nbsp;<strong style={{ color: 'var(--text-primary)' }}>{new Date(upcomingApprovedLeave.toDate).toDateString()}</strong>
              &nbsp;— customers will not see you as available for booking.
            </div>
          </div>
          <div style={{
            marginLeft: 'auto', fontSize: 11, fontWeight: 700,
            background: 'rgba(239,83,80,0.12)', color: '#EF5350',
            padding: '4px 12px', borderRadius: 20, whiteSpace: 'nowrap'
          }}>Leave Approved</div>
        </div>
      )}

      {/* ── One-time toast notification banner ──────────────────── */}
      {notification && (
        <div data-aos="fade-down" style={{
          background: notification.type === 'approved' ? 'rgba(76,175,80,0.08)' : 'rgba(239,83,80,0.08)',
          border: `1px solid ${notification.type === 'approved' ? 'rgba(76,175,80,0.3)' : 'rgba(239,83,80,0.3)'}`,
          borderRadius: 14, padding: '14px 20px', marginBottom: 20,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <FaBell style={{ color: notification.type === 'approved' ? '#66BB6A' : '#EF5350', fontSize: 18 }} />
          <div style={{ flex: 1 }}>
            {notification.type === 'approved' ? (
              <>
                <div style={{ fontWeight: 700, color: '#66BB6A', fontSize: 14 }}>✅ Leave Approved by Admin</div>
                <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 3 }}>
                  You are marked as not available from{' '}
                  <strong>{new Date(notification.fromDate).toDateString()}</strong> to{' '}
                  <strong>{new Date(notification.toDate).toDateString()}</strong>.
                </div>
              </>
            ) : (
              <div style={{ fontWeight: 700, color: '#EF5350', fontSize: 14 }}>❌ Leave Rejected by Admin</div>
            )}
          </div>
          <button onClick={() => setNotification(null)}
            style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', fontSize: 18, lineHeight: 1 }}>×</button>
        </div>
      )}

      {/* ── Apply Form ───────────────────────────────────────────── */}
      <div className="glass-card p-4 mb-4" data-aos="fade-up" style={{ width: '100%' }}>
        <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>
          📋 Request Leave
        </h4>
        <form onSubmit={handleSubmit} style={{ width: '100%' }}>
          <div className="row g-3">
            <div className="col-md-6">
              <label className="form-label-gold">From Date</label>
              <input type="date" className="form-control form-control-dark"
                value={form.fromDate} min={new Date().toISOString().split('T')[0]}
                onChange={e => setForm({ ...form, fromDate: e.target.value })} required />
            </div>
            <div className="col-md-6">
              <label className="form-label-gold">To Date</label>
              <input type="date" className="form-control form-control-dark"
                value={form.toDate} min={form.fromDate || new Date().toISOString().split('T')[0]}
                onChange={e => setForm({ ...form, toDate: e.target.value })} required />
            </div>
            <div className="col-12">
              <label className="form-label-gold">Reason</label>
              <textarea className="form-control form-control-dark" rows="3"
                placeholder="Reason for leave..." value={form.reason}
                onChange={e => setForm({ ...form, reason: e.target.value })} required />
            </div>
            <div className="col-12">
              <button type="submit" className="btn-gold" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit Leave Request'}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* ── Leave History ────────────────────────────────────────── */}
      <div className="glass-card p-4" data-aos="fade-up" style={{ width: '100%' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0 }}>
            📅 My Leave History
          </h4>
          <span style={{ fontSize: 11, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#66BB6A', display: 'inline-block', animation: 'pulse2 2s infinite' }} />
            Live updates every 7s
          </span>
        </div>
        <style>{`@keyframes pulse2 { 0%,100%{opacity:1;} 50%{opacity:0.3;} }`}</style>
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ width: '100%', minWidth: '520px' }}>
            <thead>
              <tr><th>From</th><th>To</th><th>Reason</th><th>Applied</th><th>Status</th><th>Action</th></tr>
            </thead>
            <tbody>
              {leaves.map(l => {
                const isOngoing = l.status === 'approved' && new Date(l.toDate) >= new Date();
                const canRequestCancel = isOngoing && !l.cancellationRequested;
                return (
                <tr key={l._id} style={{
                  background: l.status === 'approved'
                    ? 'rgba(76,175,80,0.05)'
                    : l.status === 'rejected'
                    ? 'rgba(239,83,80,0.05)'
                    : l.status === 'cancelled'
                    ? 'rgba(100,100,100,0.04)'
                    : l.status === 'pending'
                    ? 'rgba(232,160,180,0.04)'
                    : 'transparent',
                  transition: 'background 0.4s',
                }}>
                  <td>{l.fromDate?.split('T')[0]}</td>
                  <td>{l.toDate?.split('T')[0]}</td>
                  <td>{l.reason}</td>
                  <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                    {new Date(l.appliedAt || l.createdAt).toLocaleDateString()}
                  </td>
                  <td>
                    <span className={`status-badge status-${l.status}`}>
                      {l.status === 'approved' ? '✅ ' : l.status === 'rejected' ? '❌ ' : l.status === 'cancelled' ? '🔚 ' : '⏳ '}
                      {l.status}
                    </span>
                    {l.cancellationRequested && (
                      <div style={{ fontSize: 10, color: '#D4A853', marginTop: 4, fontWeight: 600 }}>
                        ⏳ Early return pending admin
                      </div>
                    )}
                  </td>
                  <td>
                    {canRequestCancel && (
                      <button
                        onClick={() => handleReturnEarly(l._id)}
                        style={{
                          background: 'rgba(76,175,80,0.1)', border: '1px solid rgba(76,175,80,0.3)',
                          color: '#66BB6A', borderRadius: 8, padding: '5px 12px', fontSize: 12,
                          cursor: 'pointer', fontWeight: 600, whiteSpace: 'nowrap',
                          transition: 'all 0.2s',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(76,175,80,0.2)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(76,175,80,0.1)'}
                      >
                        🏃 Return Early
                      </button>
                    )}
                  </td>
                </tr>
                );
              })}

              {leaves.length === 0 && (
                <tr><td colSpan={6} className="text-center py-4" style={{ color: 'var(--text-muted)' }}>No leave history found</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

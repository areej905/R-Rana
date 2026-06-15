import { useState, useEffect } from 'react';
import { FaCheckCircle, FaClock, FaDollarSign, FaBell } from 'react-icons/fa';
import API from '../../utils/api';

function getInitials(name) { const p = name.split(' '); return (p[0]?.[0] || '') + (p[p.length - 1]?.[0] || ''); }

export default function StaffDashboard() {
  const staffName = localStorage.getItem('staffName') || 'Staff';
  const staffId = localStorage.getItem('staffId');
  const [bookings, setBookings] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [profile, setProfile] = useState(null);

  useEffect(() => {
    // 1️⃣ Try cached data instantly (if fresh < 2 mins)
    try {
      const cached = JSON.parse(localStorage.getItem('staffDashboardCache') || 'null');
      if (cached && (Date.now() - cached.cachedAt) < 2 * 60 * 1000) {
        if (cached.data.bookings) setBookings(cached.data.bookings);
        if (cached.data.profile) setProfile(cached.data.profile);
        if (cached.data.notifications) setNotifications(cached.data.notifications);
      }
    } catch { }

    const updateCache = (key, value) => {
      try {
        const cache = JSON.parse(localStorage.getItem('staffDashboardCache') || '{"data":{}}');
        cache.data[key] = value;
        cache.cachedAt = Date.now();
        localStorage.setItem('staffDashboardCache', JSON.stringify(cache));
      } catch { }
    };

    API.get('/bookings').then(res => {
      const todayStr = new Date().toLocaleDateString();
      const todayBookings = (res.data.data || res.data)
        .filter(b => {
          const bDate = new Date(b.bookingDate).toLocaleDateString();
          const isToday = bDate === todayStr;
          const assignedName = b.staffAssigned?.name || b.staffAssigned;
          const prefName = b.preferredStaffName || '';
          
          const isForMe = 
            assignedName === staffName || 
            assignedName === staffId || 
            b.staffAssigned?._id === staffId ||
            prefName === staffName;

          return isToday && isForMe;
        });
      setBookings(todayBookings);
      updateCache('bookings', todayBookings);
    }).catch(() => {});

    // Fetch staff profile for real salary/commission values
    if (staffId) {
      API.get('/staff/me')
        .then(res => {
          setProfile(res.data.data);
          updateCache('profile', res.data.data);
        })
        .catch(() => {});
    }

    // Fetch notifications + poll every 10s
    const loadNotifs = () => {
      if (staffId) {
        API.get(`/notifications?recipient=${staffId}`)
          .then(res => {
            setNotifications(res.data.data || []);
            updateCache('notifications', res.data.data || []);
          })
          .catch(() => {});
      }
    };
    loadNotifs();
    const notifInterval = setInterval(loadNotifs, 10000);
    return () => clearInterval(notifInterval);
  }, [staffName, staffId]);


  const unreadCount = notifications.filter(n => !n.isRead).length;

  const markAllRead = async () => {
    try {
      await API.put('/notifications/mark-all-read', { recipientId: staffId });
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (e) {}
  };

  const completedToday = bookings.filter(b => b.status === 'completed').length;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';

  const commissionRate = (profile?.commissionPercent || 0) / 100;
  const commissionEarned = bookings.filter(b => b.status === 'completed').reduce((acc, b) => acc + (b.totalAmount * commissionRate), 0);

  const stats = [
    { label: 'Completed Today', value: completedToday, icon: FaCheckCircle, borderColor: '#66BB6A', iconBg: 'rgba(76,175,80,0.12)', iconColor: '#66BB6A' },
    { label: 'Upcoming', value: bookings.filter(b => b.status === 'confirmed' || b.status === 'pending').length, icon: FaClock, borderColor: '#D4A853', iconBg: 'rgba(212,168,83,0.12)', iconColor: '#D4A853' },
    { label: 'Commission Earned', value: 'Rs. ' + commissionEarned.toLocaleString(), icon: FaDollarSign, borderColor: '#E8A0B4', iconBg: 'rgba(232,160,180,0.12)', iconColor: '#E8A0B4' },
    { label: 'Base Salary / Month', value: 'Rs. ' + (profile?.salary || 0).toLocaleString(), icon: FaDollarSign, borderColor: '#9C27B0', iconBg: 'rgba(156,39,176,0.12)', iconColor: '#9C27B0' },
  ];

  return (
    <div style={{ width: '100%' }}>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Staff Dashboard</h2>
        <div className="d-flex align-items-center gap-3">
          {/* Notification Bell */}
          <div
            style={{ position: 'relative', cursor: 'pointer' }}
            onClick={markAllRead}
            title={unreadCount > 0 ? `${unreadCount} unread — click to mark all read` : 'No new notifications'}
          >
            <FaBell style={{ fontSize: 20, color: unreadCount > 0 ? 'var(--accent-rose)' : 'var(--text-muted)', transition: 'color 0.3s' }} />
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute', top: -6, right: -6,
                background: 'var(--accent-rose)', color: '#fff',
                fontSize: 10, fontWeight: 700, borderRadius: '50%',
                width: 16, height: 16, display: 'flex', alignItems: 'center', justifyContent: 'center',
                animation: 'pulse 1.5s infinite'
              }}>
                {unreadCount}
              </span>
            )}
          </div>
          <span style={{ color: 'var(--text-secondary)', fontSize: '0.9rem' }}>{staffName}</span>
          <div className="initials-avatar-sm">{getInitials(staffName)}</div>
        </div>
      </div>

      <style>{`@keyframes pulse { 0%,100% { transform: scale(1); } 50% { transform: scale(1.2); } }`}</style>

      <div className="welcome-card" data-aos="fade-up">
        <h2 className="gradient-heading">{greeting}, {staffName.split(' ')[0]} ✨</h2>
        <p>You have {bookings.length} booking(s) scheduled for today.</p>
      </div>

      {/* ─── Notifications Panel ─────────────────────────────── */}
      {notifications.length > 0 && (
        <div className="glass-card p-4 mb-4" data-aos="fade-up">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
              <FaBell style={{ fontSize: 14 }} />
              Notifications
              {unreadCount > 0 && (
                <span style={{ background: 'var(--accent-rose)', color: '#fff', fontSize: 10, fontWeight: 700, borderRadius: 10, padding: '2px 8px' }}>
                  {unreadCount} new
                </span>
              )}
            </h4>
            {unreadCount > 0 && (
              <button
                onClick={markAllRead}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 12, cursor: 'pointer', textDecoration: 'underline' }}
              >
                Mark all read
              </button>
            )}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {notifications.slice(0, 6).map(n => (
              <div key={n._id} style={{
                display: 'flex', alignItems: 'flex-start', gap: 12,
                background: n.isRead ? 'rgba(255,255,255,0.02)' : 'rgba(232,160,180,0.08)',
                border: `1px solid ${n.isRead ? 'var(--glass-border)' : 'rgba(232,160,180,0.3)'}`,
                borderRadius: 10, padding: '12px 16px', transition: 'all 0.3s'
              }}>
                <span style={{ fontSize: 18, flexShrink: 0 }}>
                  {n.type === 'leave' ? '📋' : n.type === 'booking' ? '📅' : '🔔'}
                </span>
                <div style={{ flex: 1 }}>
                  <div style={{ fontSize: 13, color: n.isRead ? 'var(--text-muted)' : 'var(--text-primary)', lineHeight: 1.6 }}>
                    {n.message}
                  </div>
                  <div style={{ fontSize: 11, color: '#8B6070', marginTop: 4 }}>
                    {new Date(n.createdAt).toLocaleString()}
                  </div>
                </div>
                {!n.isRead && (
                  <div style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--accent-rose)', flexShrink: 0, marginTop: 5 }} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ─── Stats Grid ─── */}
      <div className="row g-3 mb-4" data-aos="fade-up" data-aos-delay="100">
        {stats.map((st, i) => (
          <div key={i} className="col-6 col-md-3">
            <div className="stat-card" style={{ border: `1.5px solid ${st.borderColor}30` }}>
              <div className="stat-icon" style={{ background: st.iconBg, color: st.iconColor }}><st.icon /></div>
              <div className="stat-value">{st.value}</div>
              <div className="stat-label">{st.label} {(st.label === 'Commission Earned' && profile?.commissionPercent > 0) && <span style={{fontSize:9, color: 'var(--text-muted)'}}>({profile.commissionPercent}%)</span>}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ─── Today's Bookings ───────────────────────────────── */}
      <div className="glass-card p-4" data-aos="fade-up">
        <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>Today's Bookings</h4>
        <div className="staff-today-bookings-grid" style={{ width: '100%' }}>
          {bookings.length === 0 && <div className="col-12"><p style={{ color: 'var(--text-muted)' }}>No bookings for today</p></div>}
          {bookings.map((b, i) => (
            <div key={b._id || b.id} data-aos="fade-right" data-aos-delay={i * 80} style={{ width: '100%' }}>
              <div className="staff-booking-card" style={{
                display: 'flex', flexDirection: 'row', justifyContent: 'space-between',
                alignItems: 'center', padding: '20px 28px',
                background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(232,160,180,0.15)',
                borderRadius: 16, width: '100%', gap: 16
              }}>
                <div>
                  <div className="d-flex align-items-center gap-3 mb-2">
                    <div style={{ fontWeight: 600, fontSize: '1.1rem' }}>{b.customerName}</div>
                    <span className={`status-badge status-${b.status}`}>{b.status}</span>
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem', marginBottom: 8 }}>
                    <FaClock style={{ marginRight: 6, color: 'var(--accent-gold)' }} />{b.timeSlot || b.time}
                  </div>
                  <div className="d-flex flex-wrap gap-2">
                    {(b.services || b.selectedServices || []).map((s, j) => (
                      <span key={j} className="badge-gold" style={{ fontSize: '0.75rem' }}>{s.name || s}</span>
                    ))}
                  </div>
                </div>
                {b.status !== 'completed' && (
                  <div style={{ minWidth: 160 }} className="mark-complete-btn">
                    <button className="btn-gold w-100" style={{ padding: '10px 16px' }} onClick={async () => {
                      try {
                        await API.put(`/bookings/${b._id}`, { status: 'completed' });
                        setBookings(prev => prev.map(bk => bk._id === b._id ? { ...bk, status: 'completed' } : bk));
                      } catch (e) {}
                    }}>✓ Mark Complete</button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { FaBell, FaCheckDouble, FaTrash, FaCircle, FaBookmark, FaShoppingBag, FaMoneyBillWave, FaCalendarCheck, FaUsers, FaInfoCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const TYPE_META = {
  booking:   { icon: FaCalendarCheck, color: '#E8A0B4', label: 'Booking'   },
  order:     { icon: FaShoppingBag,   color: '#42A5F5', label: 'Order'     },
  payment:   { icon: FaMoneyBillWave, color: '#66BB6A', label: 'Payment'   },
  salary:    { icon: FaMoneyBillWave, color: '#D4A853', label: 'Salary'    },
  leave:     { icon: FaUsers,         color: '#FFA726', label: 'Leave'     },
  inventory: { icon: FaBookmark,      color: '#EF5350', label: 'Inventory' },
  general:   { icon: FaInfoCircle,    color: '#9E9E9E', label: 'System'    },
};

export default function AdminNotifications() {
  const [notifications, setNotifications] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [filter,        setFilter]        = useState('all');

  const navigate = useNavigate();
  const adminId = localStorage.getItem('adminId');

  const handleNotificationClick = async (n) => {
    if (!n.isRead) {
      await markRead(n._id);
    }
    // Navigate based on type
    switch (n.type) {
      case 'booking':   return navigate('/admin/bookings');
      case 'order':     return navigate('/admin/orders');
      case 'payment':   return navigate('/admin/payments');
      case 'salary':    return navigate('/admin/salary');
      case 'leave':     return navigate('/admin/staff');
      case 'inventory': return navigate('/admin/inventory');
      default:          break; // stay on same page
    }
  };

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get('/notifications', {
        params: adminId ? { recipient: adminId } : {}
      });
      setNotifications(res.data.data || []);
    } catch {
      toast.error('Failed to load notifications');
    } finally { setLoading(false); }
  }, [adminId]);

  useEffect(() => { fetchNotifications(); }, [fetchNotifications]);

  const markAllRead = async () => {
    const previous = [...notifications];
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true }))); // Optimistic update
    try {
      await API.put('/notifications/mark-all-read', { recipientId: adminId });
      toast.success('All marked as read');
    } catch { 
      setNotifications(previous);
      toast.error('Failed to mark as read'); 
    }
  };

  const clearAll = async () => {
    if (!window.confirm('Are you sure you want to clear all notifications?')) return;
    const previous = [...notifications];
    setNotifications([]); // Optimistic update
    try {
      await API.delete('/notifications/clear-all', { params: { recipientId: adminId } });
      toast.success('All notifications cleared');
    } catch { 
      setNotifications(previous);
      toast.error('Failed to clear notifications'); 
    }
  };

  const markRead = async (id) => {
    const previous = [...notifications];
    setNotifications(prev => prev.map(n => n._id === id ? { ...n, isRead: true } : n)); // Optimistic update
    try {
      await API.put(`/notifications/${id}/read`);
    } catch {
      setNotifications(previous);
    }
  };

  const deleteOne = async (id) => {
    const previous = [...notifications];
    setNotifications(prev => prev.filter(n => n._id !== id)); // Optimistic update
    try {
      await API.delete(`/notifications/${id}`);
      toast.success('Notification removed');
    } catch { 
      setNotifications(previous);
      toast.error('Failed to delete'); 
    }
  };

  const filtered = filter === 'all'
    ? notifications
    : filter === 'unread'
    ? notifications.filter(n => !n.isRead)
    : notifications.filter(n => n.type === filter);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const FILTERS = [
    { key: 'all',      label: 'All' },
    { key: 'unread',   label: `Unread (${unreadCount})` },
    { key: 'booking',  label: 'Bookings' },
    { key: 'order',    label: 'Orders' },
    { key: 'payment',  label: 'Payments' },
    { key: 'salary',   label: 'Salary' },
    { key: 'leave',    label: 'Leaves' },
    { key: 'inventory',label: 'Inventory' },
  ];

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FaBell />
          Notifications
          {unreadCount > 0 && (
            <span style={{ background: '#EF5350', color: '#fff', borderRadius: 20, padding: '2px 10px', fontSize: '0.75rem', fontWeight: 800 }}>
              {unreadCount} new
            </span>
          )}
        </h2>
        <div style={{ display: 'flex', gap: 10 }}>
          <button onClick={markAllRead} disabled={unreadCount === 0} className="btn-gold" style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', fontSize: '0.85rem', opacity: unreadCount === 0 ? 0.5 : 1 }}>
            <FaCheckDouble /> Read All
          </button>
          {notifications.length > 0 && (
            <button onClick={clearAll} style={{
              display: 'flex', alignItems: 'center', gap: 8, padding: '8px 16px', fontSize: '0.85rem',
              background: 'transparent', border: '1px solid #EF5350', color: '#EF5350', borderRadius: 10, cursor: 'pointer', fontWeight: 600, transition: 'all 0.2s'
            }} onMouseEnter={e => { e.currentTarget.style.background = 'rgba(239,83,80,0.1)' }} onMouseLeave={e => { e.currentTarget.style.background = 'transparent' }}>
              <FaTrash /> Clear All
            </button>
          )}
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="glass-card p-3 mb-4" data-aos="fade-up">
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {FILTERS.map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)} style={{
              padding: '6px 14px', borderRadius: 20, fontWeight: 700, fontSize: '0.78rem', cursor: 'pointer',
              background: filter === f.key ? 'rgba(232,160,180,0.2)' : 'transparent',
              border: `1.5px solid ${filter === f.key ? 'rgba(232,160,180,0.6)' : 'var(--glass-border)'}`,
              color: filter === f.key ? 'var(--accent-rose)' : 'var(--text-muted)',
              transition: 'all 0.18s',
            }}>
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Notifications List */}
      <div className="glass-card p-4" data-aos="fade-up">
        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-gold" /></div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>
            <FaBell style={{ fontSize: '2.5rem', opacity: 0.3, marginBottom: 12 }} />
            <div style={{ fontWeight: 600 }}>No notifications {filter !== 'all' ? `for "${filter}"` : ''}</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map(n => {
              const meta = TYPE_META[n.type] || TYPE_META.general;
              const Icon = meta.icon;
              return (
                <div
                  key={n._id}
                  onClick={() => handleNotificationClick(n)}
                  style={{
                    display: 'flex', alignItems: 'flex-start', gap: 16,
                    padding: '16px 20px', borderRadius: 16, cursor: 'pointer',
                    background: n.isRead ? 'var(--glass-bg)' : `linear-gradient(135deg, ${meta.color}15 0%, ${meta.color}05 100%)`,
                    border: `1px solid ${n.isRead ? 'var(--glass-border)' : `${meta.color}40`}`,
                    borderLeft: `4px solid ${n.isRead ? 'transparent' : meta.color}`,
                    boxShadow: n.isRead ? 'none' : `0 4px 20px ${meta.color}10`,
                    transition: 'all 0.25s cubic-bezier(0.4, 0, 0.2, 1)',
                    position: 'relative',
                    overflow: 'hidden'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = `0 6px 24px ${meta.color}15`;
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = n.isRead ? 'none' : `0 4px 20px ${meta.color}10`;
                  }}
                >
                  {/* Icon */}
                  <div style={{
                    width: 48, height: 48, borderRadius: 12, flexShrink: 0,
                    background: `${meta.color}20`, border: `1px solid ${meta.color}40`,
                    display: 'flex', alignItems: 'center', justifyContent: 'center', color: meta.color,
                    fontSize: '1.2rem', boxShadow: `inset 0 0 10px ${meta.color}10`
                  }}>
                    <Icon />
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
                      <span style={{ fontSize: '0.7rem', fontWeight: 800, color: meta.color, textTransform: 'uppercase', letterSpacing: 1.2, background: `${meta.color}15`, padding: '3px 10px', borderRadius: 20 }}>
                        {meta.label}
                      </span>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', fontWeight: 500 }}>
                        {new Date(n.createdAt).toLocaleString('en-PK', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.95rem', color: n.isRead ? 'var(--text-secondary)' : 'var(--text-primary)', fontWeight: n.isRead ? 400 : 600, lineHeight: 1.5 }}>
                      {n.message}
                    </div>
                  </div>

                  {/* Delete */}
                  <div style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
                    <button
                      onClick={e => { e.stopPropagation(); deleteOne(n._id); }}
                      title="Delete"
                      style={{ background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.2)', color: '#EF5350', cursor: 'pointer', padding: '8px', borderRadius: 8, flexShrink: 0, transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                      onMouseEnter={e => { e.currentTarget.style.background = '#EF5350'; e.currentTarget.style.color = '#fff'; }}
                      onMouseLeave={e => { e.currentTarget.style.background = 'rgba(239,83,80,0.1)'; e.currentTarget.style.color = '#EF5350'; }}
                    >
                      <FaTrash size={14} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

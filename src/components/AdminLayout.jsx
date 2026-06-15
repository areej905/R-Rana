import { useState, useEffect, useCallback } from 'react';
import { NavLink, Outlet, useNavigate, useLocation } from 'react-router-dom';
import {
  FaChartBar, FaCut, FaTags, FaCalendarCheck, FaUsers, FaBoxes,
  FaFileAlt, FaBars, FaTimes, FaCreditCard, FaCog,
  FaMoneyBillWave, FaShoppingBag, FaUserFriends, FaStar, FaUserCircle,
  FaChevronDown, FaBell
} from 'react-icons/fa';
import { toast } from 'react-toastify';
import { useNavigate as useNav } from 'react-router-dom';
import API from '../utils/api';

// Badge component
const Badge = ({ count, color = '#EF5350' }) => {
  if (!count) return null;
  return (
    <span style={{
      background: color, color: '#fff', borderRadius: 20,
      padding: '1px 7px', fontSize: '0.65rem', fontWeight: 900,
      minWidth: 18, textAlign: 'center', lineHeight: '16px',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      marginLeft: 4, flexShrink: 0,
    }}>{count > 99 ? '99+' : count}</span>
  );
};

const groups = [
  {
    label: null,
    single: true,
    links: [{ to: '/admin/dashboard', icon: FaChartBar, label: 'Dashboard' }],
  },
  {
    label: 'Salon',
    emoji: '✂️',
    links: [
      { to: '/admin/bookings',   icon: FaCalendarCheck, label: 'Bookings',  badgeKey: 'pendingBookings' },
      { to: '/admin/services',   icon: FaCut,           label: 'Services' },
      { to: '/admin/deals',      icon: FaTags,          label: 'Deals' },
      { to: '/admin/reviews',    icon: FaStar,          label: 'Reviews' },
    ],
  },
  {
    label: 'Store',
    emoji: '🛍️',
    links: [
      { to: '/admin/orders',     icon: FaShoppingBag, label: 'Orders',    badgeKey: 'pendingOrders' },
      { to: '/admin/inventory',  icon: FaBoxes,       label: 'Inventory' },
    ],
  },
  {
    label: 'People',
    emoji: '👥',
    links: [
      { to: '/admin/customers',  icon: FaUserFriends,   label: 'Customers' },
      { to: '/admin/staff',      icon: FaUsers,         label: 'Staff' },
      { to: '/admin/finance',    icon: FaMoneyBillWave, label: 'Finance Staff' },
    ],
  },
  {
    label: 'Finance',
    emoji: '💰',
    links: [
      { to: '/admin/payments',         icon: FaCreditCard,    label: 'Payments' },
      { to: '/admin/salary',           icon: FaMoneyBillWave, label: 'Salary' },
      { to: '/admin/payment-settings', icon: FaCog,           label: 'Payment Settings' },
      { to: '/admin/reports',          icon: FaFileAlt,       label: 'Reports' },
      { to: '/admin/receipts',         icon: FaFileAlt,       label: 'Receipt History' },
    ],
  },
  {
    label: null,
    single: true,
    links: [{ to: '/admin/profile', icon: FaUserCircle, label: 'My Profile' }],
  },
];

export default function AdminLayout() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const adminName = localStorage.getItem('adminName') || 'Admin';
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [badges, setBadges]           = useState({ pendingBookings: 0, pendingOrders: 0, unreadNotifications: 0 });

  // Determine which group is active based on current path
  const activeGroupIdx = groups.findIndex(g =>
    g.links.some(l => location.pathname.startsWith(l.to))
  );

  const [openGroups, setOpenGroups] = useState(() => {
    const init = {};
    groups.forEach((g, i) => {
      if (g.single) return;
      init[i] = (i === activeGroupIdx);
    });
    return init;
  });

  const toggleGroup = (i) => {
    setOpenGroups(prev => ({ ...prev, [i]: !prev[i] }));
  };

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminName');
    localStorage.removeItem('adminLoggedIn');
    navigate('/');
    toast.success('Logged out successfully');
  };

  // Fetch live badge counts every 30 seconds
  const fetchBadges = useCallback(async () => {
    try {
      const [bkRes, orRes, ntRes] = await Promise.allSettled([
        API.get('/bookings'),
        API.get('/orders'),
        API.get('/notifications'),
      ]);
      const bookings      = bkRes.status === 'fulfilled' ? (bkRes.value.data.data || []) : [];
      const orders        = orRes.status === 'fulfilled' ? (orRes.value.data.data || []) : [];
      const notifications = ntRes.status === 'fulfilled' ? (ntRes.value.data.data || []) : [];

      setBadges({
        pendingBookings:      bookings.filter(b => b.status === 'pending').length,
        pendingOrders:        orders.filter(o => o.status === 'pending').length,
        unreadNotifications:  notifications.filter(n => !n.isRead).length,
      });
    } catch { /* silent */ }
  }, []);

  useEffect(() => {
    fetchBadges();
    const id = setInterval(fetchBadges, 30000);
    return () => clearInterval(id);
  }, [fetchBadges]);

  return (
    <div className="d-flex">
      <button className="sidebar-toggle-btn d-lg-none" onClick={() => setSidebarOpen(true)} style={{ zIndex: 999 }}>☰</button>
      {sidebarOpen && <div className="sidebar-overlay open" onClick={() => setSidebarOpen(false)} style={{ display: 'block', zIndex: 998 }} />}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        {/* Logo */}
        <div className="sidebar-logo d-flex justify-content-between align-items-center">
          <span>✦ Beautify Hub</span>
          <button className="d-lg-none" onClick={() => setSidebarOpen(false)}
            style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', fontSize: '1.5rem', fontWeight: 700, padding: '4px 8px', cursor: 'pointer' }}>✕</button>
        </div>

        {/* 🔔 Notification Bell */}
        <NavLink to="/admin/notifications"
          className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
          onClick={() => setSidebarOpen(false)}
          style={{ margin: '4px 8px', borderRadius: 10, background: badges.unreadNotifications > 0 ? 'rgba(239,83,80,0.07)' : 'transparent' }}
        >
          <span className="link-icon-wrap" style={{ color: badges.unreadNotifications > 0 ? '#EF5350' : undefined }}>
            <FaBell />
          </span>
          <span className="link-label" style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
            Notifications
            <Badge count={badges.unreadNotifications} />
          </span>
        </NavLink>

        {/* Nav Groups */}
        <nav className="sidebar-nav d-flex flex-column" style={{ gap: 2, overflowY: 'auto', flex: 1 }}>
          {groups.map((group, gi) => {
            if (group.single) {
              return group.links.map(link => (
                <NavLink key={link.to} to={link.to}
                  className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                  onClick={() => setSidebarOpen(false)}>
                  <span className="link-icon-wrap"><link.icon /></span>
                  <span className="link-label">{link.label}</span>
                </NavLink>
              ));
            }

            const isGroupActive = group.links.some(l => location.pathname.startsWith(l.to));
            const isOpen = openGroups[gi];
            const groupBadgeCount = group.links.reduce((sum, l) => sum + (l.badgeKey ? (badges[l.badgeKey] || 0) : 0), 0);

            return (
              <div key={gi}>
                <button
                  onClick={() => toggleGroup(gi)}
                  style={{
                    width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '8px 16px', margin: '2px 0',
                    background: isGroupActive ? 'rgba(232,160,180,0.12)' : 'transparent',
                    border: 'none', borderRadius: 10, cursor: 'pointer',
                    color: isGroupActive ? 'var(--accent-rose)' : 'var(--text-muted)',
                    fontWeight: 700, fontSize: '0.78rem',
                    letterSpacing: '0.06em', textTransform: 'uppercase',
                    transition: 'all 0.2s',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                    <span style={{ fontSize: 13 }}>{group.emoji}</span>
                    <span>{group.label}</span>
                    {isGroupActive && (
                      <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--accent-rose)', flexShrink: 0, boxShadow: '0 0 6px var(--accent-rose)' }} />
                    )}
                    {!isGroupActive && groupBadgeCount > 0 && (
                      <Badge count={groupBadgeCount} />
                    )}
                  </div>
                  <FaChevronDown size={11} style={{ transform: isOpen ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.25s ease', opacity: 0.7 }} />
                </button>

                <div style={{
                  overflow: 'hidden',
                  maxHeight: isOpen ? `${group.links.length * 56}px` : '0px',
                  transition: 'max-height 0.3s cubic-bezier(0.4,0,0.2,1)',
                }}>
                  <div style={{ paddingLeft: 10 }}>
                    {group.links.map(link => (
                      <NavLink key={link.to} to={link.to}
                        className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                        style={{ fontSize: '0.88rem', margin: '1px 0' }}
                        onClick={() => setSidebarOpen(false)}>
                        <span className="link-icon-wrap" style={{ width: 28, height: 28, fontSize: '0.85rem' }}><link.icon /></span>
                        <span className="link-label" style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
                          {link.label}
                          {link.badgeKey && <Badge count={badges[link.badgeKey]} />}
                        </span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Footer */}
        <div className="sidebar-user">
          <div className="initials-avatar-sm">A</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#A83258', fontSize: '1rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {adminName}
            </div>
            <span className="badge-rose" style={{ fontSize: '0.7rem', fontWeight: 700 }}>Admin</span>
          </div>
          <button onClick={handleLogout}
            style={{ background: 'none', border: 'none', color: '#C4748A', cursor: 'pointer', padding: 4, fontSize: '0.9rem', fontWeight: 700 }}
            title="Logout">
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div style={{ width: '100%' }}>
          <Outlet />
        </div>
      </main>
    </div>
  );
}

import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaChartBar, FaCalendarCheck, FaPlaneDeparture, FaSignOutAlt, FaBars, FaTimes } from 'react-icons/fa';
import { toast } from 'react-toastify';

const links = [
  { to: '/staff/dashboard', icon: FaChartBar, label: 'Dashboard' },
  { to: '/staff/bookings', icon: FaCalendarCheck, label: 'My Bookings' },
  { to: '/staff/leave', icon: FaPlaneDeparture, label: 'Leave Apply' },
];

function getInitials(name) {
  const p = name.split(' ');
  return (p[0]?.[0] || '') + (p[p.length - 1]?.[0] || '');
}

export default function StaffLayout() {
  const navigate = useNavigate();
  const staffName = localStorage.getItem('staffName') || 'Staff';
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('staffLoggedIn');
    localStorage.removeItem('staffName');
    localStorage.removeItem('staffEmail');
    toast.success('Logged out successfully');
    navigate('/');
  };

  return (
    <div className="d-flex">
      <button className="sidebar-toggle-btn d-lg-none" onClick={() => setSidebarOpen(true)}><FaBars /></button>
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)}></div>
      
      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo d-flex justify-content-between align-items-center">
          <span>✦ Staff Panel</span>
          <FaTimes className="d-lg-none" onClick={() => setSidebarOpen(false)} style={{ cursor: 'pointer', color: 'var(--accent-rose)', fontSize: '1.2rem' }} />
        </div>
        <nav className="sidebar-nav d-flex flex-column gap-1">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={() => setSidebarOpen(false)}>
              <link.icon className="link-icon" />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="initials-avatar-sm">{getInitials(staffName)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{staffName}</div>
            <span className="badge-gold" style={{ fontSize: '0.65rem' }}>Staff</span>
          </div>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: 'var(--text-muted)', cursor: 'pointer', padding: 4 }} title="Logout"><FaSignOutAlt /></button>
        </div>
      </aside>
      <main className="main-content">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ width: '100%' }}>
          <Outlet />
        </motion.div>
      </main>
    </div>
  );
}

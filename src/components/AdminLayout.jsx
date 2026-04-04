import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { FaChartBar, FaCut, FaTags, FaCalendarCheck, FaUsers, FaBoxes, FaFileAlt, FaSignOutAlt, FaBars, FaTimes, FaTicketAlt } from 'react-icons/fa';
import { toast } from 'react-toastify';

const links = [
  { to: '/admin/dashboard', icon: FaChartBar, label: 'Dashboard' },
  { to: '/admin/services', icon: FaCut, label: 'Services' },
  { to: '/admin/deals', icon: FaTags, label: 'Deals' },
  { to: '/admin/bookings', icon: FaCalendarCheck, label: 'Bookings' },
  { to: '/admin/staff', icon: FaUsers, label: 'Staff' },
  { to: '/admin/inventory', icon: FaBoxes, label: 'Inventory' },
  { to: '/admin/vouchers', icon: FaTicketAlt, label: 'Vouchers' },
  { to: '/admin/reports', icon: FaFileAlt, label: 'Reports' },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const adminName = localStorage.getItem('adminName') || 'Admin';
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('adminToken');
    localStorage.removeItem('adminName');
    localStorage.removeItem('adminLoggedIn');
    navigate('/');
    toast.success('Logged out successfully');
  };

  return (
    <div className="d-flex">
      <button className="sidebar-toggle-btn d-lg-none" onClick={() => setSidebarOpen(true)}><FaBars /></button>
      <div className={`sidebar-overlay ${sidebarOpen ? 'open' : ''}`} onClick={() => setSidebarOpen(false)}></div>

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo d-flex justify-content-between align-items-center">
          <span>✦ Beautify Hub</span>
          <FaTimes className="d-lg-none" onClick={() => setSidebarOpen(false)} style={{ cursor: 'pointer', color: 'var(--accent-rose)', fontSize: '1.2rem' }} />
        </div>
        <nav className="sidebar-nav d-flex flex-column gap-1">
          {links.map((link, i) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={() => setSidebarOpen(false)}>
              <link.icon className="link-icon" />
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="initials-avatar-sm">A</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>Admin</div>
            <span className="badge-rose" style={{ fontSize: '0.65rem' }}>Admin</span>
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

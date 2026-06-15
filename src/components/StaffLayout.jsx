import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FaChartBar, FaCalendarCheck, FaPlaneDeparture, FaMoneyBillWave, FaUserCircle } from 'react-icons/fa';
import { toast } from 'react-toastify';

const links = [
  { to: '/staff/dashboard', icon: FaChartBar,       label: 'Dashboard'   },
  { to: '/staff/bookings',  icon: FaCalendarCheck,  label: 'My Bookings' },
  { to: '/staff/leave',     icon: FaPlaneDeparture, label: 'Leave Apply' },
  { to: '/staff/salary',    icon: FaMoneyBillWave,  label: 'My Salary'   },
  { to: '/staff/profile',   icon: FaUserCircle,     label: 'My Profile'  },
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
      <button className="sidebar-toggle-btn d-lg-none" onClick={() => setSidebarOpen(true)} style={{ zIndex: 999 }}>☰</button>
      {sidebarOpen && <div className="sidebar-overlay open" onClick={() => setSidebarOpen(false)} style={{ display: 'block', zIndex: 998 }}></div>}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`}>
        <div className="sidebar-logo d-flex justify-content-between align-items-center">
          <span>✦ Staff Panel</span>
          <button className="d-lg-none" onClick={() => setSidebarOpen(false)} style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', fontSize: '1.5rem', fontWeight: 700, padding: '4px 8px', cursor: 'pointer' }}>✕</button>
        </div>
        <nav className="sidebar-nav d-flex flex-column">
          {links.map((link) => (
            <NavLink key={link.to} to={link.to} className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`} onClick={() => setSidebarOpen(false)}>
              <span className="link-icon-wrap"><link.icon /></span>
              <span className="link-label">{link.label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-user">
          <div className="initials-avatar-sm">{getInitials(staffName)}</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#A83258', fontSize: '1rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{staffName}</div>
            <span className="badge-rose" style={{ fontSize: '0.7rem', fontWeight: 700 }}>Staff</span>
          </div>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#C4748A', cursor: 'pointer', padding: 4, fontSize: '0.9rem', fontWeight: 700 }} title="Logout">Logout</button>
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

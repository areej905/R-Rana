import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { FaChartLine, FaShoppingBag, FaMoneyBillWave, FaFileInvoiceDollar, FaFileAlt, FaUserCircle, FaHistory } from 'react-icons/fa';
import { toast } from 'react-toastify';

const links = [
  { to: '/finance/dashboard',       icon: FaChartLine,         label: 'Dashboard'       },
  { to: '/finance/pnl',             icon: FaFileAlt,           label: 'Profit & Loss'   },
  { to: '/finance/orders',          icon: FaShoppingBag,       label: 'Orders'          },
  { to: '/finance/salary',          icon: FaMoneyBillWave,     label: 'Manage Salary'   },
  { to: '/finance/salary-history',  icon: FaHistory,           label: 'Salary History'  },
  { to: '/finance/expenses',        icon: FaFileInvoiceDollar, label: 'Expenses'        },
  { to: '/finance/profile',         icon: FaUserCircle,        label: 'My Profile'      },
];

export default function FinanceLayout() {
  const navigate = useNavigate();
  const name = localStorage.getItem('financeName') || 'Finance';
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleLogout = () => {
    localStorage.removeItem('financeToken');
    localStorage.removeItem('financeName');
    localStorage.removeItem('financeRole');
    navigate('/');
    toast.success('Logged out successfully');
  };

  return (
    <div className="d-flex">
      <button className="sidebar-toggle-btn d-lg-none" onClick={() => setSidebarOpen(true)} style={{ zIndex: 999 }}>☰</button>
      {sidebarOpen && <div className="sidebar-overlay open" onClick={() => setSidebarOpen(false)} style={{ display: 'block', zIndex: 998 }}></div>}

      <aside className={`sidebar ${sidebarOpen ? 'open' : ''}`} style={{ '--sidebar-accent': '#D4A853' }}>
        <div className="sidebar-logo d-flex justify-content-between align-items-center">
          <span style={{ background: 'linear-gradient(135deg,#D4A853,#F0C875)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
            💰 Finance Hub
          </span>
          <button className="d-lg-none" onClick={() => setSidebarOpen(false)} style={{ background: 'none', border: 'none', color: '#D4A853', fontSize: '1.5rem', fontWeight: 700, padding: '4px 8px', cursor: 'pointer' }}>✕</button>
        </div>

        <nav className="sidebar-nav d-flex flex-column">
          {links.map(link => (
            <NavLink key={link.to} to={link.to}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
              onClick={() => setSidebarOpen(false)}
            >
              <span className="link-icon-wrap"><link.icon /></span>
              <span className="link-label">{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-user">
          <div className="initials-avatar-sm" style={{ background: 'rgba(212,168,83,0.15)', color: '#D4A853', border: '1px solid rgba(212,168,83,0.3)' }}>F</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ color: '#D4A853', fontSize: '0.9rem', fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{name}</div>
            <span style={{ fontSize: '0.68rem', fontWeight: 700, color: '#D4A853', background: 'rgba(212,168,83,0.12)', padding: '2px 8px', borderRadius: 6, border: '1px solid rgba(212,168,83,0.25)' }}>Finance</span>
          </div>
          <button onClick={handleLogout} style={{ background: 'none', border: 'none', color: '#D4A853', cursor: 'pointer', padding: 4, fontSize: '0.9rem', fontWeight: 700 }} title="Logout">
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

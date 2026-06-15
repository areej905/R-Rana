import { Navigate } from 'react-router-dom';

export function AdminRoute({ children }) {
  const token = localStorage.getItem('adminToken');
  if (!token) return <Navigate to="/admin/login" replace />;
  return children;
}

export function StaffRoute({ children }) {
  const isLoggedIn = localStorage.getItem('staffLoggedIn') === 'true';
  return isLoggedIn ? children : <Navigate to="/staff/login" replace />;
}

export function FinanceRoute({ children }) {
  const token = localStorage.getItem('financeToken');
  if (!token) return <Navigate to="/finance/login" replace />;
  return children;
}

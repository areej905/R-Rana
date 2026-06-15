import { useEffect, useState } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ToastContainer } from 'react-toastify';
import AOS from 'aos';
import 'aos/dist/aos.css';
import API from './utils/api';
import { setCached } from './utils/dataCache';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CustomCursor from './components/CustomCursor';
import Loader from './components/Loader';
import AdminLayout from './components/AdminLayout';
import StaffLayout from './components/StaffLayout';
import FinanceLayout from './components/FinanceLayout';
import { AdminRoute, StaffRoute, FinanceRoute } from './components/ProtectedRoutes';

import React, { Suspense, lazy } from 'react';

// ── Lazy imported pages (Code Splitting for fast loading) ──────────
const Home = lazy(() => import('./pages/Home'));
const Services = lazy(() => import('./pages/Services'));
const ServiceDetail = lazy(() => import('./pages/ServiceDetail'));
const Deals = lazy(() => import('./pages/Deals'));
const Shop = lazy(() => import('./pages/Shop'));
const TrackOrder = lazy(() => import('./pages/TrackOrder'));
const Booking = lazy(() => import('./pages/Booking'));
const VerifyEmail = lazy(() => import('./pages/VerifyEmail'));
const CustomerConsole = lazy(() => import('./pages/CustomerConsole'));
const AdminLogin = lazy(() => import('./pages/AdminLogin'));
const StaffLogin = lazy(() => import('./pages/StaffLogin'));
const FinanceLogin = lazy(() => import('./pages/FinanceLogin'));
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'));

// Admin pages
const ManageServices = lazy(() => import('./pages/admin/ManageServices'));
const ManageDeals = lazy(() => import('./pages/admin/ManageDeals'));
const ManageBookings = lazy(() => import('./pages/admin/ManageBookings'));
const ManageStaff = lazy(() => import('./pages/admin/ManageStaff'));
const ManageInventory = lazy(() => import('./pages/admin/ManageInventory'));
const ManageOrders = lazy(() => import('./pages/admin/ManageOrders'));
const ManageCustomers = lazy(() => import('./pages/admin/ManageCustomers'));
const ManageReports = lazy(() => import('./pages/admin/Reports'));
const ManagePayments = lazy(() => import('./pages/admin/ManagePayments'));
const PaymentSettingsAdmin = lazy(() => import('./pages/admin/PaymentSettings'));
const ManageSalary = lazy(() => import('./pages/admin/ManageSalary'));
const ManageReviews = lazy(() => import('./pages/admin/ManageReviews'));
const ReceiptHistory = lazy(() => import('./pages/admin/ReceiptHistory'));
const AdminProfile = lazy(() => import('./pages/admin/AdminProfile'));
const ManageFinance = lazy(() => import('./pages/admin/ManageFinance'));
const AdminNotifications = lazy(() => import('./pages/admin/AdminNotifications'));

// Finance pages
const FinanceDashboard = lazy(() => import('./pages/finance/FinanceDashboard'));
const FinancePnL = lazy(() => import('./pages/finance/FinancePnL'));
const FinanceOrders = lazy(() => import('./pages/finance/FinanceOrders'));
const FinanceSalary = lazy(() => import('./pages/finance/FinanceSalary'));
const FinanceSalaryHistory = lazy(() => import('./pages/finance/FinanceSalaryHistory'));
const FinanceExpenses = lazy(() => import('./pages/finance/FinanceExpenses'));
const FinanceProfile = lazy(() => import('./pages/finance/FinanceProfile'));

// Staff pages
const StaffDashboard = lazy(() => import('./pages/staff/StaffDashboard'));
const MyBookings = lazy(() => import('./pages/staff/MyBookings'));
const LeaveApply = lazy(() => import('./pages/staff/LeaveApply'));
const StaffSalary = lazy(() => import('./pages/staff/StaffSalary'));
const StaffProfile = lazy(() => import('./pages/staff/StaffProfile'));

function MobileBottomNav() {
  const { pathname } = useLocation();
  const isAdminOrStaff = pathname.startsWith('/admin') || pathname.startsWith('/staff') || pathname.includes('login') || pathname.includes('verify-email');

  if (isAdminOrStaff) return null;

  return (
    <div className="mobile-bottom-nav">
      <Link to="/" className={`mobile-nav-item ${pathname === '/' ? 'active' : ''}`}><span>Home</span></Link>
      <Link to="/services" className={`mobile-nav-item ${pathname === '/services' ? 'active' : ''}`}><span>Services</span></Link>
      <Link to="/deals" className={`mobile-nav-item ${pathname === '/deals' ? 'active' : ''}`}><span>Deals</span></Link>
      <Link to="/shop" className={`mobile-nav-item ${pathname === '/shop' ? 'active' : ''}`}><span>Shop</span></Link>
      <Link to="/booking" className={`mobile-nav-item ${pathname === '/booking' ? 'active' : ''}`}><span>Book</span></Link>
      <Link to="/my-console" className={`mobile-nav-item ${pathname === '/my-console' ? 'active' : ''}`}><span>Account</span></Link>
    </div>
  );
}

function AnimatedRoutes() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin/') && !location.pathname.includes('login');
  const isStaff = location.pathname.startsWith('/staff/') && !location.pathname.includes('login');
  const isFinance = location.pathname.startsWith('/finance/') && !location.pathname.includes('login');
  const isVerify = location.pathname.includes('verify-email');
  const isBooking = location.pathname === '/booking' || location.pathname.startsWith('/services/') || location.pathname.includes('verify-email');
  const showNavFooter = !isAdmin && !isStaff && !isFinance && !isVerify && !isBooking;

  return (
    <>
      {showNavFooter && <Navbar />}
      <AnimatePresence mode="sync" initial={false}>
        <Suspense fallback={<div style={{height: '100vh', display: 'flex', justifyContent: 'center', alignItems: 'center'}}><div className="spinner-border text-gold"></div></div>}>
          <Routes location={location} key={location.pathname}>
            <Route path="/" element={<Home />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:id" element={<ServiceDetail />} />
            <Route path="/deals" element={<Deals />} />
            <Route path="/shop" element={<Shop />} />
            <Route path="/track-order" element={<TrackOrder />} />
            <Route path="/my-console" element={<CustomerConsole />} />

            <Route path="/booking" element={<Booking />} />
            <Route path="/booking/verify-email" element={<VerifyEmail />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/staff/login" element={<StaffLogin />} />
            <Route path="/finance/login" element={<FinanceLogin />} />

            <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
              <Route path="dashboard" element={<AdminDashboard />} />
              <Route path="services" element={<ManageServices />} />
              <Route path="deals" element={<ManageDeals />} />
              <Route path="bookings" element={<ManageBookings />} />
              <Route path="staff" element={<ManageStaff />} />
              <Route path="inventory" element={<ManageInventory />} />
              <Route path="orders" element={<ManageOrders />} />
              <Route path="customers" element={<ManageCustomers />} />
              <Route path="reports" element={<ManageReports />} />
              <Route path="payments" element={<ManagePayments />} />
              <Route path="payment-settings" element={<PaymentSettingsAdmin />} />
              <Route path="salary" element={<ManageSalary />} />
              <Route path="reviews" element={<ManageReviews />} />
              <Route path="receipts"           element={<ReceiptHistory />} />
              <Route path="finance"            element={<ManageFinance />} />
              <Route path="profile"            element={<AdminProfile />} />
              <Route path="notifications"      element={<AdminNotifications />} />
            </Route>

            <Route path="/staff" element={<StaffRoute><StaffLayout /></StaffRoute>}>
              <Route path="dashboard" element={<StaffDashboard />} />
              <Route path="bookings" element={<MyBookings />} />
              <Route path="leave" element={<LeaveApply />} />
              <Route path="salary" element={<StaffSalary />} />
              <Route path="profile" element={<StaffProfile />} />
            </Route>

            <Route path="/finance" element={<FinanceRoute><FinanceLayout /></FinanceRoute>}>
              <Route path="dashboard" element={<FinanceDashboard />} />
              <Route path="pnl" element={<FinancePnL />} />
              <Route path="orders" element={<FinanceOrders />} />
              <Route path="salary" element={<FinanceSalary />} />
              <Route path="salary-history" element={<FinanceSalaryHistory />} />
              <Route path="expenses" element={<FinanceExpenses />} />
              <Route path="profile" element={<FinanceProfile />} />
            </Route>

            <Route path="*" element={<Home />} />
          </Routes>
        </Suspense>
      </AnimatePresence>
      {showNavFooter && <Footer />}
      <MobileBottomNav />
    </>
  );
}

export default function App() {
  const [loaderDone, setLoaderDone] = useState(false);

  useEffect(() => {
    // ── Session-based auto-logout ───────────────────────────────
    const isActiveSession = sessionStorage.getItem('bhub_session');
    if (!isActiveSession) {
      localStorage.removeItem('customerToken');
      localStorage.removeItem('customerUser');
      sessionStorage.setItem('bhub_session', '1');
    }
    // ────────────────────────────────────────────────────────────

    AOS.init({
      duration: 500,
      easing: 'ease-out-cubic',
      once: true,
      offset: 50
    });

    // ── Global prefetch: runs WHILE loader animation plays ──────
    // Data is cached before loader finishes → instant page render.
    Promise.all([
      API.get('/services'),
      API.get('/deals'),
      API.get('/services/categories/all'),
    ]).then(([sRes, dRes, cRes]) => {
      const svcs  = (sRes.data.data || sRes.data);
      const deals = (dRes.data.data || dRes.data);
      const cats  = (cRes.data.data || cRes.data);

      setCached('servicesCache', svcs);
      setCached('categoriesCache', cats);
      setCached('dealsCache', deals);
      setCached('home_services', svcs.filter(s => s.status === 'active').slice(0, 6));
      setCached('home_deals', deals.filter(d => d.status === 'active').slice(0, 3));
    }).catch(() => {/* silent — pages fetch themselves on miss */ });
  }, []);

  return (
    <BrowserRouter>
      {/* Page loader — slides up and disappears on first visit */}
      <Loader onComplete={() => setLoaderDone(true)} />
      <CustomCursor />
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
      <div>
        <AnimatedRoutes />
      </div>
    </BrowserRouter>
  );
}

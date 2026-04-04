import { useState, useEffect } from 'react';
import { BrowserRouter, Routes, Route, useLocation, Link } from 'react-router-dom';
import { AnimatePresence } from 'framer-motion';
import { ToastContainer } from 'react-toastify';
import AOS from 'aos';
import 'aos/dist/aos.css';
import { FaHome, FaSpa, FaTags, FaCalendarAlt, FaTicketAlt } from 'react-icons/fa';

import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CustomCursor from './components/CustomCursor';
import Loader from './components/Loader';
import AdminLayout from './components/AdminLayout';
import StaffLayout from './components/StaffLayout';
import { AdminRoute, StaffRoute } from './components/ProtectedRoutes';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

function MobileBottomNav() {
  const { pathname } = useLocation();
  const isAdminOrStaff = pathname.startsWith('/admin') || pathname.startsWith('/staff') || pathname.includes('login') || pathname.includes('verify-email');
  
  if (isAdminOrStaff) return null;

  return (
    <div className="mobile-bottom-nav">
      <Link to="/" className={`mobile-nav-item ${pathname === '/' ? 'active' : ''}`}><FaHome /><span>Home</span></Link>
      <Link to="/services" className={`mobile-nav-item ${pathname === '/services' ? 'active' : ''}`}><FaSpa /><span>Services</span></Link>
      <Link to="/deals" className={`mobile-nav-item ${pathname === '/deals' ? 'active' : ''}`}><FaTags /><span>Deals</span></Link>
      <Link to="/vouchers" className={`mobile-nav-item ${pathname === '/vouchers' ? 'active' : ''}`}><FaTicketAlt /><span>Vouchers</span></Link>
      <Link to="/booking" className={`mobile-nav-item ${pathname === '/booking' ? 'active' : ''}`}><FaCalendarAlt /><span>Book</span></Link>
    </div>
  );
}

import Home from './pages/Home';
import Services from './pages/Services';
import ServiceDetail from './pages/ServiceDetail';
import Deals from './pages/Deals';
import Booking from './pages/Booking';
import VerifyEmail from './pages/VerifyEmail';
import AdminLogin from './pages/AdminLogin';
import StaffLogin from './pages/StaffLogin';
import Vouchers from './pages/Vouchers';

import AdminDashboard from './pages/admin/AdminDashboard';
import ManageServices from './pages/admin/ManageServices';
import ManageDeals from './pages/admin/ManageDeals';
import ManageBookings from './pages/admin/ManageBookings';
import ManageStaff from './pages/admin/ManageStaff';
import ManageInventory from './pages/admin/ManageInventory';
import Reports from './pages/admin/Reports';
import ManageVouchers from './pages/admin/ManageVouchers';

import StaffDashboard from './pages/staff/StaffDashboard';
import MyBookings from './pages/staff/MyBookings';
import LeaveApply from './pages/staff/LeaveApply';

function AnimatedRoutes() {
  const location = useLocation();
  const isAdmin = location.pathname.startsWith('/admin/') && !location.pathname.includes('login');
  const isStaff = location.pathname.startsWith('/staff/') && !location.pathname.includes('login');
  const isVerify = location.pathname.includes('verify-email');
  const showNavFooter = !isAdmin && !isStaff && !isVerify;

  return (
    <>
      {showNavFooter && <Navbar />}
      <AnimatePresence mode="wait">
        <Routes location={location} key={location.pathname}>
          <Route path="/" element={<Home />} />
          <Route path="/services" element={<Services />} />
          <Route path="/services/:id" element={<ServiceDetail />} />
          <Route path="/deals" element={<Deals />} />
          <Route path="/vouchers" element={<Vouchers />} />
          <Route path="/booking" element={<Booking />} />
          <Route path="/booking/verify-email" element={<VerifyEmail />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/staff/login" element={<StaffLogin />} />

          <Route path="/admin" element={<AdminRoute><AdminLayout /></AdminRoute>}>
            <Route path="dashboard" element={<AdminDashboard />} />
            <Route path="services" element={<ManageServices />} />
            <Route path="deals" element={<ManageDeals />} />
            <Route path="bookings" element={<ManageBookings />} />
            <Route path="staff" element={<ManageStaff />} />
            <Route path="inventory" element={<ManageInventory />} />
            <Route path="reports" element={<Reports />} />
            <Route path="vouchers" element={<ManageVouchers />} />
          </Route>

          <Route path="/staff" element={<StaffRoute><StaffLayout /></StaffRoute>}>
            <Route path="dashboard" element={<StaffDashboard />} />
            <Route path="bookings" element={<MyBookings />} />
            <Route path="leave" element={<LeaveApply />} />
          </Route>
          
          <Route path="*" element={<Home />} />
        </Routes>
      </AnimatePresence>
      {showNavFooter && <Footer />}
      <MobileBottomNav />
    </>
  );
}

export default function App() {
  const [loading, setLoading] = useState(true);


  useEffect(() => {
    AOS.init({
      duration: 500,
      easing: 'ease-out-cubic',
      once: true,
      offset: 50
    });
  }, []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <CustomCursor />
      <ToastContainer position="top-right" autoClose={3000} theme="dark" />
      {loading && <Loader onComplete={() => setLoading(false)} />}
      <div style={{ opacity: loading ? 0 : 1, transition: 'opacity 0.5s' }}>
        <AnimatedRoutes />
      </div>
    </BrowserRouter>
  );
}

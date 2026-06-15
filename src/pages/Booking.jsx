import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaCheck } from 'react-icons/fa';
import PageTransition from '../components/PageTransition';
import BackButton from '../components/BackButton';
import API from '../utils/api';
import { getCached, setCached, formatDuration } from '../utils/dataCache';
import { getCustomerUser, isCustomerLoggedIn } from '../utils/customerAuth';
import { downloadReceiptPDF } from '../utils/receiptUtils';

const timeSlots = [
  '10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM',
  '1:00 PM', '1:30 PM', '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM',
  '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM', '6:00 PM', '6:30 PM',
  '7:00 PM', '7:30 PM', '8:00 PM'
];
const BOOKING_SEQUENCES = ['Book Your Appointment', 'Your Beauty Awaits', 'Reserve Your Slot'];

export default function Booking() {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedService: preService, selectedSubCategory: preSubCat, selectedSubCategories: preSubCats, allSelectedServices: preAllSelected, totalAmount: preTotalAmount } = location.state || {};

  const [step, setStep] = useState(1);
  const [services, setServices] = useState(() => getCached('bookingServicesCache') || []);
  const [deals, setDeals] = useState(() => getCached('bookingDealsCache') || []);
  const [staffList, setStaffList] = useState([]);
  const [onLeaveStaff, setOnLeaveStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffSlots, setStaffSlots] = useState(null); // {status, freeSlots, busySlots, reason}
  const [slotsLoading, setSlotsLoading] = useState(false);
  const [loading, setLoading] = useState(!getCached('bookingServicesCache') || !getCached('bookingDealsCache'));
  const twRef = useRef(null);

  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedDeals, setSelectedDeals] = useState([]);
  // Subcategory selections: {[serviceId]: subCatObject}
  const [selectedSubCats, setSelectedSubCats] = useState({});

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [staff, setStaff] = useState('');
  const [countryCode, setCountryCode] = useState('+92');
  const customer = getCustomerUser();
  const [details, setDetails] = useState({
    name: customer?.name || '',
    email: customer?.email || '',
    phone: '', notes: ''
  });

  const countryCodes = [
    { code: '+92', flag: '🇵🇰', label: 'Pakistan' },
    { code: '+1', flag: '🇺🇸', label: 'USA' },
    { code: '+44', flag: '🇬🇧', label: 'UK' },
    { code: '+971', flag: '🇦🇪', label: 'UAE' },
    { code: '+966', flag: '🇸🇦', label: 'Saudi Arabia' },
    { code: '+91', flag: '🇮🇳', label: 'India' },
    { code: '+880', flag: '🇧🇩', label: 'Bangladesh' },
    { code: '+93', flag: '🇦🇫', label: 'Afghanistan' },
  ];
  const [payment, setPayment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null); // {bookingId, customerName, date, time, amount}
  const [countdown, setCountdown] = useState(5);


  // Payment proof (for JazzCash / EasyPaisa online methods)
  const [transactionId, setTransactionId] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [proofPreview, setProofPreview] = useState('');
  const [screenshotUrl, setScreenshotUrl] = useState('');
  const [proofPublicId, setProofPublicId] = useState('');
  const [proofUploading, setProofUploading] = useState(false);
  const [proofError, setProofError] = useState('');

  // Salon payment account numbers from admin settings
  const [paySettings, setPaySettings] = useState(null);

  // Smooth cycling typewriter " direct DOM, zero React re-renders
  useEffect(() => {
    if (loading) return;
    const el = twRef.current;
    if (!el) return;
    let seqIdx = 0, charIdx = 0, deleting = false, timer;
    const tick = () => {
      const word = BOOKING_SEQUENCES[seqIdx];
      if (!deleting) {
        el.textContent = word.slice(0, ++charIdx);
        if (charIdx === word.length) {
          timer = setTimeout(() => { deleting = true; tick(); }, 2000);
          return;
        }
      } else {
        el.textContent = word.slice(0, --charIdx);
        if (charIdx === 0) {
          deleting = false;
          seqIdx = (seqIdx + 1) % BOOKING_SEQUENCES.length;
          timer = setTimeout(tick, 350);
          return;
        }
      }
      timer = setTimeout(tick, deleting ? 40 : 80);
    };
    timer = setTimeout(tick, 80);
    return () => clearTimeout(timer);
  }, [loading]);

  useEffect(() => {
    Promise.all([
      API.get('/services').catch(() => ({ data: { data: [] } })),
      API.get('/deals').catch(() => ({ data: { data: [] } }))
    ]).then(([sRes, dRes]) => {
      const s = sRes.data.data || sRes.data || [];
      const d = dRes.data.data || dRes.data || [];
      const sActive = s.filter(x => x.status === 'active');
      const dActive = d.filter(x => x.status === 'active');
      setServices(sActive);
      setDeals(dActive);
      setCached('bookingServicesCache', sActive);
      setCached('bookingDealsCache', dActive);
      // Pre-select from navigation state
      if (preService?._id) {
        setSelectedServices([preService._id]);
        if (preAllSelected?.length > 0) {
          setSelectedSubCats({ [preService._id]: preAllSelected[0], _multi: preAllSelected, _serviceId: preService._id });
        } else if (preSubCats?.length > 0) {
          setSelectedSubCats({ [preService._id]: preSubCats[0], _multi: preSubCats, _serviceId: preService._id });
        } else if (preSubCat?._id) {
          setSelectedSubCats({ [preService._id]: preSubCat });
        }
      }
    }).finally(() => setLoading(false));
  }, []);

  // Fetch available staff whenever BOTH date AND time are selected
  useEffect(() => {
    if (!date) {
      setStaffList([]);
      setOnLeaveStaff([]);
      return;
    }
    setStaffLoading(true);
    // Staff selection preserved — only reload availability
    API.get(`/staff/available?date=${date}&time=${encodeURIComponent(time || '10:00 AM')}`)
      .then(res => {
        setStaffList(res.data.data || []);
        setOnLeaveStaff(res.data.onLeaveStaff || []);
      })
      .catch(() => { setStaffList([]); setOnLeaveStaff([]); })
      .finally(() => setStaffLoading(false));
  }, [date, time]);

  // Fetch staff-specific slot availability when staff is selected + date known
  useEffect(() => {
    if (!staff || !date) { setStaffSlots(null); return; }
    // Find staffId from staffList
    const found = staffList.find(s => s.name === staff);
    if (!found?._id) { setStaffSlots(null); return; }
    setSlotsLoading(true);
    API.get(`/staff/slots?staffId=${found._id}&date=${date}`)
      .then(res => setStaffSlots(res.data))
      .catch(() => setStaffSlots(null))
      .finally(() => setSlotsLoading(false));
  }, [staff, date]);

  // Fetch admin-configured payment account numbers once
  useEffect(() => {
    API.get('/payment-settings')
      .then(res => setPaySettings(res.data.data))
      .catch(() => { }); // fail silently " numbers just won't show
  }, []);

  // When payment method changes away from online, clear proof state
  useEffect(() => {
    const isOnline = payment === 'JazzCash' || payment === 'EasyPaisa';
    if (!isOnline) {
      setTransactionId('');
      setProofFile(null);
      setProofPreview('');
      setScreenshotUrl('');
      setProofPublicId('');
      setProofError('');
    }
  }, [payment]);

  const handleProofFileChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setProofFile(file);
    setProofPreview(URL.createObjectURL(file));
    setProofError('');
    setScreenshotUrl('');
    setProofPublicId('');

    // Immediately upload to server Cloudinary
    setProofUploading(true);
    try {
      const formData = new FormData();
      formData.append('proof', file);
      const res = await API.post('/payments/upload-proof', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      setScreenshotUrl(res.data.data.url);
      setProofPublicId(res.data.data.publicId);
    } catch (err) {
      const msg = err.response?.data?.message || 'Upload failed. Please try again.';
      setProofError(msg);
      setProofFile(null);
      setProofPreview('');
    } finally {
      setProofUploading(false);
    }
  };

  const toggleService = (id) => setSelectedServices(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  const toggleDeal = (id) => setSelectedDeals(prev => prev.includes(id) ? prev.filter(d => d !== id) : [...prev, id]);

  const selectSubCat = (serviceId, subCat) => {
    setSelectedSubCats(prev => ({
      ...prev,
      [serviceId]: prev[serviceId]?._id === subCat._id ? null : subCat
    }));
  };

  const calculateSubtotal = () => {
    let sum = 0;

    // Add multi-subcategory pre-selections
    if (selectedSubCats._multi && selectedSubCats._serviceId) {
      sum += selectedSubCats._multi.reduce((acc, s) => acc + (s.price || 0), 0);
    }

    // Add services
    selectedServices.forEach(id => {
      // Skip if already computed via _multi
      if (selectedSubCats._serviceId === id && selectedSubCats._multi?.length > 0) return;

      const sub = selectedSubCats[id];
      if (sub) {
        sum += (sub.price || 0);
      } else {
        const s = services.find(sv => sv._id === id);
        if (s) sum += Math.round(s.price * (1 - (s.discount || 0) / 100));
      }
    });

    // Add deals
    selectedDeals.forEach(dealId => {
      const d = deals.find(x => x._id === dealId);
      if (d) sum += d.dealPrice;
    });

    return sum;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    return Math.max(0, subtotal);
  };

  const subtotalAmount = calculateSubtotal();
  const totalAmount = calculateTotal();


  const isOnlinePayment = payment === 'JazzCash' || payment === 'EasyPaisa' || payment === 'Bank Transfer';
  const proofReady = isOnlinePayment ? (screenshotUrl && transactionId.trim()) : true;

  const nextStep = () => {
    if (step === 1 && selectedServices.length === 0 && selectedDeals.length === 0) return toast.warn('Select at least one service or deal');
    if (step === 2 && (!date || !time)) return toast.warn('Select date and time');
    // ── Login gate: must be logged in before entering personal details ──
    if (step === 2 && !isCustomerLoggedIn()) {
      toast.warn('Please login with Google first to continue booking! 🔐', { autoClose: 3500 });
      navigate('/my-console');
      return;
    }
    if (step === 3) {
      if (!details.name || !details.email || !details.phone) return toast.warn('Fill all required fields');
      if (details.phone.length !== 11) return toast.warn('Phone number can not be empty');
    }
    if (step === 4 && !payment) return toast.warn('Select a payment method');
    if (step === 4 && isOnlinePayment && !transactionId.trim()) return toast.warn('Please enter your Transaction ID');
    if (step === 4 && isOnlinePayment && !screenshotUrl) return toast.warn('Please upload your payment screenshot first');
    if (step < 5) setStep(step + 1);
  };

  // Auto-redirect countdown after booking success
  useEffect(() => {
    if (!bookingSuccess) return;
    setCountdown(5);
    const interval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          clearInterval(interval);
          navigate('/');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [bookingSuccess]);

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const payload = {
        customerName: details.name,
        phone: `${countryCode}${details.phone}`,
        email: details.email,
        selectedServices: selectedServices,
        dealsApplied: selectedDeals.length > 0 ? selectedDeals : [],

        bookingDate: date,
        timeSlot: time,
        preferredStaffName: staff || '',
        allergicNotes: details.notes || '',
        paymentMethod: payment,
        totalAmount: calculateTotal(),
        screenshotUrl: screenshotUrl || '',
        transactionId: transactionId || '',
        proofPublicId: proofPublicId || '',
      };

      const res = await API.post('/bookings', payload);
      const bookingDataRes = res.data.data || res.data;
      const bookingId = bookingDataRes.bookingId || bookingDataRes._id;

      // Save to localStorage for auto-fill in Track Order
      localStorage.setItem('recentTrackId', bookingId);

      // Auto-download receipt
      try {
        downloadReceiptPDF({
          id: bookingId,
          type: 'booking',
          customerName: details.name,
          phone: details.phone,
          paymentMethod: payment,
          totalAmount: calculateTotal(),
          date: new Date().toISOString(),
          items: selectedServices.map(s => ({ name: s.name, price: s.price, quantity: 1 })),
        });
      } catch (err) { /* silent */ }

      // Show success popup " no more verify-email redirect
      setBookingSuccess({
        bookingId,
        customerName: details.name,
        date,
        time,
        amount: calculateTotal(),
        paymentMethod: payment,
      });
    } catch (err) {
      toast.error('Booking failed. Please try again.');
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const steps = ['Services', 'Date & Time', 'Details', 'Payment', 'Confirm'];

  if (loading) return (
    <PageTransition>
      <BackButton />
      <div className="d-flex justify-content-center align-items-center" style={{ minHeight: '80vh' }}>
        <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
      </div>
    </PageTransition>
  );

  //  Success Popup Overlay 
  if (bookingSuccess) {
    return (
      <div style={{
        position: 'fixed', inset: 0, zIndex: 9999,
        background: 'rgba(10, 4, 14, 0.92)',
        backdropFilter: 'blur(12px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        padding: 20,
        animation: 'fadeInOverlay 0.4s ease',
      }}>
        <style>{`
 @keyframes fadeInOverlay {from {opacity: 0} to {opacity: 1}}
 @keyframes slideUpCard {from {opacity: 0; transform: translateY(40px) scale(0.96)} to {opacity: 1; transform: translateY(0) scale(1)}}
 @keyframes pulseBadge {0%,100% {opacity: 1} 50% {opacity: 0.6}}
 @keyframes checkPop {0% {transform: scale(0)} 70% {transform: scale(1.25)} 100% {transform: scale(1)}}
 @keyframes countdownShrink {from {width: 100%} to {width: 0%}}
 `}</style>
        <div style={{
          background: 'linear-gradient(145deg, #1a0a20, #120818)',
          border: '1px solid rgba(232,160,180,0.25)',
          borderRadius: 28,
          padding: '40px 32px',
          maxWidth: 480,
          width: '100%',
          textAlign: 'center',
          boxShadow: '0 0 80px rgba(232,160,180,0.12), 0 24px 60px rgba(0,0,0,0.6)',
          animation: 'slideUpCard 0.5s cubic-bezier(0.34,1.56,0.64,1) forwards',
        }}>
          {/* Check icon */}
          <div style={{
            width: 80, height: 80, borderRadius: '50%',
            background: 'linear-gradient(135deg, rgba(102,187,106,0.15), rgba(102,187,106,0.05))',
            border: '2px solid rgba(102,187,106,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            margin: '0 auto 20px',
            animation: 'checkPop 0.6s 0.2s cubic-bezier(0.34,1.56,0.64,1) both',
            fontSize: 36,
          }}></div>

          <h2 style={{
            fontFamily: 'var(--font-heading)',
            color: '#FAF0F5',
            fontSize: '1.7rem',
            marginBottom: 8,
            lineHeight: 1.2,
          }}>Booking Placed!</h2>

          <div style={{
            display: 'inline-block',
            background: 'rgba(255,183,77,0.12)',
            color: '#FFB74D',
            padding: '5px 18px',
            borderRadius: 20,
            fontSize: '0.78rem',
            fontWeight: 700,
            letterSpacing: 1.5,
            border: '1px solid rgba(255,183,77,0.25)',
            animation: 'pulseBadge 2s infinite',
            marginBottom: 24,
          }}>... PENDING " Admin Approval Awaited</div>

          {/* Booking details */}
          <div style={{
            background: 'rgba(255,255,255,0.03)',
            border: '1px solid rgba(232,160,180,0.12)',
            borderRadius: 16,
            padding: '16px 20px',
            marginBottom: 20,
            textAlign: 'left',
          }}>
            {[
              [' Booking ID', bookingSuccess.bookingId],
              [' Customer', bookingSuccess.customerName],
              [' Date', `${bookingSuccess.date} at ${bookingSuccess.time}`],
              [' Payment', bookingSuccess.paymentMethod],
              [' Amount', `Rs. ${(bookingSuccess.amount || 0).toLocaleString()}`],
            ].map(([label, val]) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(232,160,180,0.06)' }}>
                <span style={{ color: '#8B6070', fontSize: '0.82rem' }}>{label}</span>
                <span style={{ color: '#FAF0F5', fontWeight: 600, fontSize: '0.85rem', textAlign: 'right', maxWidth: '55%' }}>{val}</span>
              </div>
            ))}
          </div>

          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginBottom: 20, lineHeight: 1.6 }}>
            Apka order pending mein hai. Admin approve karne ke baad aapko
            {bookingSuccess.paymentMethod !== 'Cash' ? '' : ''} email par notification milegi.
          </p>

          {/* Countdown bar */}
          <div style={{ marginBottom: 16 }}>
            <div style={{ fontSize: '0.78rem', color: '#8B6070', marginBottom: 8 }}>
              Homepage par {countdown} second mein redirect ho raha hai...
            </div>
            <div style={{ height: 3, background: 'rgba(232,160,180,0.1)', borderRadius: 10, overflow: 'hidden' }}>
              <div style={{
                height: '100%',
                background: 'linear-gradient(90deg, var(--accent-rose), #D4A853)',
                borderRadius: 10,
                animation: 'countdownShrink 5s linear forwards',
              }} />
            </div>
          </div>

          <button
            onClick={() => navigate('/')}
            style={{
              width: '100%',
              background: 'linear-gradient(135deg, var(--accent-rose), #C45C7A)',
              border: 'none',
              borderRadius: 14,
              padding: '14px 24px',
              color: '#fff',
              fontWeight: 700,
              fontSize: '0.95rem',
              cursor: 'pointer',
              letterSpacing: 0.5,
            }}
          > Homepage</button>
        </div>
      </div>
    );
  }

  return (
    <PageTransition>
      <BackButton />
      <div className="page-hero">
        <div className="container">
          <h1 className="gradient-heading" style={{ minHeight: '60px' }}><span ref={twRef}></span><span style={{ borderRight: '3px solid var(--accent-gold)', animation: 'blink 1s infinite' }}></span></h1>
          <p style={{ color: 'var(--text-secondary)' }} data-aos="fade-up" data-aos-delay="100">Reserve your premium beauty experience</p>
          <div className="gold-divider" />
        </div>
        <style>{`@keyframes blink {50% {border-color: transparent}}`}</style>
      </div>
      <section style={{ padding: '60px 0 100px', background: 'var(--gradient-bg)' }}>
        <div className="container" style={{ maxWidth: 900 }}>
          <div className="progress-bar-custom mb-5" data-aos="fade-up">
            {steps.map((s, i) => (
              <div key={i} className={`progress-step ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'completed' : ''}`}>
                <div className="step-number">{step > i + 1 ? '' : i + 1}</div>
                <div className="step-label">{s}</div>
              </div>
            ))}
          </div>
          <div className="glass-card p-4 p-md-5" data-aos="fade-up">
            {step === 1 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }}>Select Services</h3>

                {/* Pre-selected services from ServiceDetail " shown at top */}
                {selectedSubCats._multi?.length > 0 && (
                  <div style={{ marginBottom: 28, background: 'rgba(232,160,180,0.04)', borderRadius: 14, padding: 16, border: '1px solid rgba(232,160,180,0.2)' }}>
                    <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--accent-rose)', fontFamily: '"DM Sans", sans-serif', marginBottom: 12 }}>
                      Pre-selected from Service Detail
                    </div>
                    {selectedSubCats._multi.map(s => (
                      <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: 'rgba(232,160,180,0.06)', borderRadius: 10, marginBottom: 8, border: '1px solid rgba(232,160,180,0.15)' }}>
                        <div>
                          <div style={{ color: '#FAF0F5', fontWeight: 600, fontFamily: '"DM Sans", sans-serif' }}>{s.name}</div>
                          {s.duration && <div style={{ color: '#8B6070', fontSize: 12, fontFamily: '"DM Sans", sans-serif' }}>⏱ {formatDuration(s.duration)}</div>}
                        </div>
                        <div style={{ color: '#D4A853', fontWeight: 700, fontFamily: '"DM Sans", sans-serif' }}>Rs. {s.price}</div>
                      </div>
                    ))}
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid rgba(232,160,180,0.12)', marginTop: 4 }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Subtotal</span>
                      <span style={{ color: '#D4A853', fontWeight: 700, fontSize: 16 }}>Rs. {selectedSubCats._multi.reduce((acc, x) => acc + (x.price || 0), 0).toLocaleString()}</span>
                    </div>
                  </div>
                )}

                <div className="row g-3">
                  {services.map((service, i) => (
                    <div key={service._id} className="col-md-6" data-aos="fade-up" data-aos-delay={i * 50}>
                      <div onClick={() => toggleService(service._id)} style={{ background: selectedServices.includes(service._id) ? 'rgba(232,160,180,0.08)' : 'var(--glass-bg)', border: `2px solid ${selectedServices.includes(service._id) ? 'var(--accent-rose)' : 'var(--glass-border)'}`, borderRadius: 16, padding: 16, cursor: 'pointer', transition: 'all 0.3s', display: 'flex', gap: 14, alignItems: 'center' }}>
                        {service.imageUrl ? (
                          <img src={service.imageUrl} alt={service.name} style={{ width: 60, height: 60, borderRadius: 12, objectFit: 'cover' }} />
                        ) : (
                          <div style={{ width: 60, height: 60, borderRadius: 12, background: 'rgba(232,160,180,0.1)', border: '1px solid rgba(232,160,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}></div>
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{service.name}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>⏱ {formatDuration(service.duration)}</div>
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--accent-rose)' }}>Rs. {Math.round(service.price * (1 - (service.discount || 0) / 100))}</div>
                        {selectedServices.includes(service._id) && <FaCheck style={{ color: 'var(--accent-rose)', flexShrink: 0 }} />}
                      </div>

                      {/* Subcategory picker " shown when service is selected and has subcategories */}
                      {selectedServices.includes(service._id) && service.subCategories?.length > 0 && (
                        <div style={{ marginTop: 8, paddingLeft: 8 }}>
                          <div style={{ fontSize: 12, color: 'var(--accent-rose)', fontFamily: '"DM Sans", sans-serif', letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Choose option:</div>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                            {service.subCategories.map(sub => (
                              <div key={sub._id} onClick={() => selectSubCat(service._id, sub)}
                                style={{ display: 'flex', alignItems: 'center', gap: 12, background: selectedSubCats[service._id]?._id === sub._id ? 'rgba(232,160,180,0.12)' : 'rgba(255,255,255,0.02)', border: `1px solid ${selectedSubCats[service._id]?._id === sub._id ? 'var(--accent-rose)' : 'rgba(232,160,180,0.15)'}`, borderRadius: 12, padding: '10px 14px', cursor: 'pointer', transition: 'all 0.25s' }}
                              >
                                {sub.imageUrl && <img src={sub.imageUrl} alt={sub.name} style={{ width: 42, height: 42, borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />}
                                <div style={{ flex: 1 }}>
                                  <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{sub.name}</div>
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>⏱ {formatDuration(sub.duration)}</div>
                                </div>
                                <div style={{ fontWeight: 700, color: '#D4A853', fontSize: 14 }}>Rs. {sub.price}</div>
                                {selectedSubCats[service._id]?._id === sub._id && <FaCheck style={{ color: 'var(--accent-rose)', flexShrink: 0, fontSize: 12 }} />}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                  {services.length === 0 && <div className="text-muted text-center py-4 w-100">No services available</div>}
                </div>

                <h3 className="gradient-heading-sm" style={{ marginBottom: 24, marginTop: 40 }}>Select a Package Deal (Optional)</h3>
                <div className="row g-3">
                  {deals.map((deal, i) => (
                    <div key={deal._id} className="col-md-6" data-aos="fade-up" data-aos-delay={i * 50}>
                      <div onClick={() => toggleDeal(deal._id)} style={{ background: selectedDeals.includes(deal._id) ? 'rgba(232,160,180,0.08)' : 'var(--glass-bg)', border: `2px solid ${selectedDeals.includes(deal._id) ? 'var(--accent-rose)' : 'var(--glass-border)'}`, borderRadius: 16, padding: 16, cursor: 'pointer', transition: 'all 0.3s', display: 'flex', gap: 14, alignItems: 'center' }}>
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '1rem', color: 'var(--text-primary)' }}>{deal.title}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: 4 }}>
                            {deal.services?.slice(0, 3).map(s => s.name || s).join(', ')}{deal.services?.length > 3 ? '...' : ''}
                          </div>
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--accent-rose)', fontSize: '1.1rem' }}>Rs. {deal.dealPrice}</div>
                      </div>
                    </div>
                  ))}
                  {deals.length === 0 && <div className="text-muted text-center py-4 w-100">No deals available</div>}
                </div>

                {(selectedServices.length > 0 || selectedDeals.length > 0) && (
                  <div className="mt-4 p-3" style={{ background: 'rgba(232,160,180,0.06)', borderRadius: 12, border: '1px solid var(--glass-border)' }}>
                    <strong style={{ color: 'var(--text-secondary)' }}>Total: </strong><span style={{ color: 'var(--accent-rose)', fontSize: '1.2rem', fontWeight: 700 }}>Rs. {totalAmount.toLocaleString()}</span>
                  </div>
                )}
              </div>
            )}
            {step === 2 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }} data-aos="fade-right">Choose Date &amp; Time</h3>
                <div className="row g-4">

                  {/* Date */}
                  <div className="col-md-6" data-aos="fade-up">
                    <label className="form-label-gold">Preferred Date</label>
                    <input type="date" className="form-control form-control-dark"
                      value={date} onChange={e => setDate(e.target.value)}
                      min={new Date().toISOString().split('T')[0]} />
                  </div>

                  {/* Staff Picker */}
                  <div className="col-12" data-aos="fade-up" data-aos-delay="80">
                    <label className="form-label-gold" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      Preferred Staff
                      <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>(Optional)</span>
                      {staffLoading && (
                        <span style={{ fontSize: 11, color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span className="spinner-border spinner-border-sm" style={{ width: 10, height: 10, borderWidth: 2 }} />
                          Checking...
                        </span>
                      )}
                    </label>

                    {!date ? (
                      <div style={{ background: 'rgba(232,160,180,0.04)', border: '1px dashed rgba(232,160,180,0.25)', borderRadius: 12, padding: '14px 18px', color: 'var(--text-muted)', fontSize: 13 }}>
                        Select a date first to see available staff
                      </div>
                    ) : staffLoading ? (
                      <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 12, padding: '14px 18px', color: 'var(--text-muted)', fontSize: 13 }}>
                        Loading staff...
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {/* Any staff option */}
                        <div onClick={() => { setStaff(''); setStaffSlots(null); }}
                          style={{
                            display: 'flex', alignItems: 'center', gap: 12,
                            background: staff === '' ? 'rgba(232,160,180,0.1)' : 'rgba(255,255,255,0.02)',
                            border: `1.5px solid ${staff === '' ? 'var(--accent-rose)' : 'var(--glass-border)'}`,
                            borderRadius: 12, padding: '12px 16px', cursor: 'pointer', transition: 'all 0.25s'
                          }}>
                          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(232,160,180,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>A</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>Any Available Staff</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>We'll assign the best available</div>
                          </div>
                          {staff === '' && <FaCheck style={{ color: 'var(--accent-rose)', fontSize: 14 }} />}
                        </div>

                        {/* Available staff */}
                        {staffList.map(s => (
                          <div key={s._id} onClick={() => setStaff(s.name)}
                            style={{
                              display: 'flex', alignItems: 'center', gap: 12,
                              background: staff === s.name ? 'rgba(232,160,180,0.1)' : 'rgba(255,255,255,0.02)',
                              border: `1.5px solid ${staff === s.name ? 'var(--accent-rose)' : 'var(--glass-border)'}`,
                              borderRadius: 12, padding: '12px 16px', cursor: 'pointer', transition: 'all 0.25s'
                            }}>
                            <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(232,160,180,0.3), rgba(212,168,83,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: 'var(--accent-rose)' }}>
                              {s.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{s.name}</div>
                              {s.skills?.length > 0 && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.skills.slice(0, 3).join(' - ')}</div>}
                            </div>
                            <span style={{ fontSize: 11, color: '#66BB6A', background: 'rgba(102,187,106,0.1)', padding: '2px 8px', borderRadius: 8, fontWeight: 700 }}>Free</span>
                            {staff === s.name && <FaCheck style={{ color: 'var(--accent-rose)', fontSize: 14 }} />}
                          </div>
                        ))}

                        {/* On Leave staff */}
                        {onLeaveStaff.map(s => (
                          <div key={s._id} style={{ display: 'flex', alignItems: 'center', gap: 12, background: 'rgba(239,83,80,0.05)', border: '1.5px solid rgba(239,83,80,0.3)', borderRadius: 12, padding: '12px 16px', opacity: 0.75, cursor: 'not-allowed' }}>
                            <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(239,83,80,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: '#EF5350' }}>
                              {s.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, color: 'rgba(239,83,80,0.85)' }}>{s.name}</div>
                              <div style={{ fontSize: 11, color: '#EF5350', marginTop: 2 }}>
                                On Leave: {new Date(s.leaveFrom).toDateString()} to {new Date(s.leaveTo).toDateString()}
                              </div>
                            </div>
                            <span style={{ fontSize: 11, color: '#EF5350', background: 'rgba(239,83,80,0.15)', padding: '3px 10px', borderRadius: 8, fontWeight: 800 }}>ON LEAVE</span>
                          </div>
                        ))}

                        {staffList.length === 0 && onLeaveStaff.length === 0 && date && (
                          <div style={{ background: 'rgba(255,183,77,0.06)', border: '1px solid rgba(255,183,77,0.2)', borderRadius: 12, padding: '14px 18px' }}>
                            <div style={{ color: '#FFB74D', fontSize: 13, fontWeight: 600 }}>! No staff available on this date</div>
                            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>Try selecting a different date.</div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Staff status banner */}
                  {staff && date && (
                    <div className="col-12" data-aos="fade-up">
                      {slotsLoading ? (
                        <div style={{ padding: '12px 16px', borderRadius: 12, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--glass-border)', fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                          <span className="spinner-border spinner-border-sm" style={{ width: 12, height: 12, borderWidth: 2 }} />
                          Checking {staff}'s availability...
                        </div>
                      ) : staffSlots?.status === 'off' ? (
                        <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(239,83,80,0.06)', border: '1px solid rgba(239,83,80,0.25)' }}>
                          <div style={{ color: '#EF5350', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{staff} is off on this day</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>{staffSlots.reason} - Please choose another staff or a different date.</div>
                        </div>
                      ) : staffSlots?.status === 'leave' ? (
                        <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(239,83,80,0.06)', border: '1px solid rgba(239,83,80,0.25)' }}>
                          <div style={{ color: '#EF5350', fontWeight: 700, fontSize: 13, marginBottom: 4 }}>{staff} is on approved leave</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>Leave ends: {staffSlots.leaveTo ? new Date(staffSlots.leaveTo).toDateString() : '-'}. Please choose another staff or date.</div>
                        </div>
                      ) : staffSlots?.status === 'available' && staffSlots?.busySlots?.length > 0 ? (
                        <div style={{ padding: '14px 16px', borderRadius: 12, background: 'rgba(102,187,106,0.04)', border: '1px solid rgba(102,187,106,0.2)' }}>
                          <div style={{ color: '#66BB6A', fontWeight: 700, fontSize: 13, marginBottom: 6 }}>{staff}'s schedule for {new Date(date).toDateString()}</div>
                          <div style={{ display: 'flex', gap: 16, fontSize: 12, flexWrap: 'wrap' }}>
                            <span style={{ color: '#66BB6A' }}>{staffSlots.freeSlots?.length || 0} slots free</span>
                            <span style={{ color: '#EF5350' }}>{staffSlots.busySlots?.length || 0} slots busy</span>
                            {staffSlots.breakSlots?.length > 0 && (
                              <span style={{ color: '#FFB74D' }}>{staffSlots.breakSlots.length} break slots</span>
                            )}
                          </div>
                        </div>
                      ) : staffSlots?.status === 'available' ? (
                        <div style={{ padding: '12px 16px', borderRadius: 12, background: 'rgba(102,187,106,0.06)', border: '1px solid rgba(102,187,106,0.25)' }}>
                          <div style={{ color: '#66BB6A', fontWeight: 700, fontSize: 13 }}>
                            {staff} is fully free on {new Date(date).toDateString()}
                            {staffSlots.breakSlots?.length > 0 && (
                              <span style={{ color: '#FFB74D', fontWeight: 400, fontSize: 11, marginLeft: 8 }}>
                                ({staffSlots.breakSlots.length} break slots excluded)
                              </span>
                            )}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  )}

                  {/* Time Slots */}
                  <div className="col-12" data-aos="fade-up" data-aos-delay="100">
                    <label className="form-label-gold" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      Available Time Slots
                      {staff && staffSlots?.status === 'available' && (
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>
                          <span style={{ color: '#66BB6A' }}>Green</span> = Free for {staff} &nbsp;
                          <span style={{ color: '#EF5350' }}>Red</span> = Already booked
                        </span>
                      )}
                    </label>
                    <div className="d-flex flex-wrap gap-2">
                      {(staff && staffSlots?.status === 'available' && staffSlots?.workingHoursSlots
                        ? staffSlots.workingHoursSlots  // already break-free from backend
                        : timeSlots
                      ).map((slot, i) => {
                        const isBusy = staff && staffSlots?.status === 'available' && staffSlots?.busySlots?.includes(slot);
                        const isFree = staff && staffSlots?.status === 'available' && staffSlots?.freeSlots?.includes(slot);
                        const isSelected = time === slot;
                        return (
                          <button key={slot} disabled={isBusy}
                            onClick={() => !isBusy && setTime(slot)}
                            style={{
                              padding: '8px 16px', borderRadius: 10, fontSize: '0.82rem', fontWeight: 600,
                              cursor: isBusy ? 'not-allowed' : 'pointer',
                              transition: 'all 0.2s',
                              animation: `fadeInRight 0.4s ${i * 0.05}s both`,
                              background: isSelected
                                ? 'linear-gradient(135deg, var(--accent-rose), #C45C7A)'
                                : isBusy
                                  ? 'rgba(239,83,80,0.18)'
                                  : isFree
                                    ? 'rgba(102,187,106,0.12)'
                                    : 'rgba(255,255,255,0.04)',
                              border: isSelected
                                ? '2px solid var(--accent-rose)'
                                : isBusy
                                  ? '2px solid rgba(239,83,80,0.7)'
                                  : isFree
                                    ? '2px solid rgba(102,187,106,0.55)'
                                    : '1px solid var(--glass-border)',
                              color: isSelected ? '#fff' : isBusy ? '#EF5350' : isFree ? '#66BB6A' : 'var(--text-secondary)',
                              opacity: isBusy ? 0.85 : 1,
                              textDecoration: isBusy ? 'line-through' : 'none',
                            }}>
                            {slot}
                            {isBusy && <span style={{ display: 'block', fontSize: 9, fontWeight: 800, color: '#EF5350', letterSpacing: 0.5, marginTop: 2 }}>BUSY</span>}
                            {isFree && !isSelected && <span style={{ display: 'block', fontSize: 9, color: '#66BB6A', fontWeight: 700, marginTop: 2 }}>FREE</span>}
                          </button>
                        );
                      })}
                    </div>

                    {/* Suggestion when selected slot is busy */}
                    {staff && staffSlots?.status === 'available' && staffSlots?.busySlots?.includes(time) && (
                      staffSlots?.freeSlots?.length > 0 ? (
                        <div style={{ marginTop: 12, padding: '12px 16px', borderRadius: 12, background: 'rgba(212,168,83,0.06)', border: '1px solid rgba(212,168,83,0.25)' }}>
                          <div style={{ color: 'var(--accent-gold)', fontSize: 12, fontWeight: 700, marginBottom: 8 }}>
                            {staff} is busy at {time}. Here are free slots for {new Date(date).toDateString()}:
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {staffSlots.freeSlots.map(s => (
                              <button key={s} onClick={() => setTime(s)}
                                style={{
                                  padding: '5px 12px', borderRadius: 8, fontSize: 12, fontWeight: 700, cursor: 'pointer',
                                  background: 'rgba(102,187,106,0.15)', border: '1.5px solid rgba(102,187,106,0.5)',
                                  color: '#66BB6A', transition: 'all 0.2s'
                                }}>
                                {s}
                              </button>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div style={{ marginTop: 12, padding: '14px 16px', borderRadius: 12, background: 'rgba(239,83,80,0.05)', border: '1px solid rgba(239,83,80,0.25)' }}>
                          <div style={{ color: '#EF5350', fontSize: 13, fontWeight: 700, marginBottom: 8 }}>{staff} is fully booked on {new Date(date).toDateString()}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: 12, marginBottom: 12 }}>All time slots are taken. Try:</div>
                          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
                            <button onClick={() => { const nd = new Date(date); nd.setDate(nd.getDate() + 1); setDate(nd.toISOString().split('T')[0]); setTime(''); }}
                              style={{
                                padding: '8px 16px', borderRadius: 10, fontWeight: 700, fontSize: '0.82rem',
                                background: 'rgba(100,181,246,0.12)', border: '1.5px solid rgba(100,181,246,0.4)', color: '#64B5F6', cursor: 'pointer'
                              }}>
                              Next Day ({new Date(new Date(date).getTime() + 86400000).toDateString()})
                            </button>
                            <button onClick={() => { setStaff(''); setStaffSlots(null); }}
                              style={{
                                padding: '8px 16px', borderRadius: 10, fontWeight: 700, fontSize: '0.82rem',
                                background: 'rgba(232,160,180,0.1)', border: '1.5px solid var(--accent-rose)', color: 'var(--accent-rose)', cursor: 'pointer'
                              }}>
                              Any Available Staff
                            </button>
                          </div>
                        </div>
                      )
                    )}
                  </div>
                </div>
                <style>{`@keyframes fadeInRight {from {opacity: 0; transform: translateX(-20px);} to {opacity: 1; transform: translateX(0);}}`}</style>
              </div>
            )}

            {step === 3 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }} data-aos="fade-right">Your Details</h3>
                <div className="row g-3">
                  <div className="col-md-6" data-aos="fade-up" data-aos-delay="0"><label className="form-label-gold">Full Name *</label><input className="form-control form-control-dark" value={details.name} onChange={e => setDetails({ ...details, name: e.target.value })} /></div>
                  <div className="col-md-6" data-aos="fade-up" data-aos-delay="100"><label className="form-label-gold">Email *</label><input type="email" className="form-control form-control-dark" value={details.email} onChange={e => setDetails({ ...details, email: e.target.value })} /></div>
                  <div className="col-md-6" data-aos="fade-up" data-aos-delay="200">
                    <label className="form-label-gold">Phone *</label>
                    <div className="input-group">
                      <select className="form-select form-select-dark" style={{ maxWidth: 110, fontSize: '0.85rem' }} value={countryCode} onChange={e => setCountryCode(e.target.value)}>
                        {countryCodes.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
                      </select>
                      <input className="form-control form-control-dark" placeholder="11 digits (e.g. 03001234567)" value={details.phone} onChange={e => {
                        let val = e.target.value.replace(/\D/g, '');
                        if (val.length <= 11) setDetails({ ...details, phone: val });
                      }} />
                    </div>
                  </div>
                  <div className="col-12" data-aos="fade-up" data-aos-delay="300"><label className="form-label-gold">Special Notes</label><textarea className="form-control form-control-dark" rows={3} value={details.notes} onChange={e => setDetails({ ...details, notes: e.target.value })} /></div>
                </div>
              </div>
            )}
            {step === 4 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }}>Payment Method</h3>
                <div className="row g-4">
                  {['JazzCash', 'EasyPaisa', 'Bank Transfer', 'Cash'].map(method => (
                    <div key={method} className="col-md-4" data-aos="fade-up">
                      <div className={`payment-card ${payment === method ? 'selected' : ''}`} onClick={() => setPayment(method)}>
                        <div className="payment-icon" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32 }}>
                          {method === 'JazzCash' ? (
                            <img src="/jazzcash.png" alt="JazzCash"
                              style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10 }}
                              onError={e => { e.target.style.display = 'none'; e.target.insertAdjacentText('afterend', ''); }} />
                          ) : method === 'EasyPaisa' ? (
                            <img src="/easypaisa.png" alt="EasyPaisa"
                              style={{ width: 52, height: 52, objectFit: 'cover', borderRadius: 10 }}
                              onError={e => { e.target.style.display = 'none'; e.target.insertAdjacentText('afterend', ''); }} />
                          ) : method === 'Bank Transfer' ? '🏦' : ''}
                        </div>
                        <div className="payment-name">{method}</div>
                        {method === 'Cash' && <div style={{ fontSize: 11, color: '#8B6070', marginTop: 6, fontFamily: '"DM Sans", sans-serif' }}>Pay at the salon</div>}
                        {method !== 'Cash' && <div style={{ fontSize: 11, color: '#E8A0B4', marginTop: 6, fontFamily: '"DM Sans", sans-serif' }}>Upload proof required</div>}
                      </div>
                    </div>
                  ))}
                </div>

                {/*  Online Payment: Account Info + Proof Upload  */}
                {isOnlinePayment && (
                  <div data-aos="fade-up" style={{ marginTop: 28 }}>
                    {/* Admin-configured account number box */}
                    <div style={{
                      background: payment === 'JazzCash'
                        ? 'linear-gradient(135deg, rgba(232,63,140,0.08), rgba(232,63,140,0.04))'
                        : payment === 'EasyPaisa' 
                          ? 'linear-gradient(135deg, rgba(0,163,136,0.08), rgba(0,163,136,0.04))'
                          : 'linear-gradient(135deg, rgba(100,181,246,0.08), rgba(100,181,246,0.04))',
                      border: payment === 'JazzCash'
                        ? '1.5px solid rgba(232,63,140,0.3)'
                        : payment === 'EasyPaisa'
                          ? '1.5px solid rgba(0,163,136,0.3)'
                          : '1.5px solid rgba(100,181,246,0.3)',
                      borderRadius: 16, padding: '18px 22px', marginBottom: 16,
                      display: 'flex', alignItems: 'center', gap: 18, flexWrap: 'wrap',
                    }}>
                      <div style={{ fontSize: 36, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                        {payment === 'JazzCash' ? (
                          <img src="/jazzcash.png" alt="JazzCash" style={{ width: 54, height: 54, objectFit: 'cover', borderRadius: 12 }}
                            onError={e => { e.target.outerHTML = ''; }} />
                        ) : payment === 'EasyPaisa' ? (
                          <img src="/easypaisa.png" alt="EasyPaisa" style={{ width: 54, height: 54, objectFit: 'cover', borderRadius: 12 }}
                            onError={e => { e.target.outerHTML = ''; }} />
                        ) : '🏦'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{
                          fontSize: 12, letterSpacing: 2, textTransform: 'uppercase',
                          color: payment === 'JazzCash' ? '#E83F8C' : payment === 'EasyPaisa' ? '#00A388' : '#64B5F6',
                          fontFamily: '"DM Sans", sans-serif', marginBottom: 6, fontWeight: 700
                        }}>
                          Send Payment To
                        </div>
                        {paySettings === null ? (
                          /* Still loading */
                          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                            <div className="spinner-border spinner-border-sm" style={{ color: payment === 'JazzCash' ? '#E83F8C' : payment === 'EasyPaisa' ? '#00A388' : '#64B5F6', width: 16, height: 16, borderWidth: 2 }} />
                            <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>Loading account details</span>
                          </div>
                        ) : (
                          <>
                            {payment === 'Bank Transfer' && (
                              <div style={{ fontSize: '1.2rem', fontWeight: 800, color: '#FAF0F5', marginBottom: 4 }}>
                                {paySettings.bankName || '""" Not configured """'}
                              </div>
                            )}
                            <div style={{
                              fontSize: '1.55rem', fontFamily: 'monospace', fontWeight: 800,
                              color: '#FAF0F5', letterSpacing: 3, lineHeight: 1
                            }}>
                              {payment === 'JazzCash'
                                ? (paySettings.jazzcashNumber || '""" Not configured """')
                                : payment === 'EasyPaisa'
                                  ? (paySettings.easypaisaNumber || '""" Not configured """')
                                  : (paySettings.bankAccount || '""" Not configured """')}
                            </div>
                            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4, fontFamily: '"DM Sans", sans-serif' }}>
                              {payment === 'JazzCash'
                                ? (paySettings.jazzcashName || '')
                                : payment === 'EasyPaisa'
                                  ? (paySettings.easypaisaName || '')
                                  : (paySettings.bankHolder || '')}
                            </div>
                            {!(payment === 'JazzCash' ? paySettings.jazzcashNumber : payment === 'EasyPaisa' ? paySettings.easypaisaNumber : paySettings.bankAccount) && (
                              <div style={{ fontSize: 11, color: '#FFB74D', marginTop: 6, fontStyle: 'italic' }}>
                                Admin has not set the {payment} details yet. Contact the salon directly.
                              </div>
                            )}
                          </>
                        )}
                      </div>
                      <div style={{
                        background: payment === 'JazzCash' ? 'rgba(232,63,140,0.12)' : payment === 'EasyPaisa' ? 'rgba(0,163,136,0.12)' : 'rgba(100,181,246,0.12)',
                        borderRadius: 10, padding: '8px 14px', fontSize: 12, fontWeight: 700,
                        color: payment === 'JazzCash' ? '#E83F8C' : payment === 'EasyPaisa' ? '#00A388' : '#64B5F6',
                        whiteSpace: 'nowrap',
                      }}>
                        Rs. {totalAmount.toLocaleString()}
                      </div>
                    </div>

                    {/* Instruction Note */}
                    <div style={{
                      background: 'rgba(212,168,83,0.08)', border: '1px solid rgba(212,168,83,0.25)',
                      borderRadius: 12, padding: '13px 18px', marginBottom: 20,
                      display: 'flex', gap: 12, alignItems: 'flex-start',
                    }}>
                      <span style={{ fontSize: 18, flexShrink: 0, marginTop: 1 }}></span>
                      <div style={{ fontSize: '0.85rem', color: '#D4A853', fontWeight: 600, lineHeight: 1.5, fontFamily: '"DM Sans", sans-serif' }}>
                        {paySettings?.onlineNote || 'Please send the payment to the number above first, then upload your proof below to proceed.'}
                      </div>
                    </div>

                    {/* Transaction ID */}
                    <div style={{ marginBottom: 18 }}>
                      <label className="form-label-gold" style={{ marginBottom: 8 }}>
                        Transaction ID <span style={{ color: '#EF5350', fontSize: 12 }}>*</span>
                      </label>
                      <input
                        className="form-control form-control-dark"
                        placeholder="e.g. TXN-1234567890"
                        value={transactionId}
                        onChange={e => setTransactionId(e.target.value)}
                        style={{ fontFamily: 'monospace', letterSpacing: 1.5, fontWeight: 600 }}
                      />
                      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 5 }}>
                        Enter the transaction ID from your {payment} receipt
                      </div>
                    </div>

                    {/* Screenshot Upload */}
                    <div>
                      <label className="form-label-gold" style={{ marginBottom: 8 }}>
                        Payment Screenshot <span style={{ color: '#EF5350', fontSize: 12 }}>*</span>
                      </label>

                      {screenshotUrl ? (
                        /* Uploaded state */
                        <div style={{
                          background: 'rgba(102,187,106,0.07)', border: '1.5px solid rgba(102,187,106,0.3)',
                          borderRadius: 14, padding: 16, display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap',
                        }}>
                          <img src={proofPreview} alt="Payment proof" style={{
                            width: 80, height: 80, objectFit: 'cover', borderRadius: 10,
                            border: '2px solid rgba(102,187,106,0.4)',
                          }} />
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 700, color: '#66BB6A', fontSize: '0.9rem', marginBottom: 4 }}>
                              Screenshot uploaded successfully
                            </div>
                            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                              Your proof is saved. You can now proceed.
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setScreenshotUrl(''); setProofPublicId('');
                              setProofFile(null); setProofPreview(''); setProofError('');
                            }}
                            style={{
                              background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)',
                              color: '#EF5350', borderRadius: 8, padding: '6px 14px',
                              cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600,
                            }}
                          >Re-upload</button>
                        </div>
                      ) : (
                        /* Upload state */
                        <div>
                          <label htmlFor="proofUpload" style={{
                            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                            gap: 12, background: 'rgba(232,160,180,0.04)',
                            border: `2px dashed ${proofUploading ? 'var(--accent-rose)' : 'rgba(232,160,180,0.25)'}`,
                            borderRadius: 14, padding: '28px 20px',
                            cursor: proofUploading ? 'not-allowed' : 'pointer',
                            transition: 'all 0.25s',
                          }}>
                            {proofUploading ? (
                              <>
                                <div className="spinner-border" style={{ color: 'var(--accent-rose)', width: 32, height: 32, borderWidth: 3 }} />
                                <div style={{ color: 'var(--accent-rose)', fontSize: '0.85rem', fontWeight: 600 }}>Uploading screenshot</div>
                              </>
                            ) : (
                              <>
                                <div style={{ fontSize: 36 }}></div>
                                <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                                  Click to upload screenshot
                                </div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>JPG, PNG, WEBP up to 5 MB</div>
                              </>
                            )}
                          </label>
                          <input
                            id="proofUpload"
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={handleProofFileChange}
                            disabled={proofUploading}
                          />
                          {proofError && (
                            <div style={{ color: '#EF5350', fontSize: '0.8rem', marginTop: 8, display: 'flex', gap: 6 }}>
                              {proofError}
                            </div>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Gate hint */}
                    {(!screenshotUrl || !transactionId.trim()) && (
                      <div style={{
                        marginTop: 14, padding: '10px 16px', borderRadius: 10,
                        background: 'rgba(239,83,80,0.06)', border: '1px solid rgba(239,83,80,0.2)',
                        fontSize: 12, color: '#EF9090', display: 'flex', gap: 8, alignItems: 'center',
                      }}>
                        Complete the Transaction ID and Screenshot upload to unlock the Next button
                      </div>
                    )}
                  </div>
                )}

                {/* COD confirmation note */}
                {payment === 'Cash' && (
                  <div data-aos="fade-up" style={{
                    marginTop: 20, background: 'rgba(102,187,106,0.08)',
                    border: '1px solid rgba(102,187,106,0.25)', borderRadius: 12, padding: '14px 18px',
                    display: 'flex', gap: 12, alignItems: 'center',
                  }}>
                    <span style={{ fontSize: 22 }}></span>
                    <div>
                      <div style={{ fontWeight: 700, color: '#66BB6A', fontSize: '0.9rem' }}>Cash on Arrival</div>
                      <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>
                        You can proceed directly. Please bring the exact amount to the salon.
                      </div>
                    </div>
                  </div>
                )}

                {/* Amount breakdown */}
                {(selectedServices.length > 0 || selectedDeals.length > 0) && (
                  <div style={{
                    marginTop: 16, padding: '14px 18px', borderRadius: 12,
                    background: 'rgba(212,168,83,0.06)', border: '1px solid rgba(212,168,83,0.15)'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Subtotal</span>
                      <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Rs. {subtotalAmount.toLocaleString()}</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid rgba(212,168,83,0.12)' }}>
                      <span style={{ color: 'var(--accent-gold)', fontWeight: 700, fontSize: '0.9rem' }}>Total Payable</span>
                      <span style={{ color: 'var(--accent-gold)', fontWeight: 800, fontSize: '1.1rem' }}>Rs. {totalAmount.toLocaleString()}</span>
                    </div>
                  </div>
                )}
              </div>
            )}
            {step === 5 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }}>Booking Summary</h3>
                <div style={{ background: 'rgba(232,160,180,0.04)', borderRadius: 16, padding: 24, border: '1px solid var(--glass-border)' }}>
                  {/* Multi-service summary from ServiceDetail */}
                  {selectedSubCats._multi?.length > 0 && (
                    <div style={{ paddingBottom: 12, borderBottom: '1px solid rgba(232,160,180,0.1)', marginBottom: 12 }}>
                      <div style={{ color: 'var(--text-muted)', fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', marginBottom: 10, fontFamily: '"DM Sans", sans-serif' }}>Selected Services</div>
                      {selectedSubCats._multi.map(s => (
                        <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: 'rgba(232,160,180,0.06)', borderRadius: 10, marginBottom: 8, border: '1px solid rgba(232,160,180,0.15)' }}>
                          <div>
                            <div style={{ color: '#FAF0F5', fontWeight: 600, fontFamily: '"DM Sans", sans-serif' }}>{s.name}</div>
                            {s.duration && <div style={{ color: '#8B6070', fontSize: 12, fontFamily: '"DM Sans", sans-serif' }}>⏱ {formatDuration(s.duration)}</div>}
                          </div>
                          <div style={{ color: '#D4A853', fontWeight: 700, fontFamily: '"DM Sans", sans-serif' }}>Rs. {s.price}</div>
                        </div>
                      ))}
                    </div>
                  )}

                  {[['Services', selectedServices.map(id => {
                    const svc = services.find(s => s._id === id);
                    const sub = selectedSubCats[id];
                    return svc ? (sub && !selectedSubCats._multi ? `${svc.name} (${sub.name})` : svc.name) : null;
                  }).filter(Boolean).join(', ') || 'None'],
                  ['Deals Applied', selectedDeals.length > 0 ? selectedDeals.map(id => deals.find(d => d._id === id)?.title).filter(Boolean).join(', ') : 'None'],

                  ['Date & Time', `${date} at ${time}`],
                  ['Staff', staff || 'Any Available'],
                  ['Name', details.name],
                  ['Email', details.email],
                  ['Phone', `${countryCode}${details.phone}`],
                  ['Payment', payment],
                  ...(isOnlinePayment && transactionId ? [
                    ['Transaction ID', transactionId],
                    ['Proof Screenshot', screenshotUrl ? ' Uploaded' : '- Not uploaded'],
                  ] : []),

                  ['Total Payable', `Rs. ${totalAmount.toLocaleString()}`]
                  ].map(([label, val]) => (
                    <div key={label} className="d-flex justify-content-between py-2" style={{ borderBottom: '1px solid rgba(232,160,180,0.06)' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                      <span style={{
                        fontWeight: 600,
                        color: label === 'Total Payable' ? '#D4A853'
                          : label === 'Transaction ID' ? '#D4A853'
                            : label === 'Proof Screenshot' ? (val.startsWith('') ? '#66BB6A' : '#EF5350')
                              : 'var(--text-primary)',
                        textAlign: 'right'
                      }}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="d-flex justify-content-between mt-4">
              {step > 1 && <button className="btn-outline-gold" onClick={() => setStep(step - 1)} disabled={isSubmitting}>Previous</button>}
              <div className="ms-auto">{step < 5 ? <button className="btn-gold" onClick={nextStep}>Next </button> : <button className="btn-gold" onClick={handleConfirm} disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Confirm Booking'}</button>}</div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

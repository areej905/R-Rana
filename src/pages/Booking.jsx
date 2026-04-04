import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { toast } from 'react-toastify';
import { FaCheck } from 'react-icons/fa';
import PageTransition from '../components/PageTransition';
import BackButton from '../components/BackButton';
import API from '../utils/api';

const timeSlots = ['10:00 AM', '10:30 AM', '11:00 AM', '11:30 AM', '12:00 PM', '12:30 PM', '2:00 PM', '2:30 PM', '3:00 PM', '3:30 PM', '4:00 PM', '4:30 PM', '5:00 PM', '5:30 PM'];
const BOOKING_SEQUENCES = ['Book Your Appointment', 'Your Beauty Awaits', 'Reserve Your Slot'];

export default function Booking() {
  const navigate = useNavigate();
  const location = useLocation();
  const { selectedService: preService, selectedSubCategory: preSubCat, selectedSubCategories: preSubCats, allSelectedServices: preAllSelected, totalAmount: preTotalAmount } = location.state || {};

  const [step, setStep] = useState(1);
  const [services, setServices] = useState([]);
  const [deals, setDeals] = useState([]);
  const [staffList, setStaffList] = useState([]);
  const [onLeaveStaff, setOnLeaveStaff] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [loading, setLoading] = useState(true);
  const twRef = useRef(null);

  const [selectedServices, setSelectedServices] = useState([]);
  const [selectedDeal, setSelectedDeal] = useState(null);
  // Subcategory selections: { [serviceId]: subCatObject }
  const [selectedSubCats, setSelectedSubCats] = useState({});

  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [staff, setStaff] = useState('');
  const [details, setDetails] = useState({ name: '', email: '', phone: '', notes: '' });
  const [payment, setPayment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Voucher
  const [voucherCode, setVoucherCode] = useState('');
  const [voucherData, setVoucherData] = useState(null); // { voucherId, discountType, discountValue, discountAmount }
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherError, setVoucherError] = useState('');

  // Smooth cycling typewriter — direct DOM, zero React re-renders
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
      setServices(s.filter(x => x.status === 'active'));
      setDeals(d.filter(x => x.status === 'active'));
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
    if (!date || !time) {
      setStaffList([]);
      setStaff('');
      return;
    }
    setStaffLoading(true);
    setStaff('');
    API.get(`/staff/available?date=${date}&time=${encodeURIComponent(time)}`)
      .then(res => {
        setStaffList(res.data.data || []);
        setOnLeaveStaff(res.data.onLeaveStaff || []);
      })
      .catch(() => { setStaffList([]); setOnLeaveStaff([]); })
      .finally(() => setStaffLoading(false));
  }, [date, time]);

  const toggleService = (id) => setSelectedServices(prev => prev.includes(id) ? prev.filter(s => s !== id) : [...prev, id]);
  const toggleDeal = (id) => setSelectedDeal(prev => prev === id ? null : id);

  const selectSubCat = (serviceId, subCat) => {
    setSelectedSubCats(prev => ({
      ...prev,
      [serviceId]: prev[serviceId]?._id === subCat._id ? null : subCat
    }));
  };

  const calculateSubtotal = () => {
    // If allSelectedServices came from ServiceDetail, use their prices directly
    if (preTotalAmount && selectedSubCats._multi?.length > 0) {
      return preTotalAmount + (selectedDeal ? (deals.find(x => x._id === selectedDeal)?.dealPrice || 0) : 0);
    }
    // If multi-subcategory pre-selection came in, use that total
    if (selectedSubCats._multi && selectedSubCats._serviceId) {
      const multiTotal = selectedSubCats._multi.reduce((sum, s) => sum + (s.price || 0), 0);
      const otherServices = selectedServices
        .filter(id => id !== selectedSubCats._serviceId)
        .reduce((acc, id) => {
          const s = services.find(sv => sv._id === id);
          return acc + (s ? Math.round(s.price * (1 - (s.discount || 0) / 100)) : 0);
        }, 0);
      let sum = multiTotal + otherServices;
      if (selectedDeal) { const d = deals.find(x => x._id === selectedDeal); if (d) sum += d.dealPrice; }
      return sum;
    }
    let sum = selectedServices.reduce((acc, id) => {
      const sub = selectedSubCats[id];
      if (sub) return acc + (sub.price || 0);
      const s = services.find(sv => sv._id === id);
      return acc + (s ? Math.round(s.price * (1 - (s.discount || 0) / 100)) : 0);
    }, 0);
    if (selectedDeal) { const d = deals.find(x => x._id === selectedDeal); if (d) sum += d.dealPrice; }
    return sum;
  };

  const calculateTotal = () => {
    const subtotal = calculateSubtotal();
    const discount = voucherData?.discountAmount || 0;
    return Math.max(0, subtotal - discount);
  };

  const subtotalAmount = calculateSubtotal();
  const totalAmount = calculateTotal();

  const applyVoucher = async () => {
    if (!voucherCode.trim()) return;
    setVoucherLoading(true);
    setVoucherError('');
    try {
      const res = await API.post('/vouchers/apply', { code: voucherCode.trim(), orderAmount: calculateSubtotal() });
      setVoucherData(res.data.data);
      toast.success(`🎉 Voucher applied! You saved Rs. ${res.data.data.discountAmount.toLocaleString()}`);
    } catch (err) {
      setVoucherError(err.response?.data?.message || 'Invalid voucher code');
      setVoucherData(null);
    } finally {
      setVoucherLoading(false);
    }
  };

  const removeVoucher = () => {
    setVoucherData(null);
    setVoucherCode('');
    setVoucherError('');
  };

  const nextStep = () => {
    if (step === 1 && selectedServices.length === 0 && !selectedDeal) return toast.warn('Select at least one service or deal');
    if (step === 2 && (!date || !time)) return toast.warn('Select date and time');
    if (step === 3 && (!details.name || !details.email || !details.phone)) return toast.warn('Fill all required fields');
    if (step === 4 && !payment) return toast.warn('Select a payment method');
    if (step < 5) setStep(step + 1);
  };

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    try {
      const payload = {
        customerName: details.name,
        phone: details.phone,
        email: details.email,
        selectedServices: selectedServices,
        dealApplied: selectedDeal || null,
        voucherApplied: voucherData?.voucherId || null,
        voucherCode: voucherData?.code || '',
        discountAmount: voucherData?.discountAmount || 0,
        bookingDate: date,
        timeSlot: time,
        preferredStaffName: staff || '',
        allergicNotes: details.notes || '',
        paymentMethod: payment,
        totalAmount: calculateTotal()
      };

      const res = await API.post('/bookings', payload);
      const bookingDataRes = res.data.data || res.data;
      const bookingId = bookingDataRes.bookingId || bookingDataRes._id;

      toast.success('Booking submitted!');

      const otp = Math.floor(100000 + Math.random() * 900000);
      navigate('/booking/verify-email', {
        state: {
          bookingData: { ...payload, bookingId },
          otp,
          rawResponse: bookingDataRes
        }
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

  return (
    <PageTransition>
      <BackButton />
      <div className="page-hero">
        <div className="container">
          <h1 className="gradient-heading" style={{ minHeight: '60px' }}><span ref={twRef}></span><span style={{ borderRight: '3px solid var(--accent-gold)', animation: 'blink 1s infinite' }}></span></h1>
          <p style={{ color: 'var(--text-secondary)' }} data-aos="fade-up" data-aos-delay="100">Reserve your premium beauty experience</p>
          <div className="gold-divider" />
        </div>
        <style>{`@keyframes blink { 50% { border-color: transparent } }`}</style>
      </div>
      <section style={{ padding: '60px 0 100px', background: 'var(--gradient-bg)' }}>
        <div className="container" style={{ maxWidth: 900 }}>
          <div className="progress-bar-custom mb-5" data-aos="fade-up">
            {steps.map((s, i) => (
              <div key={i} className={`progress-step ${step === i + 1 ? 'active' : ''} ${step > i + 1 ? 'completed' : ''}`}>
                <div className="step-number">{step > i + 1 ? '✓' : i + 1}</div>
                <div className="step-label">{s}</div>
              </div>
            ))}
          </div>
          <div className="glass-card p-4 p-md-5" data-aos="fade-up">
            {step === 1 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }}>Select Services</h3>

                {/* Pre-selected services from ServiceDetail — shown at top */}
                {selectedSubCats._multi?.length > 0 && (
                  <div style={{ marginBottom: 28, background: 'rgba(232,160,180,0.04)', borderRadius: 14, padding: 16, border: '1px solid rgba(232,160,180,0.2)' }}>
                    <div style={{ fontSize: 11, letterSpacing: 2, textTransform: 'uppercase', color: 'var(--accent-rose)', fontFamily: '"DM Sans", sans-serif', marginBottom: 12 }}>
                      ✓ Pre-selected from Service Detail
                    </div>
                    {selectedSubCats._multi.map(s => (
                      <div key={s._id} style={{ display: 'flex', justifyContent: 'space-between', padding: '10px 16px', background: 'rgba(232,160,180,0.06)', borderRadius: 10, marginBottom: 8, border: '1px solid rgba(232,160,180,0.15)' }}>
                        <div>
                          <div style={{ color: '#FAF0F5', fontWeight: 600, fontFamily: '"DM Sans", sans-serif' }}>{s.name}</div>
                          {s.duration && <div style={{ color: '#8B6070', fontSize: 12, fontFamily: '"DM Sans", sans-serif' }}>{s.duration} min</div>}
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
                          <div style={{ width: 60, height: 60, borderRadius: 12, background: 'rgba(232,160,180,0.1)', border: '1px solid rgba(232,160,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24 }}>✂</div>
                        )}
                        <div style={{ flex: 1 }}>
                          <div style={{ fontWeight: 600, fontSize: '0.95rem', color: 'var(--text-primary)' }}>{service.name}</div>
                          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>{service.duration} min</div>
                        </div>
                        <div style={{ fontWeight: 700, color: 'var(--accent-rose)' }}>Rs. {Math.round(service.price * (1 - (service.discount || 0) / 100))}</div>
                        {selectedServices.includes(service._id) && <FaCheck style={{ color: 'var(--accent-rose)', flexShrink: 0 }} />}
                      </div>

                      {/* Subcategory picker — shown when service is selected and has subcategories */}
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
                                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sub.duration} min</div>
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
                      <div onClick={() => toggleDeal(deal._id)} style={{ background: selectedDeal === deal._id ? 'rgba(232,160,180,0.08)' : 'var(--glass-bg)', border: `2px solid ${selectedDeal === deal._id ? 'var(--accent-rose)' : 'var(--glass-border)'}`, borderRadius: 16, padding: 16, cursor: 'pointer', transition: 'all 0.3s', display: 'flex', gap: 14, alignItems: 'center' }}>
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

                {(selectedServices.length > 0 || selectedDeal) && (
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
                  <div className="col-md-6" data-aos="fade-up" data-aos-delay="0">
                    <label className="form-label-gold">Preferred Date</label>
                    <input type="date" className="form-control form-control-dark" value={date} onChange={e => setDate(e.target.value)} min={new Date().toISOString().split('T')[0]} />
                  </div>

                  <div className="col-12" data-aos="fade-up" data-aos-delay="100">
                    <label className="form-label-gold">Available Time Slots</label>
                    <div className="d-flex flex-wrap gap-2">
                      {timeSlots.map((slot, i) => (
                        <button key={slot} className={`time-slot ${time === slot ? 'selected' : ''}`} style={{ animation: `fadeInRight 0.4s ${i * 0.05}s both` }} onClick={() => setTime(slot)}>{slot}</button>
                      ))}
                    </div>
                  </div>

                  {/* Staff dropdown — shown after date+time both selected */}
                  <div className="col-12" data-aos="fade-up" data-aos-delay="150">
                    <label className="form-label-gold" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      Preferred Staff <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>(Optional)</span>
                      {staffLoading && (
                        <span style={{ fontSize: 11, color: 'var(--accent-rose)', display: 'flex', alignItems: 'center', gap: 4 }}>
                          <span className="spinner-border spinner-border-sm" style={{ width: 10, height: 10, borderWidth: 2 }} />
                          Checking availability…
                        </span>
                      )}
                      {!staffLoading && date && time && (
                        <span style={{ fontSize: 11, color: '#8B6070' }}>
                          {staffList.length} staff available
                        </span>
                      )}
                    </label>

                    {(!date || !time) ? (
                      <div style={{ background: 'rgba(232,160,180,0.04)', border: '1px dashed rgba(232,160,180,0.25)', borderRadius: 12, padding: '14px 18px', color: 'var(--text-muted)', fontSize: 13 }}>
                        👆 Please select a date and time slot first to see available staff
                      </div>
                    ) : staffLoading ? (
                      <div style={{ background: 'var(--glass-bg)', border: '1px solid var(--glass-border)', borderRadius: 12, padding: '14px 18px', color: 'var(--text-muted)', fontSize: 13 }}>
                        Loading available staff…
                      </div>
                    ) : staffList.length === 0 ? (
                      <div style={{ background: 'rgba(232,160,180,0.04)', border: '1px solid rgba(232,160,180,0.2)', borderRadius: 12, padding: '14px 18px' }}>
                        <div style={{ color: '#E8A0B4', fontSize: 13, fontWeight: 600, marginBottom: 4 }}>⚠️ No staff available at this slot</div>
                        <div style={{ color: 'var(--text-muted)', fontSize: 12 }}>All staff are either off or on leave. Please try a different time or date.</div>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {/* "Any Available" option */}
                        <div
                          onClick={() => setStaff('')}
                          style={{ display: 'flex', alignItems: 'center', gap: 12, background: staff === '' ? 'rgba(232,160,180,0.1)' : 'rgba(255,255,255,0.02)', border: `1.5px solid ${staff === '' ? 'var(--accent-rose)' : 'var(--glass-border)'}`, borderRadius: 12, padding: '12px 16px', cursor: 'pointer', transition: 'all 0.25s' }}
                        >
                          <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(232,160,180,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18 }}>✨</div>
                          <div style={{ flex: 1 }}>
                            <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>Any Available Staff</div>
                            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>We'll assign the best available</div>
                          </div>
                          {staff === '' && <span style={{ color: 'var(--accent-rose)', fontSize: 16 }}>✓</span>}
                        </div>

                        {/* Individual staff cards */}
                        {staffList.map(s => (
                          <div
                            key={s._id}
                            onClick={() => setStaff(s.name)}
                            style={{ display: 'flex', alignItems: 'center', gap: 12, background: staff === s.name ? 'rgba(232,160,180,0.1)' : 'rgba(255,255,255,0.02)', border: `1.5px solid ${staff === s.name ? 'var(--accent-rose)' : 'var(--glass-border)'}`, borderRadius: 12, padding: '12px 16px', cursor: 'pointer', transition: 'all 0.25s' }}
                          >
                            <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'linear-gradient(135deg, rgba(232,160,180,0.3), rgba(212,168,83,0.2))', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: 'var(--accent-rose)' }}>
                              {s.name?.charAt(0)?.toUpperCase()}
                            </div>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 600, fontSize: 14, color: 'var(--text-primary)' }}>{s.name}</div>
                              {s.skills?.length > 0 && <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{s.skills.slice(0, 3).join(' · ')}</div>}
                            </div>
                            {staff === s.name && <span style={{ color: 'var(--accent-rose)', fontSize: 16 }}>✓</span>}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* ── On Leave Staff — customer-visible info ── */}
                  {!staffLoading && date && time && onLeaveStaff.length > 0 && (
                    <div className="col-12" data-aos="fade-up">
                      <div style={{
                        background: 'rgba(239,83,80,0.04)',
                        border: '1px solid rgba(239,83,80,0.2)',
                        borderRadius: 14, padding: '14px 16px',
                      }}>
                        <div style={{ fontSize: 12, color: '#EF5350', fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12 }}>
                          🏖 On Leave — Unavailable on {new Date(date).toDateString()}
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {onLeaveStaff.map(s => (
                            <div key={s._id} style={{
                              display: 'flex', alignItems: 'center', gap: 12,
                              background: 'rgba(239,83,80,0.04)',
                              border: '1px solid rgba(239,83,80,0.12)',
                              borderRadius: 10, padding: '10px 14px',
                              opacity: 0.72, cursor: 'not-allowed',
                            }}>
                              <div style={{ width: 36, height: 36, borderRadius: '50%', background: 'rgba(239,83,80,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15, fontWeight: 700, color: '#EF5350', flexShrink: 0 }}>
                                {s.name?.charAt(0)?.toUpperCase()}
                              </div>
                              <div style={{ flex: 1 }}>
                                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                  {s.name}
                                  <span style={{ fontSize: 10, background: 'rgba(239,83,80,0.12)', color: '#EF5350', padding: '2px 8px', borderRadius: 10, fontWeight: 700 }}>ON LEAVE</span>
                                </div>
                                <div style={{ fontSize: 11, color: '#8B6070', marginTop: 2 }}>
                                  Leave: {new Date(s.leaveFrom).toDateString()} → {new Date(s.leaveTo).toDateString()}
                                </div>
                              </div>
                              <span style={{ fontSize: 18 }}>🚫</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
                <style>{`@keyframes fadeInRight { from { opacity: 0; transform: translateX(-20px); } to { opacity: 1; transform: translateX(0); } }`}</style>
              </div>
            )}

            {step === 3 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }} data-aos="fade-right">Your Details</h3>
                <div className="row g-3">
                  <div className="col-md-6" data-aos="fade-up" data-aos-delay="0"><label className="form-label-gold">Full Name *</label><input className="form-control form-control-dark" value={details.name} onChange={e => setDetails({ ...details, name: e.target.value })} /></div>
                  <div className="col-md-6" data-aos="fade-up" data-aos-delay="100"><label className="form-label-gold">Email *</label><input type="email" className="form-control form-control-dark" value={details.email} onChange={e => setDetails({ ...details, email: e.target.value })} /></div>
                  <div className="col-md-6" data-aos="fade-up" data-aos-delay="200"><label className="form-label-gold">Phone *</label><input className="form-control form-control-dark" value={details.phone} onChange={e => setDetails({ ...details, phone: e.target.value })} /></div>
                  <div className="col-12" data-aos="fade-up" data-aos-delay="300"><label className="form-label-gold">Special Notes</label><textarea className="form-control form-control-dark" rows={3} value={details.notes} onChange={e => setDetails({ ...details, notes: e.target.value })} /></div>
                </div>
              </div>
            )}
            {step === 4 && (
              <div>
                <h3 className="gradient-heading-sm" style={{ marginBottom: 24 }}>Payment Method</h3>
                <div className="row g-4">
                  {['JazzCash', 'EasyPaisa', 'Cash'].map(method => (
                    <div key={method} className="col-md-4" data-aos="fade-up">
                      <div className={`payment-card ${payment === method ? 'selected' : ''}`} onClick={() => setPayment(method)}>
                        <div className="payment-icon">{method === 'JazzCash' ? '📱' : method === 'EasyPaisa' ? '💳' : '💵'}</div>
                        <div className="payment-name">{method}</div>
                      </div>
                    </div>
                  ))}
                </div>

                {/* ── Voucher Apply Section ── */}
                <div data-aos="fade-up" style={{ marginTop: 32 }}>
                  <label className="form-label-gold" style={{ marginBottom: 10, display: 'flex', alignItems: 'center', gap: 8 }}>
                    🎟 Voucher Code
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 400 }}>(Optional)</span>
                  </label>

                  {voucherData ? (
                    /* Applied state */
                    <div style={{
                      background: 'rgba(102,187,106,0.08)', border: '1.5px solid rgba(102,187,106,0.35)',
                      borderRadius: 14, padding: '16px 20px',
                      display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                        <div style={{ fontSize: 26 }}>🎉</div>
                        <div>
                          <div style={{ fontWeight: 700, color: '#66BB6A', fontSize: '0.95rem' }}>
                            Voucher Applied: <span style={{ fontFamily: 'monospace', letterSpacing: 2 }}>{voucherData.code}</span>
                          </div>
                          <div style={{ color: 'rgba(255,255,255,0.6)', fontSize: '0.78rem', marginTop: 2 }}>
                            You saved{' '}
                            <strong style={{ color: '#66BB6A' }}>Rs. {(voucherData.discountAmount || 0).toLocaleString()}</strong>
                            {voucherData.discountType === 'percentage' && ` (${voucherData.discountValue}% off)`}
                          </div>
                        </div>
                      </div>
                      <button
                        onClick={removeVoucher}
                        style={{
                          background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)',
                          color: '#EF5350', borderRadius: 8, padding: '6px 14px',
                          cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, whiteSpace: 'nowrap'
                        }}
                      >✕ Remove</button>
                    </div>
                  ) : (
                    /* Input state */
                    <div>
                      <div style={{ display: 'flex', gap: 10 }}>
                        <input
                          className="form-control form-control-dark"
                          placeholder="Enter voucher code e.g. EID2025"
                          value={voucherCode}
                          onChange={e => { setVoucherCode(e.target.value.toUpperCase()); setVoucherError(''); }}
                          onKeyDown={e => e.key === 'Enter' && applyVoucher()}
                          style={{ fontFamily: 'monospace', letterSpacing: 2, fontWeight: 600, flex: 1 }}
                        />
                        <button
                          onClick={applyVoucher}
                          disabled={voucherLoading || !voucherCode.trim()}
                          style={{
                            background: 'linear-gradient(135deg, var(--accent-rose), #C45C7A)',
                            border: 'none', borderRadius: 10, padding: '0 22px',
                            color: '#fff', fontWeight: 700, fontSize: '0.85rem',
                            cursor: voucherLoading || !voucherCode.trim() ? 'not-allowed' : 'pointer',
                            opacity: !voucherCode.trim() ? 0.5 : 1,
                            whiteSpace: 'nowrap', transition: 'all 0.2s',
                            display: 'flex', alignItems: 'center', gap: 6
                          }}
                        >
                          {voucherLoading
                            ? <><span className="spinner-border spinner-border-sm" style={{ width: 12, height: 12, borderWidth: 2 }} /> Checking…</>
                            : '🎟 Apply'}
                        </button>
                      </div>
                      {voucherError && (
                        <div style={{ color: '#EF5350', fontSize: '0.78rem', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
                          ⚠️ {voucherError}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Amount breakdown */}
                  {(selectedServices.length > 0 || selectedDeal) && (
                    <div style={{
                      marginTop: 16, padding: '14px 18px', borderRadius: 12,
                      background: 'rgba(212,168,83,0.06)', border: '1px solid rgba(212,168,83,0.15)'
                    }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                        <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>Subtotal</span>
                        <span style={{ color: 'var(--text-secondary)', fontWeight: 600 }}>Rs. {subtotalAmount.toLocaleString()}</span>
                      </div>
                      {voucherData && (
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
                          <span style={{ color: '#66BB6A', fontSize: '0.82rem' }}>Voucher Discount</span>
                          <span style={{ color: '#66BB6A', fontWeight: 700 }}>− Rs. {(voucherData.discountAmount || 0).toLocaleString()}</span>
                        </div>
                      )}
                      <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid rgba(212,168,83,0.12)' }}>
                        <span style={{ color: 'var(--accent-gold)', fontWeight: 700, fontSize: '0.9rem' }}>Total Payable</span>
                        <span style={{ color: 'var(--accent-gold)', fontWeight: 800, fontSize: '1.1rem' }}>Rs. {totalAmount.toLocaleString()}</span>
                      </div>
                    </div>
                  )}
                </div>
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
                            {s.duration && <div style={{ color: '#8B6070', fontSize: 12, fontFamily: '"DM Sans", sans-serif' }}>{s.duration} min</div>}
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
                  ['Deal Applied', deals.find(d => d._id === selectedDeal)?.title || 'None'],
                  ['Voucher Code', voucherData ? voucherData.code : 'None'],
                  ['Date & Time', `${date} at ${time}`],
                  ['Staff', staff || 'Any Available'],
                  ['Name', details.name],
                  ['Email', details.email],
                  ['Phone', details.phone],
                  ['Payment', payment],
                  ...(voucherData ? [
                    ['Subtotal', `Rs. ${subtotalAmount.toLocaleString()}`],
                    ['Voucher Discount', `− Rs. ${(voucherData.discountAmount || 0).toLocaleString()}`],
                  ] : []),
                  ['Total Payable', `Rs. ${totalAmount.toLocaleString()}`]
                  ].map(([label, val]) => (
                    <div key={label} className="d-flex justify-content-between py-2" style={{ borderBottom: '1px solid rgba(232,160,180,0.06)' }}>
                      <span style={{ color: 'var(--text-muted)' }}>{label}</span>
                      <span style={{
                        fontWeight: 600,
                        color: label === 'Total Payable' ? '#D4A853'
                          : label === 'Voucher Discount' ? '#66BB6A'
                            : label === 'Voucher Code' && voucherData ? '#66BB6A'
                              : 'var(--text-primary)',
                        textAlign: 'right'
                      }}>{val}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <div className="d-flex justify-content-between mt-4">
              {step > 1 && <button className="btn-outline-gold" onClick={() => setStep(step - 1)} disabled={isSubmitting}>← Previous</button>}
              <div className="ms-auto">{step < 5 ? <button className="btn-gold" onClick={nextStep}>Next →</button> : <button className="btn-gold" onClick={handleConfirm} disabled={isSubmitting}>{isSubmitting ? 'Submitting...' : 'Confirm Booking'}</button>}</div>
            </div>
          </div>
        </div>
      </section>
    </PageTransition>
  );
}

import { useState, useEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { toast } from 'react-toastify';
import { FaEnvelope, FaCopy, FaWhatsapp, FaArrowLeft } from 'react-icons/fa';

export default function VerifyEmail() {
  const location = useLocation();
  const navigate = useNavigate();
  // We expect Booking.jsx to pass { bookingData, rawResponse, autoVerified }
  const { bookingData, rawResponse, autoVerified } = location.state || {};

  const [otpValues, setOtpValues] = useState(['', '', '', '', '', '']);
  const [isVerified, setIsVerified] = useState(!!autoVerified); // skip OTP if autoVerified
  const [hasError, setHasError] = useState(false);
  const [countdown, setCountdown] = useState(30);
  const [canResend, setCanResend] = useState(false);
  const inputRefs = useRef([]);

  useEffect(() => {
    if (!bookingData) navigate('/booking');
  }, [bookingData, navigate]);

  useEffect(() => {
    if (countdown > 0 && !canResend) {
      const timer = setTimeout(() => setCountdown(c => c - 1), 1000);
      return () => clearTimeout(timer);
    } else if (countdown === 0) {
      setCanResend(true);
    }
  }, [countdown, canResend]);

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;
    const newValues = [...otpValues];
    newValues[index] = value.slice(-1);
    setOtpValues(newValues);
    setHasError(false);
    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otpValues[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handleVerify = () => {
    const entered = otpValues.join('');
    if (entered === String(generatedOtp)) {
      setIsVerified(true);
      toast.success('Email verified successfully!');
    } else {
      setHasError(true);
      toast.error('Invalid code, try again');
    }
  };

  const handleResend = () => {
    setCanResend(false);
    setCountdown(30);
    toast.info('New code generated!');
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied!');
  };

  if (!bookingData) return null;

  const bId = bookingData.bookingId || rawResponse?.bookingId || `RBS-${Math.floor(1000 + Math.random() * 9000)}`;
  const custName = bookingData.customerName || bookingData.details?.name || rawResponse?.customerName;

  if (isVerified) {
    return (
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ minHeight: '100vh', padding: '120px 20px 60px', background: 'var(--gradient-bg)' }}>
        <div className="container" style={{ maxWidth: 700 }}>
          
          <div style={{ background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', border: '1px solid var(--glass-border)', borderRadius: 24, padding: '40px 32px', textAlign: 'center', boxShadow: 'var(--shadow-card)', marginBottom: 24 }}>
            <svg width="80" height="80" viewBox="0 0 80 80" style={{ margin: '0 auto 20px' }}>
              <circle cx="40" cy="40" r="36" fill="rgba(46,125,50,0.1)" stroke="#2E7D32" strokeWidth="2" strokeDasharray="226" strokeDashoffset="0" style={{ animation: 'checkDraw 0.8s ease forwards' }} />
              <polyline points="26,42 36,52 56,30" fill="none" stroke="#2E7D32" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" strokeDashoffset="0" style={{ animation: 'checkDraw 0.6s 0.4s ease forwards' }} />
            </svg>
            <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--text-primary)', fontSize: '2rem', marginBottom: 8 }}>Booking Request Placed!</h2>
            <div style={{ display: 'inline-block', background: 'rgba(255,183,77,0.15)', color: '#FFB74D', padding: '6px 20px', borderRadius: 30, fontSize: '0.85rem', fontWeight: 700, letterSpacing: 1, border: '1px solid rgba(255,183,77,0.3)', animation: 'pulseBadge 2s infinite', marginBottom: 16 }}>
              PENDING PAYMENT
            </div>
            <p style={{ color: 'var(--text-secondary)', marginBottom: 24 }}>Booking ID: <strong style={{ color: 'var(--accent-rose)', fontSize: '1.2rem' }}>{bId}</strong></p>
            
            <div style={{ background: 'rgba(21,8,18,0.4)', borderRadius: 12, padding: 16, marginBottom: 24, border: '1px solid var(--glass-border)', textAlign: 'left' }}>
              <div className="d-flex justify-content-between mb-2"><span style={{ color: 'var(--text-muted)' }}>Customer:</span><span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{custName}</span></div>
              <div className="d-flex justify-content-between mb-2"><span style={{ color: 'var(--text-muted)' }}>Date & Time:</span><span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{bookingData.bookingDate || bookingData.date} at {bookingData.timeSlot || bookingData.time}</span></div>
              <div className="d-flex justify-content-between mb-2"><span style={{ color: 'var(--text-muted)' }}>Total Amount:</span><span style={{ color: 'var(--accent-rose)', fontWeight: 700 }}>Rs. {(bookingData.totalAmount || 0).toLocaleString()}</span></div>
              <div className="d-flex justify-content-between"><span style={{ color: 'var(--text-muted)' }}>Payment Method:</span><span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{bookingData.paymentMethod || bookingData.payment}</span></div>
            </div>
          </div>

          <div style={{ background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', border: '1px solid rgba(232,160,180,0.3)', borderRadius: 16, padding: '32px 24px', boxShadow: 'var(--shadow-card)', marginBottom: 24 }}>
            <h3 style={{ fontFamily: 'var(--font-heading)', background: 'var(--gradient-heading)', WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent', textAlign: 'center', marginBottom: 16 }}>Complete Your Payment</h3>
            <p style={{ color: 'var(--text-secondary)', textAlign: 'center', marginBottom: 24 }}>Please send a payment screenshot to confirm your booking:</p>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div style={{ background: 'rgba(21,8,18,0.6)', border: '1px solid var(--glass-border)', borderRadius: 12, padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(232,160,180,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--accent-rose)', fontSize: '1.2rem' }}><FaEnvelope /></div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Send Screenshot to (Email):</div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>araheem2701@gmail.com</div>
                  </div>
                </div>
                <button onClick={() => handleCopy('araheem2701@gmail.com')} style={{ background: 'var(--gradient-button)', border: 'none', color: '#fff', padding: '6px 16px', borderRadius: 8, fontSize: '0.85rem', fontWeight: 600 }}><FaCopy /> Copy</button>
              </div>

              <div style={{ background: 'rgba(21,8,18,0.6)', border: '1px solid var(--glass-border)', borderRadius: 12, padding: 16, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                  <div style={{ width: 44, height: 44, borderRadius: '50%', background: 'rgba(37,211,102,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#25D366', fontSize: '1.2rem' }}><FaWhatsapp /></div>
                  <div>
                    <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>WhatsApp Screenshot to:</div>
                    <div style={{ color: 'var(--text-primary)', fontWeight: 600 }}>+92-300-0000000</div>
                  </div>
                </div>
                <button onClick={() => handleCopy('+923000000000')} style={{ background: 'var(--gradient-button)', border: 'none', color: '#fff', padding: '6px 16px', borderRadius: 8, fontSize: '0.85rem', fontWeight: 600 }}><FaCopy /> Copy</button>
              </div>
            </div>
            
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', marginTop: 24, fontStyle: 'italic' }}>After sending screenshot, your booking status will update within 1 hour.</p>
          </div>

          <div style={{ background: 'var(--glass-bg)', backdropFilter: 'var(--glass-blur)', border: '1px solid var(--glass-border)', borderRadius: 16, padding: '32px 24px', boxShadow: 'var(--shadow-card)', marginBottom: 24 }}>
            <h4 style={{ color: 'var(--text-primary)', fontSize: '1.1rem', marginBottom: 24, textAlign: 'center' }}>Booking Status Timeline</h4>
            <div style={{ display: 'flex', justifyContent: 'space-between', position: 'relative', marginTop: 10 }}>
              <div style={{ position: 'absolute', top: 15, left: 30, right: 30, height: 2, background: 'rgba(232,160,180,0.1)', zIndex: 0 }} />
              
              <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: 'var(--accent-rose)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.8rem', marginBottom: 8, boxShadow: '0 0 10px rgba(232,160,180,0.4)' }}>✓</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--accent-rose)', fontWeight: 600, textAlign: 'center' }}>Booking<br/>Placed</div>
              </div>

              <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#150812', border: '2px solid #FFB74D', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#FFB74D', fontSize: '0.8rem', marginBottom: 8, animation: 'pulseBadge 2s infinite' }}>2</div>
                <div style={{ fontSize: '0.75rem', color: '#FFB74D', fontWeight: 600, textAlign: 'center' }}>Payment<br/>Sent</div>
              </div>

              <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#150812', border: '2px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 8 }}>3</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>Admin<br/>Verification</div>
              </div>

              <div style={{ position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', flex: 1 }}>
                <div style={{ width: 32, height: 32, borderRadius: '50%', background: '#150812', border: '2px solid rgba(255,255,255,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 8 }}>4</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textAlign: 'center' }}>Booking<br/>Confirmed</div>
              </div>
            </div>
          </div>

          <div style={{ background: 'rgba(255,183,77,0.1)', borderLeft: '4px solid #FFB74D', padding: 16, borderRadius: '0 8px 8px 0', marginBottom: 32 }}>
            <p style={{ color: '#FFB74D', margin: 0, fontSize: '0.9rem' }}>Once admin verifies your payment, you will receive a confirmation email with your complete booking details.</p>
          </div>

          <button className="btn-gold w-100" onClick={() => navigate('/')} style={{ padding: 16, fontSize: '1.1rem' }}>Return to Homepage</button>
        </div>
      </motion.div>
    );
  }

  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }} style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)', padding: 20 }}>
      <div style={{ background: '#FFFFFF', border: '1px solid rgba(201,116,138,0.2)', borderRadius: 24, padding: '48px 40px', maxWidth: 500, width: '100%', textAlign: 'center', boxShadow: 'var(--shadow-rose)' }}>
        <div style={{ width: 70, height: 70, borderRadius: '50%', background: 'rgba(201,116,138,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 24px', animation: 'floatCard 3s ease-in-out infinite' }}>
          <FaEnvelope style={{ fontSize: '1.8rem', color: 'var(--accent-rose)' }} />
        </div>

        <h2 style={{ fontFamily: 'var(--font-heading)', color: 'var(--text-primary)', fontSize: '1.8rem', marginBottom: 8 }}>Verify Your Email</h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 24, fontSize: '0.9rem' }}>
          We've sent a 6-digit verification code to <strong style={{color: 'var(--text-primary)'}}>{bookingData.email || bookingData.details?.email || 'your email'}</strong>
        </p>

        <div style={{ background: '#FFF8E1', border: '1px solid rgba(245,127,23,0.2)', borderRadius: 12, padding: '10px 16px', marginBottom: 24, fontSize: '0.8rem', color: '#F57F17' }}>
          Demo mode: Your code is <strong>{generatedOtp}</strong>
        </div>

        <div style={{ display: 'flex', gap: 10, justifyContent: 'center', marginBottom: 24 }}>
          {otpValues.map((val, i) => (
            <motion.input
              key={i}
              ref={el => inputRefs.current[i] = el}
              type="text"
              maxLength={1}
              value={val}
              onChange={e => handleChange(i, e.target.value)}
              onKeyDown={e => handleKeyDown(i, e)}
              className={`otp-input ${hasError ? 'error' : ''}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              autoFocus={i === 0}
            />
          ))}
        </div>

        <button className="btn-gold w-100" onClick={handleVerify} disabled={otpValues.some(v => !v)} style={{ padding: 14, marginBottom: 16, opacity: otpValues.some(v => !v) ? 0.5 : 1 }}>
          Verify & Confirm Booking
        </button>

        <div style={{ marginBottom: 12 }}>
          {canResend ? (
            <button onClick={handleResend} style={{ background: 'none', border: 'none', color: 'var(--accent-rose)', cursor: 'pointer', fontWeight: 600, fontSize: '0.85rem' }}>Resend Code</button>
          ) : (
            <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>Resend in 0:{countdown.toString().padStart(2, '0')}</span>
          )}
        </div>

        <button onClick={() => navigate('/booking')} style={{ background: 'none', border: 'none', color: 'var(--text-secondary)', cursor: 'pointer', fontSize: '0.85rem', display: 'flex', alignItems: 'center', gap: 6, margin: '0 auto' }}>
          <FaArrowLeft /> Change Email
        </button>
      </div>
    </motion.div>
  );
}

import { useState, useEffect } from 'react';
import { FaMoneyBillWave, FaCheckCircle, FaClock, FaHandHoldingUsd } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

const MONTHS = [
  'January','February','March','April','May','June',
  'July','August','September','October','November','December'
];

export default function StaffSalary() {
  const [cycles, setCycles] = useState(() => getCached('staffSalary') || []);
  const [loading, setLoading] = useState(false);
  const [claiming, setClaiming] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchMySalary();
  }, []);

  const fetchMySalary = async () => {
    setError(null);
    try {
      const res = await API.get('/salary/mine');
      const data = res.data.data || [];
      setCycles(data);
      setCached('staffSalary', data);
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to load salary records';
      setError(msg);
      console.error('Salary fetch error:', err);
    }
  };

  const handleClaim = async (cycle) => {
    if (!window.confirm(`Confirm receipt of Rs.${cycle.finalAmount?.toLocaleString()} salary for ${MONTHS[cycle.month - 1]} ${cycle.year}?`)) return;
    setClaiming(cycle._id);
    try {
      await API.put(`/salary/${cycle._id}/claim`);
      toast.success('✅ Salary receipt confirmed! Admin has been notified.');
      fetchMySalary();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to confirm');
    } finally { setClaiming(null); }
  };

  const pending = cycles.filter(c => c.status === 'sent');
  const history = cycles.filter(c => c.status !== 'sent');

  const statusColor = (s) => s === 'claimed' ? '#66BB6A' : s === 'sent' ? '#FFB74D' : 'var(--text-muted)';
  const statusBg    = (s) => s === 'claimed' ? 'rgba(102,187,106,0.1)' : s === 'sent' ? 'rgba(255,183,77,0.1)' : 'rgba(255,255,255,0.04)';



  if (error) return (
    <div>
      <div className="topbar"><h2 className="gradient-heading-sm">💰 My Salary</h2></div>
      <div className="glass-card p-4 text-center" style={{ border: '1px solid rgba(239,83,80,0.3)', background: 'rgba(239,83,80,0.05)' }}>
        <div style={{ fontSize: '2rem', marginBottom: 8 }}>⚠️</div>
        <div style={{ color: '#EF5350', fontWeight: 700, marginBottom: 8 }}>Failed to load salary data</div>
        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', marginBottom: 16 }}>{error}</div>
        <button className="btn-gold" onClick={fetchMySalary} style={{ padding: '8px 24px' }}>🔄 Retry</button>
      </div>
    </div>
  );

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">💰 My Salary</h2>
      </div>

      {/* ── Summary ── */}
      <div className="row g-3 mb-4">
        {[
          { label: 'Pending Claim', val: pending.length,  color: '#FFB74D', icon: '📤', bg: 'rgba(255,183,77,0.08)' },
          { label: 'Total Claimed', val: history.filter(c=>c.status==='claimed').length, color: '#66BB6A', icon: '✅', bg: 'rgba(102,187,106,0.08)' },
          { label: 'Total Earned',  val: `Rs.${cycles.filter(c=>c.status==='claimed').reduce((s,c)=>s+(c.finalAmount||0),0).toLocaleString()}`, color: 'var(--accent-gold)', icon: '💰', bg: 'rgba(212,168,83,0.08)' },
          { label: 'Deductions',    val: `Rs.${cycles.reduce((s,c)=>s+(c.deductions||0),0).toLocaleString()}`, color: '#EF5350', icon: '📉', bg: 'rgba(239,83,80,0.08)' },
        ].map((st, i) => (
          <div key={i} className="col-6 col-md-3">
            <div className="glass-card p-3 text-center" style={{ border: `1px solid ${st.color}30`, background: st.bg }}>
              <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>{st.icon}</div>
              <div style={{ color: st.color, fontWeight: 800, fontSize: '1.2rem', fontFamily: 'var(--font-heading)' }}>{st.val}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>{st.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* ── Pending Salaries — Action required ── */}
      {pending.length > 0 && (
        <div className="glass-card p-4 mb-4" data-aos="fade-up">
          <h4 style={{ fontFamily: 'var(--font-heading)', color: '#FFB74D', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaHandHoldingUsd />
            Salary Waiting — Confirm Receipt
            <span style={{ background: '#FFB74D', color: '#000', fontSize: 11, fontWeight: 700,
              borderRadius: 10, padding: '2px 10px', animation: 'pulse 1.5s infinite' }}>
              {pending.length} pending
            </span>
          </h4>
          <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.6} }`}</style>

          <div className="row g-3">
            {pending.map(c => (
              <div key={c._id} className="col-md-6 col-lg-4">
                <div style={{
                  padding: 20, borderRadius: 16,
                  background: 'rgba(255,183,77,0.06)',
                  border: '1px solid rgba(255,183,77,0.35)',
                  boxShadow: '0 0 20px rgba(255,183,77,0.08)',
                }}>
                  <div style={{ color: '#FFB74D', fontWeight: 800, fontSize: '1.4rem',
                    fontFamily: 'var(--font-heading)', marginBottom: 4 }}>
                    Rs.{c.finalAmount?.toLocaleString()}
                  </div>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginBottom: 12 }}>
                    {MONTHS[c.month - 1]} {c.year} Salary
                  </div>

                  <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 14, fontSize: '0.78rem' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                      <span style={{ color: 'var(--text-muted)' }}>Base Salary</span>
                      <span style={{ color: '#66BB6A', fontWeight: 600 }}>Rs.{c.amount?.toLocaleString()}</span>
                    </div>
                    {c.deductions > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                        <span style={{ color: 'var(--text-muted)' }}>Deduction ({c.deductionDays}d absent)</span>
                        <span style={{ color: '#EF5350', fontWeight: 600 }}>- Rs.{c.deductions?.toLocaleString()}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 6 }}>
                      <span style={{ color: 'var(--text-muted)' }}>Payment Method</span>
                      <span style={{ fontWeight: 600 }}>{c.salaryType === 'online' ? '🏦 Online' : '💵 Cash'}</span>
                    </div>
                    {c.adminNote && (
                      <div style={{ background: 'rgba(255,255,255,0.03)', borderRadius: 8, padding: '8px 10px',
                        fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        📝 Admin: "{c.adminNote}"
                      </div>
                    )}
                  </div>

                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 12 }}>
                    Sent on {c.sentAt ? new Date(c.sentAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                  </div>

                  <button
                    onClick={() => handleClaim(c)}
                    disabled={claiming === c._id}
                    style={{
                      width: '100%', padding: '10px 0', borderRadius: 10,
                      background: 'linear-gradient(135deg, rgba(255,183,77,0.2), rgba(212,168,83,0.15))',
                      border: '1.5px solid rgba(255,183,77,0.5)',
                      color: '#FFB74D', fontWeight: 700, fontSize: '0.9rem',
                      cursor: 'pointer', transition: 'all 0.2s',
                      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8
                    }}
                  >
                    {claiming === c._id ? '⏳ Processing...' : <><FaCheckCircle /> Confirm I Received This</>}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── No Pending Salary ── */}
      {pending.length === 0 && (
        <div className="glass-card p-4 mb-4 text-center" data-aos="fade-up">
          <div style={{ fontSize: '2.5rem', marginBottom: 8 }}>💸</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>No pending salary at the moment.</div>
          <div style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: 4 }}>Admin will send your salary here when it's ready.</div>
        </div>
      )}

      {/* ── Salary History ── */}
      <div className="glass-card p-4" data-aos="fade-up">
        <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10 }}>
          <FaClock /> Salary History
        </h4>
        {history.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>No salary history yet</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {history.map(c => (
              <div key={c._id} style={{
                display: 'flex', alignItems: 'center', gap: 16,
                padding: '14px 18px', borderRadius: 14,
                background: statusBg(c.status),
                border: `1px solid ${statusColor(c.status)}30`,
                flexWrap: 'wrap',
              }}>
                <div style={{ flex: 1, minWidth: 120 }}>
                  <div style={{ fontWeight: 700, color: 'var(--text-primary)', fontSize: '0.9rem' }}>
                    {MONTHS[c.month - 1]} {c.year}
                  </div>
                  {c.deductions > 0 && (
                    <div style={{ fontSize: '0.72rem', color: '#EF5350', marginTop: 2 }}>
                      📉 -{c.deductionDays} absent ({c.deductionNote})
                    </div>
                  )}
                </div>

                <div style={{ textAlign: 'center', minWidth: 100 }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Base</div>
                  <div style={{ color: '#66BB6A', fontWeight: 600, fontSize: '0.88rem' }}>Rs.{c.amount?.toLocaleString()}</div>
                </div>

                {c.deductions > 0 && (
                  <div style={{ textAlign: 'center', minWidth: 100 }}>
                    <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Deducted</div>
                    <div style={{ color: '#EF5350', fontWeight: 600, fontSize: '0.88rem' }}>-Rs.{c.deductions?.toLocaleString()}</div>
                  </div>
                )}

                <div style={{ textAlign: 'center', minWidth: 110 }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Final Paid</div>
                  <div style={{ color: statusColor(c.status), fontWeight: 800, fontSize: '1rem', fontFamily: 'var(--font-heading)' }}>
                    Rs.{c.finalAmount?.toLocaleString()}
                  </div>
                </div>

                <div style={{ textAlign: 'center', minWidth: 80 }}>
                  <div style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>Method</div>
                  <div style={{ fontSize: '0.8rem' }}>{c.salaryType === 'online' ? '🏦' : '💵'}</div>
                </div>

                <span style={{
                  padding: '4px 14px', borderRadius: 10, fontSize: '0.75rem', fontWeight: 700,
                  background: statusBg(c.status), color: statusColor(c.status),
                  border: `1px solid ${statusColor(c.status)}40`
                }}>
                  {c.status === 'claimed' ? '✅ Claimed' : c.status}
                </span>

                {c.claimedAt && (
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', minWidth: 90, textAlign: 'right' }}>
                    {new Date(c.claimedAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short' })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

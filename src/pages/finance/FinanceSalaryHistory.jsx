import { useState, useEffect, useCallback } from 'react';
import { FaHistory, FaCheckCircle, FaClock, FaMoneyBillWave } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

const statusColor = (s) => {
  if (s === 'claimed') return { color: '#66BB6A', bg: 'rgba(102,187,106,0.12)', border: 'rgba(102,187,106,0.3)' };
  if (s === 'sent')    return { color: '#42A5F5', bg: 'rgba(66,165,245,0.12)',   border: 'rgba(66,165,245,0.3)'  };
  return                      { color: '#FFA726', bg: 'rgba(255,167,38,0.12)',   border: 'rgba(255,167,38,0.3)'  };
};

export default function FinanceSalaryHistory() {
  const [cycles, setCycles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all'); // 'all' | 'sent' | 'claimed'

  const token = localStorage.getItem('financeToken') || localStorage.getItem('adminToken');

  const fetchHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await API.get('/salary/mine', {
        headers: { Authorization: `Bearer ${token}` }
      });
      setCycles(res.data.data || []);
    } catch {
      toast.error('Failed to load salary history');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => { fetchHistory(); }, [fetchHistory]);

  const handleClaim = async (id) => {
    try {
      await API.put(`/salary/${id}/claim`, {}, { headers: { Authorization: `Bearer ${token}` } });
      toast.success('Salary confirmed!');
      fetchHistory();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Failed to confirm');
    }
  };

  const filtered = filter === 'all' ? cycles : cycles.filter(c => c.status === filter);

  const totalClaimed = cycles.filter(c => c.status === 'claimed').reduce((s, c) => s + (c.finalAmount || 0), 0);
  const totalSent    = cycles.filter(c => c.status === 'sent').reduce((s, c) => s + (c.finalAmount || 0), 0);
  const totalAll     = cycles.reduce((s, c) => s + (c.finalAmount || 0), 0);

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <FaHistory /> Salary History
        </h2>
      </div>

      {/* Summary Cards */}
      <div className="row g-3 mb-4" data-aos="fade-up">
        <div className="col-md-4">
          <div className="glass-card p-4" style={{
            background: 'linear-gradient(135deg, rgba(212,168,83,0.1) 0%, rgba(212,168,83,0.02) 100%)',
            border: '1px solid rgba(212,168,83,0.3)',
            borderLeft: '4px solid #D4A853',
            boxShadow: '0 8px 32px rgba(212,168,83,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(212,168,83,0.2)', color: '#D4A853', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FaMoneyBillWave size={16} />
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Total Earned</div>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 900, color: '#D4A853', fontFamily: 'var(--font-heading)' }}>
              Rs. {totalAll.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: 4 }}>Across {cycles.length} cycles</div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="glass-card p-4" style={{
            background: 'linear-gradient(135deg, rgba(66,165,245,0.1) 0%, rgba(66,165,245,0.02) 100%)',
            border: '1px solid rgba(66,165,245,0.3)',
            borderLeft: '4px solid #42A5F5',
            boxShadow: '0 8px 32px rgba(66,165,245,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(66,165,245,0.2)', color: '#42A5F5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FaClock size={16} />
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Pending</div>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 900, color: '#42A5F5', fontFamily: 'var(--font-heading)' }}>
              Rs. {totalSent.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#42A5F5', marginTop: 4, fontWeight: 600 }}>⚡ Awaiting your claim</div>
          </div>
        </div>

        <div className="col-md-4">
          <div className="glass-card p-4" style={{
            background: 'linear-gradient(135deg, rgba(102,187,106,0.1) 0%, rgba(102,187,106,0.02) 100%)',
            border: '1px solid rgba(102,187,106,0.3)',
            borderLeft: '4px solid #66BB6A',
            boxShadow: '0 8px 32px rgba(102,187,106,0.05)'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8 }}>
              <div style={{ width: 32, height: 32, borderRadius: 8, background: 'rgba(102,187,106,0.2)', color: '#66BB6A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <FaCheckCircle size={16} />
              </div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: 1, fontWeight: 700 }}>Received</div>
            </div>
            <div style={{ fontSize: '2rem', fontWeight: 900, color: '#66BB6A', fontFamily: 'var(--font-heading)' }}>
              Rs. {totalClaimed.toLocaleString()}
            </div>
            <div style={{ fontSize: '0.8rem', color: '#66BB6A', marginTop: 4, fontWeight: 600 }}>✅ Successfully claimed</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="glass-card p-4" data-aos="fade-up">
        <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
          {[
            { key: 'all',     label: 'All Salaries',  count: cycles.length },
            { key: 'sent',    label: 'Pending',        count: cycles.filter(c => c.status === 'sent').length },
            { key: 'claimed', label: 'Claimed',        count: cycles.filter(c => c.status === 'claimed').length },
          ].map(tab => (
            <button key={tab.key} onClick={() => setFilter(tab.key)} style={{
              padding: '8px 18px', borderRadius: 10, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer',
              transition: 'all 0.2s',
              background: filter === tab.key ? 'rgba(212,168,83,0.2)' : 'transparent',
              border: `1.5px solid ${filter === tab.key ? 'rgba(212,168,83,0.6)' : 'var(--glass-border)'}`,
              color: filter === tab.key ? '#D4A853' : 'var(--text-muted)',
            }}>
              {tab.label} <span style={{ fontSize: '0.72rem', opacity: 0.75 }}>({tab.count})</span>
            </button>
          ))}
        </div>

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-gold" /></div>
        ) : filtered.length === 0 ? (
          <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: '48px 0' }}>
            <FaMoneyBillWave style={{ fontSize: '2rem', marginBottom: 12, opacity: 0.4 }} />
            <div>No salary records found</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {filtered.map((c) => {
              const st = statusColor(c.status);
              const monthName = `${MONTHS[(c.month || 1) - 1]} ${c.year}`;
              return (
                <div key={c._id} style={{
                  background: 'var(--glass-bg)',
                  border: `1px solid ${st.border}`,
                  borderRadius: 14,
                  padding: '18px 20px',
                  display: 'flex',
                  flexWrap: 'wrap',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  gap: 14,
                  transition: 'transform 0.2s',
                }}>
                  {/* Left: Month + Info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                    <div style={{
                      width: 52, height: 52, borderRadius: 12,
                      background: st.bg, border: `1px solid ${st.border}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      color: st.color, fontSize: '1.4rem'
                    }}>
                      {c.status === 'claimed' ? <FaCheckCircle /> : <FaClock />}
                    </div>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>{monthName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {c.salaryType === 'online' ? '🏦 Online Transfer' : '💵 Cash'} &nbsp;·&nbsp;
                        {c.sentAt ? `Sent: ${new Date(c.sentAt).toLocaleDateString('en-PK')}` : 'Not sent yet'}
                      </div>
                      {c.deductionNote && (
                        <div style={{ fontSize: '0.72rem', color: '#EF5350', marginTop: 3 }}>⚠ {c.deductionNote}</div>
                      )}
                      {c.adminNote && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>📝 {c.adminNote}</div>
                      )}
                    </div>
                  </div>

                  {/* Right: Amount + Status + Claim */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
                    <div style={{ textAlign: 'right' }}>
                      {c.amount !== c.finalAmount && (
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textDecoration: 'line-through' }}>
                          Rs. {(c.amount || 0).toLocaleString()}
                        </div>
                      )}
                      <div style={{ fontWeight: 900, fontSize: '1.25rem', color: st.color, fontFamily: 'var(--font-heading)' }}>
                        Rs. {(c.finalAmount || 0).toLocaleString()}
                      </div>
                      {c.deductions > 0 && (
                        <div style={{ fontSize: '0.7rem', color: '#EF5350' }}>
                          −Rs. {c.deductions.toLocaleString()} deducted
                        </div>
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700,
                        background: st.bg, border: `1px solid ${st.border}`, color: st.color,
                        textTransform: 'capitalize'
                      }}>
                        {c.status === 'claimed' ? '✅ Claimed' : c.status === 'sent' ? '📨 Sent' : '⏳ Pending'}
                      </span>
                      {c.status === 'sent' && (
                        <button onClick={() => handleClaim(c._id)} style={{
                          background: 'linear-gradient(135deg, #66BB6A, #43A047)',
                          color: '#fff', border: 'none', borderRadius: 8,
                          padding: '6px 14px', cursor: 'pointer', fontWeight: 700, fontSize: '0.78rem',
                        }}>
                          Confirm Receipt
                        </button>
                      )}
                      {c.status === 'claimed' && c.claimedAt && (
                        <div style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>
                          on {new Date(c.claimedAt).toLocaleDateString('en-PK')}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

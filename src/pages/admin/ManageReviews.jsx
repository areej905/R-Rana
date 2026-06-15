// Admin Reviews Management — View, Approve & Delete customer reviews
import { useState, useEffect } from 'react';
import { FaStar, FaCheck, FaTrash, FaEye, FaEyeSlash } from 'react-icons/fa';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const getToken = () => localStorage.getItem('adminToken');
const authHeader = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

function StarDisplay({ rating }) {
  return (
    <span style={{ color: '#D4A853', letterSpacing: 2 }}>
      {[1, 2, 3, 4, 5].map(n => (
        <FaStar key={n} size={12} style={{ opacity: rating >= n ? 1 : 0.2 }} />
      ))}
    </span>
  );
}

export default function ManageReviews() {
  const [reviews,  setReviews]  = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [filter, setFilter] = useState('pending'); // 'pending' | 'approved' | 'all'
  const [typeFilter, setTypeFilter] = useState('all'); // 'all' | 'service' | 'product'

  const fetchReviews = async () => {
    setLoading(true);
    try {
      const params = {};
      if (filter !== 'all')         params.isApproved = filter === 'approved' ? 'true' : 'false';
      if (typeFilter !== 'all')     params.targetType = typeFilter;
      const res = await API.get('/customer/admin/reviews', { ...authHeader(), params });
      setReviews(res.data.data || []);
    } catch { toast.error('Failed to load reviews'); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchReviews(); }, [filter, typeFilter]);

  const approveReview = async (id) => {
    try {
      await API.put(`/customer/admin/reviews/${id}/approve`, {}, authHeader());
      toast.success('Review approved! Now live on website ✅');
      fetchReviews();
    } catch { toast.error('Failed to approve'); }
  };

  const deleteReview = async (id) => {
    if (!window.confirm('Delete this review permanently?')) return;
    try {
      await API.delete(`/customer/admin/reviews/${id}`, authHeader());
      toast.success('Review deleted');
      fetchReviews();
    } catch { toast.error('Failed to delete'); }
  };

  const pendingCount = reviews.filter(r => !r.isApproved).length;
  const approvedCount = reviews.filter(r => r.isApproved).length;

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Manage Reviews</h2>
        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 8 }}>
          <span style={{ padding: '4px 14px', borderRadius: 20, background: 'rgba(255,183,77,0.12)', color: '#FFB74D', border: '1px solid rgba(255,183,77,0.3)', fontSize: '0.8rem', fontWeight: 700 }}>
            ⏳ {pendingCount} Pending Approval
          </span>
          <span style={{ padding: '4px 14px', borderRadius: 20, background: 'rgba(102,187,106,0.12)', color: '#66BB6A', border: '1px solid rgba(102,187,106,0.3)', fontSize: '0.8rem', fontWeight: 700 }}>
            ✅ {approvedCount} Live on Website
          </span>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="glass-card p-3 mb-4" data-aos="fade-up">
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Status filter */}
          <div style={{ display: 'flex', gap: 6, marginRight: 16 }}>
            {['pending', 'approved', 'all'].map(f => (
              <button key={f} onClick={() => setFilter(f)}
                style={{ padding: '6px 14px', borderRadius: 20, border: `1px solid ${filter === f ? 'var(--accent-rose)' : 'var(--glass-border)'}`, background: filter === f ? 'rgba(232,160,180,0.15)' : 'transparent', color: filter === f ? 'var(--accent-rose)' : 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer', textTransform: 'capitalize' }}>
                {f === 'pending' ? '⏳ Pending' : f === 'approved' ? '✅ Approved' : '📋 All'}
              </button>
            ))}
          </div>
          {/* Type filter */}
          <div style={{ display: 'flex', gap: 6 }}>
            {['all', 'service', 'product'].map(t => (
              <button key={t} onClick={() => setTypeFilter(t)}
                style={{ padding: '6px 14px', borderRadius: 20, border: `1px solid ${typeFilter === t ? '#D4A853' : 'var(--glass-border)'}`, background: typeFilter === t ? 'rgba(212,168,83,0.12)' : 'transparent', color: typeFilter === t ? '#D4A853' : 'var(--text-muted)', fontSize: '0.8rem', cursor: 'pointer', textTransform: 'capitalize' }}>
                {t === 'all' ? 'All Types' : t === 'service' ? '💅 Services' : '📦 Products'}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Reviews Grid */}
      {loading ? (
        <div style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 48 }}>Loading reviews…</div>
      ) : reviews.length === 0 ? (
        <div className="glass-card p-5" style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '3rem', marginBottom: 12 }}>⭐</div>
          <p style={{ color: 'var(--text-muted)' }}>No reviews found for this filter.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
          {reviews.map(r => (
            <div key={r._id} data-aos="fade-up"
              style={{ background: 'var(--glass-bg)', border: `1px solid ${r.isApproved ? 'rgba(102,187,106,0.25)' : 'rgba(255,183,77,0.25)'}`, borderLeft: `4px solid ${r.isApproved ? '#66BB6A' : '#FFB74D'}`, borderRadius: 16, padding: '18px 20px' }}>

              {/* Status badge */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
                <span style={{ padding: '3px 10px', borderRadius: 12, background: r.isApproved ? 'rgba(102,187,106,0.12)' : 'rgba(255,183,77,0.12)', color: r.isApproved ? '#66BB6A' : '#FFB74D', fontSize: '0.72rem', fontWeight: 700, border: `1px solid ${r.isApproved ? 'rgba(102,187,106,0.3)' : 'rgba(255,183,77,0.3)'}` }}>
                  {r.isApproved ? '✅ Live' : '⏳ Pending Approval'}
                </span>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {r.targetType === 'service' ? '💅 Service' : '📦 Product'}
                </span>
              </div>

              {/* Target name + rating */}
              <div style={{ fontWeight: 700, fontSize: '0.95rem', marginBottom: 6, color: 'var(--text-primary)' }}>
                {r.targetName}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
                <StarDisplay rating={r.rating} />
                <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{r.rating}/5</span>
              </div>

              {/* Comment */}
              {r.comment && (
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', fontStyle: 'italic', marginBottom: 12, lineHeight: 1.55, borderLeft: '2px solid rgba(212,168,83,0.3)', paddingLeft: 10 }}>
                  "{r.comment}"
                </p>
              )}

              {/* Customer info + date */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 8 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 30, height: 30, borderRadius: '50%', background: 'linear-gradient(135deg,#E8A0B4,#C4748A)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.8rem', color: '#fff', flexShrink: 0 }}>
                    {r.customerName?.[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.82rem' }}>{r.customerName}</div>
                    {(r.orderId || r.bookingId) && (
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', fontFamily: 'monospace' }}>
                        {r.orderId || r.bookingId}
                      </div>
                    )}
                  </div>
                </div>
                <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                  {new Date(r.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' })}
                </div>
              </div>

              {/* Actions */}
              <div style={{ display: 'flex', gap: 8 }}>
                {!r.isApproved && (
                  <button onClick={() => approveReview(r._id)}
                    style={{ flex: 1, padding: '9px', background: 'linear-gradient(135deg,#66BB6A,#43A047)', border: 'none', color: '#fff', borderRadius: 10, fontWeight: 700, fontSize: '0.82rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <FaCheck size={11} /> Approve & Go Live
                  </button>
                )}
                {r.isApproved && (
                  <div style={{ flex: 1, padding: '9px', background: 'rgba(102,187,106,0.08)', border: '1px solid rgba(102,187,106,0.2)', borderRadius: 10, color: '#66BB6A', fontWeight: 700, fontSize: '0.82rem', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
                    <FaEye size={11} /> Showing on Website
                  </div>
                )}
                <button onClick={() => deleteReview(r._id)}
                  style={{ padding: '9px 12px', background: 'rgba(239,83,80,0.08)', border: '1px solid rgba(239,83,80,0.2)', color: '#EF5350', borderRadius: 10, cursor: 'pointer' }}
                  title="Delete Review">
                  <FaTrash size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

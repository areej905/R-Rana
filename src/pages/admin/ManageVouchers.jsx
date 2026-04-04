import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaToggleOn, FaToggleOff, FaCopy, FaCheck, FaGift, FaStar } from 'react-icons/fa';
import { MdCardGiftcard, MdCelebration } from 'react-icons/md';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

const EVENT_OPTIONS = [
  { value: 'eid', label: '🌙 Eid Mubarak', color: '#6DBE6D', accent: '#FFD700', bg: 'linear-gradient(135deg, #0D2137 0%, #1A3A2A 60%, #0D2137 100%)' },
  { value: 'newyear', label: '🎆 Happy New Year', color: '#FFD700', accent: '#00CED1', bg: 'linear-gradient(135deg, #0A0A1A 0%, #1A1040 60%, #0A0A1A 100%)' },
  { value: 'independence', label: '🇵🇰 Independence Day', color: '#4CAF50', accent: '#FFFFFF', bg: 'linear-gradient(135deg, #053C1A 0%, #0B5C2A 60%, #053C1A 100%)' },
  { value: 'christmas', label: '🎄 Christmas', color: '#FF5252', accent: '#FFD700', bg: 'linear-gradient(135deg, #0D200D 0%, #1A3A1A 60%, #0D200D 100%)' },
  { value: 'holiday', label: '🎉 Public Holiday', color: '#E8A0B4', accent: '#D4A853', bg: 'linear-gradient(135deg, #1C0A1A 0%, #2A1228 60%, #1C0A1A 100%)' },
  { value: 'custom', label: '✨ Custom Event', color: '#E8A0B4', accent: '#D4A853', bg: 'linear-gradient(135deg, #1C0A1A 0%, #2A1228 60%, #1C0A1A 100%)' },
];

const getEventConfig = (type) => EVENT_OPTIONS.find(e => e.value === type) || EVENT_OPTIONS[5];

const defaultBg = EVENT_OPTIONS[5].bg;

function VoucherCardPreview({ v, eventCfg }) {
  const bg = eventCfg?.bg || defaultBg;
  const accentClr = v.accentColor || eventCfg?.accent || '#E8A0B4';
  const labelClr = eventCfg?.color || '#E8A0B4';
  const isExpired = v.validTo && new Date(v.validTo) < new Date();
  const isActive = v.isEnabled && !isExpired;

  return (
    <div style={{
      background: bg,
      borderRadius: 16,
      overflow: 'hidden',
      position: 'relative',
      boxShadow: isActive ? `0 8px 40px rgba(0,0,0,0.5), 0 0 0 1px ${accentClr}22` : '0 4px 20px rgba(0,0,0,0.4)',
      border: `1px solid ${accentClr}33`,
      transition: 'all 0.3s',
      opacity: !v.isEnabled ? 0.55 : 1,
    }}>
      {/* Decorative leaf/floral overlay */}
      <div style={{
        position: 'absolute', top: 0, right: 0, width: 140, height: 140,
        opacity: 0.12, pointerEvents: 'none', overflow: 'hidden'
      }}>
        <svg viewBox="0 0 200 200" style={{ width: '100%', height: '100%', fill: accentClr }}>
          <path d="M170 10 C130 50, 80 40, 60 90 C40 140, 70 180, 120 170 C170 160, 200 130, 200 80 C200 30, 170 10 170 10Z" />
          <circle cx="160" cy="30" r="8" opacity="0.6" />
          <circle cx="140" cy="10" r="5" opacity="0.5" />
          <path d="M180 60 C160 80, 140 70, 130 100 C120 130, 140 155, 165 145" strokeWidth="2" stroke={accentClr} fill="none" opacity="0.4" />
        </svg>
      </div>

      {/* Left photo strip */}
      <div style={{ display: 'flex', minHeight: 180 }}>
        <div style={{
          width: '38%', position: 'relative', overflow: 'hidden',
          background: 'rgba(0,0,0,0.3)',
          clipPath: 'polygon(0 0, 85% 0, 100% 100%, 0 100%)'
        }}>
          {v.imageUrl ? (
            <img src={v.imageUrl} alt="voucher" style={{
              width: '100%', height: '100%', objectFit: 'cover',
              transform: 'scale(1.08)', opacity: 0.85
            }} />
          ) : (
            <div style={{
              width: '100%', height: '100%', minHeight: 180,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              color: accentClr, opacity: 0.6, gap: 8
            }}>
              <MdCardGiftcard size={40} />
              <span style={{ fontSize: '0.65rem', textAlign: 'center', padding: '0 8px' }}>Add Image</span>
            </div>
          )}
          {/* Sale badge */}
          <div style={{
            position: 'absolute', top: 14, left: 12,
            background: accentClr, color: '#1C0A1A',
            borderRadius: 6, padding: '3px 10px',
            fontSize: '0.72rem', fontWeight: 800, letterSpacing: 1,
            boxShadow: `0 2px 8px ${accentClr}55`
          }}>Sale!</div>
        </div>

        {/* Right content */}
        <div style={{ flex: 1, padding: '14px 16px 12px 10px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
          {/* Salon logo row */}
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', marginBottom: 6 }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ color: accentClr, fontSize: '0.6rem', letterSpacing: 2, textTransform: 'uppercase', opacity: 0.8 }}>✦ Beauty Salon</div>
            </div>
            <div style={{
              marginLeft: 6, width: 28, height: 28, borderRadius: '50%',
              border: `1.5px solid ${accentClr}66`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: accentClr, fontSize: 11
            }}>✿</div>
          </div>

          {/* Event label */}
          <div style={{
            fontFamily: 'Georgia, serif', fontStyle: 'italic',
            color: labelClr, fontSize: '0.95rem', fontWeight: 600,
            marginBottom: 2, textShadow: `0 0 20px ${labelClr}88`
          }}>
            {v.eventLabel || getEventConfig(v.eventType)?.label?.replace(/^[^\s]+\s/, '') || 'Special Event'}
          </div>

          {/* Main title */}
          <div style={{
            fontSize: '1.55rem', fontWeight: 900, color: '#FFFFFF',
            letterSpacing: '-0.5px', lineHeight: 1.1,
            textTransform: 'uppercase', marginBottom: 2
          }}>
            {v.title || 'SUPER SALE'}
          </div>
          <div style={{
            fontSize: '1.05rem', fontWeight: 700, color: accentClr,
            letterSpacing: 1, marginBottom: 8
          }}>
            {v.discountValue || 0}{v.discountType === 'percentage' ? '%' : ' Rs.'} DISCOUNT
          </div>

          {/* Wave decoration */}
          <div style={{ marginBottom: 6, opacity: 0.5 }}>
            <svg viewBox="0 0 80 12" style={{ width: 60, height: 8 }}>
              <path d="M0 6 Q10 0 20 6 Q30 12 40 6 Q50 0 60 6 Q70 12 80 6" fill="none" stroke={accentClr} strokeWidth="1.5" />
            </svg>
          </div>

          {/* Tagline */}
          <p style={{ color: 'rgba(255,255,255,0.65)', fontSize: '0.65rem', lineHeight: 1.4, margin: 0, marginBottom: 8 }}>
            {v.tagline || 'celebrate with us'}
          </p>

          {/* Footer row */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <div style={{
              background: 'rgba(255,255,255,0.08)', borderRadius: 6,
              padding: '3px 10px', border: `1px solid ${accentClr}33`,
              fontFamily: 'monospace', fontSize: '0.78rem', fontWeight: 700,
              color: accentClr, letterSpacing: 2
            }}>
              {v.code || 'CODE'}
            </div>
            <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.58rem' }}>
              {v.validTo ? new Date(v.validTo).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' }) : 'Valid till —'}
            </div>
          </div>
        </div>
      </div>

      {/* Status overlays */}
      {!v.isEnabled && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.55)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: 16, zIndex: 2
        }}>
          <span style={{ color: '#EF5350', border: '2px solid #EF5350', borderRadius: 8, padding: '4px 18px', fontWeight: 800, fontSize: '0.9rem', letterSpacing: 2, transform: 'rotate(-12deg)' }}>DISABLED</span>
        </div>
      )}
      {isExpired && v.isEnabled && (
        <div style={{
          position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center',
          borderRadius: 16, zIndex: 2
        }}>
          <span style={{ color: '#FF8A65', border: '2px solid #FF8A65', borderRadius: 8, padding: '4px 18px', fontWeight: 800, fontSize: '0.9rem', letterSpacing: 2, transform: 'rotate(-12deg)' }}>EXPIRED</span>
        </div>
      )}
    </div>
  );
}


const emptyForm = {
  title: '', code: '', eventType: 'eid', eventLabel: '', tagline: '',
  discountType: 'percentage', discountValue: '', minOrderAmount: '',
  maxUses: '', validFrom: '', validTo: '',
  imageUrl: '', bgColor: '#1C1528', accentColor: '#E8A0B4', isEnabled: true, status: 'active'
};

export default function ManageVouchers() {
  const [vouchers, setVouchers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [copiedCode, setCopiedCode] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [previewEventCfg, setPreviewEventCfg] = useState(getEventConfig('eid'));

  useEffect(() => { fetchVouchers(); }, []);

  useEffect(() => {
    setPreviewEventCfg(getEventConfig(form.eventType));
  }, [form.eventType]);

  const fetchVouchers = async () => {
    try {
      const res = await API.get('/vouchers/admin');
      setVouchers(res.data.data || res.data);
    } catch (err) {
      toast.error('Failed to load vouchers');
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm);
    setShowModal(true);
  };

  const openEdit = (v) => {
    setEditingId(v._id);
    setForm({
      title: v.title || '',
      code: v.code || '',
      eventType: v.eventType || 'custom',
      eventLabel: v.eventLabel || '',
      tagline: v.tagline || '',
      discountType: v.discountType || 'percentage',
      discountValue: String(v.discountValue || ''),
      minOrderAmount: String(v.minOrderAmount || ''),
      maxUses: String(v.maxUses || ''),
      validFrom: v.validFrom ? v.validFrom.split('T')[0] : '',
      validTo: v.validTo ? v.validTo.split('T')[0] : '',
      imageUrl: v.imageUrl || '',
      bgColor: v.bgColor || '#1C1528',
      accentColor: v.accentColor || '#E8A0B4',
      isEnabled: v.isEnabled !== false,
      status: v.status || 'active'
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title) return toast.warn('Voucher title is required');
    if (!form.code) return toast.warn('Voucher code is required');
    if (!form.validFrom || !form.validTo) return toast.warn('Valid date range is required');

    const payload = {
      ...form,
      discountValue: Number(form.discountValue || 0),
      minOrderAmount: Number(form.minOrderAmount || 0),
      maxUses: Number(form.maxUses || 0),
    };

    try {
      if (editingId) {
        await API.put(`/vouchers/${editingId}`, payload);
        toast.success('Voucher updated!');
      } else {
        await API.post('/vouchers', payload);
        toast.success('Voucher created!');
      }
      fetchVouchers();
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save voucher');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this voucher permanently?')) return;
    try {
      await API.delete(`/vouchers/${id}`);
      toast.success('Voucher deleted!');
      fetchVouchers();
    } catch (err) {
      toast.error('Failed to delete voucher');
    }
  };

  const handleToggle = async (voucher) => {
    setTogglingId(voucher._id);
    try {
      await API.put(`/vouchers/${voucher._id}`, { isEnabled: !voucher.isEnabled });
      toast.success(`Voucher ${!voucher.isEnabled ? 'enabled' : 'disabled'}!`);
      fetchVouchers();
    } catch (err) {
      toast.error('Failed to update voucher status');
    } finally {
      setTogglingId(null);
    }
  };

  const copyCode = (code) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success('Code copied!');
    setTimeout(() => setCopiedCode(''), 2000);
  };

  const isExpired = (v) => v.validTo && new Date(v.validTo) < new Date();

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
      <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
    </div>
  );

  return (
    <div>
      {/* Header */}
      <div className="topbar">
        <div>
          <h2 className="gradient-heading-sm">🎟 Voucher Cards</h2>
          <p style={{ color: 'var(--text-muted)', fontSize: '0.82rem', margin: 0 }}>
            Eid, New Year, Holiday & event-based voucher cards
          </p>
        </div>
        <button className="btn-gold d-flex align-items-center gap-2" onClick={openAdd}>
          <FaPlus /> Create Voucher
        </button>
      </div>

      {/* Stats row */}
      <div className="row g-3 mb-4" data-aos="fade-up">
        {[
          { label: 'Total', val: vouchers.length, color: '#E8A0B4' },
          { label: 'Active', val: vouchers.filter(v => v.isEnabled && !isExpired(v)).length, color: '#66BB6A' },
          { label: 'Disabled', val: vouchers.filter(v => !v.isEnabled).length, color: '#EF5350' },
          { label: 'Expired', val: vouchers.filter(v => isExpired(v)).length, color: '#FF8A65' },
        ].map((s, i) => (
          <div key={i} className="col-6 col-lg-3">
            <div className="stat-card" style={{ textAlign: 'center', borderLeft: `3px solid ${s.color}` }}>
              <div style={{ fontSize: '1.8rem', fontWeight: 700, color: s.color }}>{s.val}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>{s.label}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Voucher cards grid */}
      <div className="row g-4">
        {vouchers.map((v, i) => {
          const cfg = getEventConfig(v.eventType);
          return (
            <div key={v._id} className="col-lg-6 col-xl-4" data-aos="zoom-in" data-aos-delay={i * 80}>
              <div style={{
                background: 'var(--glass-bg)',
                border: '1px solid var(--glass-border)',
                borderRadius: 18,
                padding: 0,
                overflow: 'hidden',
                transition: 'transform 0.3s, box-shadow 0.3s',
              }}
                onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-4px)'}
                onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
              >
                {/* Card preview */}
                <VoucherCardPreview v={v} eventCfg={cfg} />

                {/* Controls */}
                <div style={{ padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
                  {/* Code + copy */}
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        background: 'rgba(212,168,83,0.1)', border: '1px solid rgba(212,168,83,0.25)',
                        borderRadius: 6, padding: '4px 12px',
                        fontFamily: 'monospace', fontWeight: 700,
                        color: 'var(--accent-gold)', letterSpacing: 2, fontSize: '0.85rem'
                      }}>{v.code}</span>
                      <button onClick={() => copyCode(v.code)} style={{
                        background: 'none', border: 'none', cursor: 'pointer',
                        color: copiedCode === v.code ? '#66BB6A' : 'var(--text-muted)', fontSize: '0.9rem'
                      }} title="Copy code">
                        {copiedCode === v.code ? <FaCheck /> : <FaCopy />}
                      </button>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem' }}>
                        {v.isEnabled ? 'Enabled' : 'Disabled'}
                      </span>
                      <button
                        onClick={() => handleToggle(v)}
                        disabled={togglingId === v._id}
                        title={v.isEnabled ? 'Disable Voucher' : 'Enable Voucher'}
                        style={{
                          background: 'none', border: 'none', cursor: 'pointer',
                          fontSize: '1.5rem', color: v.isEnabled ? '#66BB6A' : '#EF5350',
                          transition: 'transform 0.2s, color 0.2s',
                          transform: togglingId === v._id ? 'scale(0.85)' : 'scale(1)'
                        }}
                      >
                        {v.isEnabled ? <FaToggleOn /> : <FaToggleOff />}
                      </button>
                    </div>
                  </div>

                  {/* Meta info */}
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                    <span className="badge-rose">{cfg?.label}</span>
                    {v.usedCount > 0 && <span style={{ color: 'var(--accent-gold)' }}>Used: {v.usedCount}x</span>}
                    {v.maxUses > 0 && <span>Max: {v.maxUses}</span>}
                    {v.minOrderAmount > 0 && <span>Min: Rs.{v.minOrderAmount?.toLocaleString()}</span>}
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button onClick={() => openEdit(v)} className="btn-outline-gold flex-grow-1" style={{ padding: '7px', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, fontSize: '0.82rem' }}>
                      <FaEdit /> Edit
                    </button>
                    <button onClick={() => handleDelete(v._id)} style={{
                      background: 'rgba(198,40,40,0.08)', border: '1px solid rgba(198,40,40,0.2)',
                      color: '#C62828', borderRadius: 50, padding: '7px 14px',
                      cursor: 'pointer', flex: 'none', display: 'flex', alignItems: 'center'
                    }}>
                      <FaTrash />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {vouchers.length === 0 && (
          <div className="col-12 text-center" style={{ color: 'var(--text-muted)', padding: '60px 40px' }}>
            <MdCelebration size={48} style={{ opacity: 0.3, marginBottom: 12 }} />
            <p>No vouchers yet. Create your first event voucher!</p>
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark" size="xl">
        <Modal.Header closeButton>
          <Modal.Title style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <FaGift style={{ color: 'var(--accent-rose)' }} />
            {editingId ? 'Edit Voucher' : 'Create Event Voucher'}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ maxHeight: '75vh', overflowY: 'auto' }}>
          <div className="row g-4">
            {/* Left: Form */}
            <div className="col-lg-7">
              <div className="row g-3">
                {/* Event Type */}
                <div className="col-12">
                  <label className="form-label-gold">🎉 Event Type</label>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 6 }}>
                    {EVENT_OPTIONS.map(opt => (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => setForm({ ...form, eventType: opt.value })}
                        style={{
                          padding: '6px 14px', borderRadius: 20,
                          border: form.eventType === opt.value ? `1.5px solid ${opt.color}` : '1px solid rgba(255,255,255,0.12)',
                          background: form.eventType === opt.value ? `${opt.color}18` : 'rgba(255,255,255,0.04)',
                          color: form.eventType === opt.value ? opt.color : 'var(--text-muted)',
                          cursor: 'pointer', fontSize: '0.78rem', fontWeight: form.eventType === opt.value ? 700 : 400,
                          transition: 'all 0.2s'
                        }}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title */}
                <div className="col-md-6">
                  <label className="form-label-gold">Card Title / Heading</label>
                  <input
                    className="form-control form-control-dark"
                    placeholder="e.g. SUPER SALE, EID SPECIAL"
                    value={form.title}
                    onChange={e => setForm({ ...form, title: e.target.value })}
                  />
                </div>

                {/* Event Label */}
                <div className="col-md-6">
                  <label className="form-label-gold">Event Label (cursive text)</label>
                  <input
                    className="form-control form-control-dark"
                    placeholder="e.g. Eid Mubarak 2025"
                    value={form.eventLabel}
                    onChange={e => setForm({ ...form, eventLabel: e.target.value })}
                  />
                </div>

                {/* Voucher Code */}
                <div className="col-md-6">
                  <label className="form-label-gold">Voucher Code (auto uppercase)</label>
                  <input
                    className="form-control form-control-dark"
                    placeholder="e.g. EID2025"
                    value={form.code}
                    onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
                    style={{ fontFamily: 'monospace', letterSpacing: 2, fontWeight: 700 }}
                  />
                </div>

                {/* Discount */}
                <div className="col-md-3">
                  <label className="form-label-gold">Discount Type</label>
                  <select className="form-select form-select-dark" value={form.discountType} onChange={e => setForm({ ...form, discountType: e.target.value })}>
                    <option value="percentage">% Percentage</option>
                    <option value="fixed">Rs. Fixed</option>
                  </select>
                </div>
                <div className="col-md-3">
                  <label className="form-label-gold">Discount Value</label>
                  <input type="number" className="form-control form-control-dark" value={form.discountValue} onChange={e => setForm({ ...form, discountValue: e.target.value })} placeholder="e.g. 20" />
                </div>

                {/* Validity Dates */}
                <div className="col-md-6">
                  <label className="form-label-gold">Valid From</label>
                  <input type="date" className="form-control form-control-dark" value={form.validFrom} onChange={e => setForm({ ...form, validFrom: e.target.value })} />
                </div>
                <div className="col-md-6">
                  <label className="form-label-gold">Valid To</label>
                  <input type="date" className="form-control form-control-dark" value={form.validTo} onChange={e => setForm({ ...form, validTo: e.target.value })} />
                </div>

                {/* Min Order & Max Uses */}
                <div className="col-md-6">
                  <label className="form-label-gold">Min Order Amount (Rs.)</label>
                  <input type="number" className="form-control form-control-dark" value={form.minOrderAmount} onChange={e => setForm({ ...form, minOrderAmount: e.target.value })} placeholder="0 = no minimum" />
                </div>
                <div className="col-md-6">
                  <label className="form-label-gold">Max Uses</label>
                  <input type="number" className="form-control form-control-dark" value={form.maxUses} onChange={e => setForm({ ...form, maxUses: e.target.value })} placeholder="0 = unlimited" />
                </div>

                {/* Tagline */}
                <div className="col-12">
                  <label className="form-label-gold">Tagline / Description (small text on card)</label>
                  <input
                    className="form-control form-control-dark"
                    placeholder="e.g. Celebrate with a glow-up this Eid!"
                    value={form.tagline}
                    onChange={e => setForm({ ...form, tagline: e.target.value })}
                  />
                </div>

                {/* Image URL */}
                <div className="col-12">
                  <label className="form-label-gold">Card Image URL (salon/event photo)</label>
                  <input
                    className="form-control form-control-dark"
                    placeholder="https://..."
                    value={form.imageUrl}
                    onChange={e => setForm({ ...form, imageUrl: e.target.value })}
                  />
                </div>

                {/* Colors */}
                <div className="col-md-6">
                  <label className="form-label-gold">Accent Color</label>
                  <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    <input type="color" value={form.accentColor} onChange={e => setForm({ ...form, accentColor: e.target.value })}
                      style={{ width: 44, height: 36, borderRadius: 8, border: '1px solid var(--glass-border)', background: 'none', cursor: 'pointer', padding: 2 }} />
                    <input className="form-control form-control-dark" value={form.accentColor} onChange={e => setForm({ ...form, accentColor: e.target.value })} style={{ fontFamily: 'monospace', fontSize: '0.85rem' }} />
                  </div>
                </div>

                {/* Status */}
                <div className="col-md-6">
                  <label className="form-label-gold">Status</label>
                  <select className="form-select form-select-dark" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
                </div>

                {/* Enable/Disable Toggle */}
                <div className="col-12">
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 14,
                    padding: '14px 16px', borderRadius: 12,
                    background: form.isEnabled ? 'rgba(102,187,106,0.08)' : 'rgba(239,83,80,0.08)',
                    border: `1px solid ${form.isEnabled ? 'rgba(102,187,106,0.2)' : 'rgba(239,83,80,0.2)'}`,
                    transition: 'all 0.3s'
                  }}>
                    <button
                      type="button"
                      onClick={() => setForm({ ...form, isEnabled: !form.isEnabled })}
                      style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '2rem', color: form.isEnabled ? '#66BB6A' : '#EF5350', display: 'flex', padding: 0 }}
                    >
                      {form.isEnabled ? <FaToggleOn /> : <FaToggleOff />}
                    </button>
                    <div>
                      <div style={{ fontWeight: 700, color: form.isEnabled ? '#66BB6A' : '#EF5350', fontSize: '0.9rem' }}>
                        {form.isEnabled ? '✓ Voucher Enabled' : '✗ Voucher Disabled'}
                      </div>
                      <div style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>
                        {form.isEnabled ? 'Customers can use this voucher code' : 'Voucher is paused — code will not work'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Right: Live Preview */}
            <div className="col-lg-5">
              <label className="form-label-gold" style={{ marginBottom: 12, display: 'block' }}>
                <FaStar style={{ color: 'var(--accent-gold)', marginRight: 6 }} />
                Live Card Preview
              </label>
              <VoucherCardPreview v={form} eventCfg={previewEventCfg} />
              <p style={{ color: 'var(--text-muted)', fontSize: '0.72rem', marginTop: 10, textAlign: 'center' }}>
                This is how the card will appear to customers
              </p>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleSave}>
            {editingId ? 'Update Voucher' : 'Create Voucher'}
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

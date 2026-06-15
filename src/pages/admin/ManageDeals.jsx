import { useState, useEffect, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash, FaUpload } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

export default function ManageDeals() {
  const [deals, setDeals] = useState(() => getCached('deals') || []);
  const [services, setServices] = useState(() => getCached('services') || []);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const imgInputRef = useRef(null);

  const [form, setForm] = useState({
    title: '', description: '', serviceCategory: '', services: [],
    discountType: 'percentage', discountValue: '', originalPrice: '',
    dealPrice: '', startDate: '', endDate: '', imageUrl: '', status: 'active'
  });

  useEffect(() => {
    fetchDeals();
    API.get('/services')
      .then(res => {
        setServices(res.data.data || res.data);
        setCached('services', res.data.data || res.data);
      });
  }, []);

  const fetchDeals = async () => {
    try {
      const res = await API.get('/deals');
      const data = res.data.data || res.data;
      setDeals(data);
      setCached('deals', data);
    } catch (err) {
      toast.error('Failed to load deals');
    }
  };

  // ── Image Upload ─────────────────────────────────────────────────────────
  const handleImageUpload = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const data = new FormData();
      data.append('image', file);
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/upload/image`, {
        method: 'POST', body: data,
      });
      const json = await res.json();
      if (!json.success && !json.url) throw new Error(json.message || 'Upload failed');
      const url = json.url || json.imageUrl || json.data?.url;
      setForm(p => ({ ...p, imageUrl: url }));
      toast.success('Image uploaded!');
    } catch (err) {
      toast.error(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({
      title: '', description: '', serviceCategory: '', services: [],
      discountType: 'percentage', discountValue: '', originalPrice: '',
      dealPrice: '', startDate: '', endDate: '', imageUrl: '', status: 'active'
    });
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (d) => {
    setEditingId(d._id);
    setForm({
      title: d.title,
      description: d.description || '',
      serviceCategory: d.serviceCategory || '',
      services: d.services?.map(sv => sv._id || sv) || [],
      discountType: d.discountType || 'percentage',
      discountValue: String(d.discountValue || ''),
      originalPrice: String(d.originalPrice || ''),
      dealPrice: String(d.dealPrice || ''),
      startDate: d.startDate ? d.startDate.split('T')[0] : '',
      endDate: d.endDate ? d.endDate.split('T')[0] : '',
      imageUrl: d.imageUrl || d.image || '',
      status: d.status || 'active'
    });
    setErrors({});
    setShowModal(true);
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const newErrors = {};
    if (!form.title.trim()) newErrors.title = 'Deal title is required';
    if (!form.discountType) newErrors.discountType = 'Select discount type';
    if (!form.serviceCategory.trim()) newErrors.serviceCategory = 'Service category is required';
    if (form.discountValue === '' || isNaN(Number(form.discountValue))) newErrors.discountValue = 'Discount value required';
    if (form.originalPrice === '' || isNaN(Number(form.originalPrice)) || Number(form.originalPrice) <= 0) newErrors.originalPrice = 'Original price required';
    if (form.dealPrice === '' || isNaN(Number(form.dealPrice)) || Number(form.dealPrice) <= 0) newErrors.dealPrice = 'Deal price required';
    if (!form.startDate) newErrors.startDate = 'Start date required';
    if (!form.endDate) newErrors.endDate = 'End date required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      toast.warn('Please fill all required fields');
      return;
    }
    const payload = {
      title: form.title,
      description: form.description || '',
      serviceCategory: form.serviceCategory || '',
      services: form.services || [],
      discountType: form.discountType || 'percentage',
      discountValue: Number(form.discountValue || 0),
      originalPrice: Number(form.originalPrice),
      dealPrice: Number(form.dealPrice),
      startDate: form.startDate,
      endDate: form.endDate,
      imageUrl: form.imageUrl || '',
      status: form.status || 'active'
    };
    try {
      if (editingId) {
        await API.put(`/deals/${editingId}`, payload);
        toast.success('Deal updated!');
      } else {
        await API.post('/deals', payload);
        toast.success('Deal added!');
      }
      fetchDeals();
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save deal');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this deal?')) return;
    setDeals(prev => prev.filter(d => d._id !== id));
    try {
      await API.delete(`/deals/${id}`);
      toast.success('Deal removed!');
    } catch (err) {
      fetchDeals();
      toast.error('Failed to delete deal');
    }
  };

  const inputClass = (field) => `form-control form-control-dark${errors[field] ? ' field-error' : ''}`;
  const selectClass = (field) => `form-select form-select-dark${errors[field] ? ' field-error' : ''}`;

  const setField = (field, value) => {
    setForm(p => ({ ...p, [field]: value }));
    setErrors(e => ({ ...e, [field]: '' }));
  };

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Manage Deals</h2>
        <button className="btn-gold d-flex align-items-center gap-2" onClick={openAdd}><FaPlus /> Add Deal</button>
      </div>

      <div className="row g-4" data-aos="fade-up">
        {deals.map((deal, i) => (
          <div key={deal._id} className="col-lg-4 col-md-6" data-aos="zoom-in" data-aos-delay={i * 80}>
            <div className="deal-card h-100">
              <div style={{ overflow: 'hidden', height: 180, position: 'relative' }}>
                {(deal.imageUrl || deal.image) ? (
                  <img src={deal.imageUrl || deal.image} alt={deal.title} className="deal-img" />
                ) : (
                  <div style={{ width: '100%', height: 220, background: 'rgba(232,160,180,0.08)', border: '1px solid rgba(232,160,180,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 40, borderRadius: '12px 12px 0 0' }}>🖼</div>
                )}
                <div className="ribbon">{deal.discountValue}{deal.discountType === 'percentage' ? '%' : ' Rs.'} OFF</div>
              </div>
              <div style={{ padding: 20 }}>
                <h5 style={{ fontFamily: 'var(--font-heading)', marginBottom: 8 }}>{deal.title}</h5>
                <div className="d-flex flex-wrap gap-1 mb-2">
                  {(Array.isArray(deal.services) ? deal.services : []).map((s, j) => (
                    <span key={j} className="badge-rose" style={{ fontSize: '0.72rem' }}>{typeof s === 'object' ? s.name : s}</span>
                  ))}
                </div>
                <div className="d-flex align-items-center gap-2 mb-2">
                  <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)', fontSize: '0.85rem' }}>Rs. {(deal.originalPrice || 0).toLocaleString()}</span>
                  <span style={{ color: 'var(--accent-rose)', fontWeight: 700, fontSize: '1.1rem' }}>Rs. {(deal.dealPrice || 0).toLocaleString()}</span>
                </div>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.78rem', marginBottom: 12 }}>
                  {deal.startDate ? new Date(deal.startDate).toLocaleDateString() : ''} — {deal.endDate ? new Date(deal.endDate).toLocaleDateString() : ''}
                </p>
                <span className={`status-badge status-${deal.status === 'expired' ? 'cancelled' : 'active'}`} style={{ marginBottom: 12, display: 'inline-block' }}>{deal.status}</span>
                <div className="d-flex gap-2 mt-2">
                  <button onClick={() => openEdit(deal)} className="btn-outline-gold flex-grow-1" style={{ padding: '8px' }}><FaEdit /></button>
                  <button onClick={() => handleDelete(deal._id)} style={{ background: 'rgba(198,40,40,0.08)', border: '1px solid rgba(198,40,40,0.2)', color: '#C62828', borderRadius: 50, padding: '8px 16px', cursor: 'pointer', flex: 'none' }}><FaTrash /></button>
                </div>
              </div>
            </div>
          </div>
        ))}
        {deals.length === 0 && (
          <div className="col-12 text-center" style={{ color: 'var(--text-muted)', padding: 40 }}>No deals yet. Add your first deal!</div>
        )}
      </div>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark" size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{editingId ? 'Edit Deal' : 'Add Deal'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            {/* Deal Title */}
            <div className="col-md-8">
              <label className="form-label-gold">Deal Title *</label>
              <input className={inputClass('title')} value={form.title} onChange={e => setField('title', e.target.value)} placeholder="e.g. Summer Glow Package" />
              {errors.title && <span className="field-error-label">⚠ {errors.title}</span>}
            </div>

            {/* Discount Type */}
            <div className="col-md-4">
              <label className="form-label-gold">Discount Type *</label>
              <select className={selectClass('discountType')} value={form.discountType} onChange={e => setField('discountType', e.target.value)}>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>
              {errors.discountType && <span className="field-error-label">⚠ {errors.discountType}</span>}
            </div>

            {/* Service Category */}
            <div className="col-12">
              <label className="form-label-gold">Service Category *</label>
              <input
                className={inputClass('serviceCategory')}
                placeholder="e.g. Haircut, Facial, Bridal, Massage..."
                value={form.serviceCategory}
                onChange={e => setField('serviceCategory', e.target.value)}
              />
              {errors.serviceCategory && <span className="field-error-label">⚠ {errors.serviceCategory}</span>}
            </div>

            {/* Deal Image Upload */}
            <div className="col-12">
              <label className="form-label-gold">Deal Image</label>
              <input
                ref={imgInputRef}
                type="file"
                accept="image/*"
                style={{ display: 'none' }}
                onChange={e => handleImageUpload(e.target.files[0])}
              />
              {!form.imageUrl ? (
                <button
                  type="button"
                  onClick={() => imgInputRef.current?.click()}
                  disabled={uploading}
                  style={{
                    width: '100%', padding: '14px',
                    background: uploading ? 'rgba(212,96,122,0.06)' : 'rgba(212,96,122,0.08)',
                    border: '2px dashed rgba(212,96,122,0.35)',
                    borderRadius: 12, color: 'var(--accent-rose)',
                    cursor: uploading ? 'not-allowed' : 'pointer',
                    fontWeight: 600, fontSize: '0.88rem',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10
                  }}
                >
                  {uploading
                    ? <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
                    : <><FaUpload /> Click to upload deal image</>}
                </button>
              ) : (
                <div style={{ position: 'relative', marginTop: 4 }}>
                  <img
                    src={form.imageUrl}
                    alt="Deal"
                    style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 10, border: '1px solid rgba(102,187,106,0.35)' }}
                  />
                  <div style={{ position: 'absolute', top: 8, left: 8, background: 'rgba(102,187,106,0.9)', color: '#fff', borderRadius: 8, padding: '3px 10px', fontSize: '0.75rem', fontWeight: 700 }}>
                    ✓ Uploaded
                  </div>
                  <button type="button" onClick={() => { setForm(p => ({ ...p, imageUrl: '' })); if (imgInputRef.current) imgInputRef.current.value = ''; }}
                    style={{ position: 'absolute', top: 8, right: 8, background: 'rgba(239,83,80,0.85)', border: 'none', color: '#fff', borderRadius: 8, padding: '4px 8px', cursor: 'pointer', fontSize: '0.75rem' }}>
                    ✕ Change
                  </button>
                </div>
              )}
            </div>

            {/* Included Services */}
            <div className="col-12">
              <label className="form-label-gold">Included Services (Hold Ctrl to select multiple)</label>
              <select
                multiple
                className="form-control form-control-dark"
                value={form.services}
                onChange={e => setForm({ ...form, services: Array.from(e.target.selectedOptions, opt => opt.value) })}
                style={{ minHeight: 120 }}
              >
                {services.map(s => (
                  <option key={s._id} value={s._id}>{s.name} — Rs.{s.price}</option>
                ))}
              </select>
            </div>

            {/* Discount Value */}
            <div className="col-md-4">
              <label className="form-label-gold">Discount Value *</label>
              <input type="number" className={inputClass('discountValue')} value={form.discountValue} onChange={e => setField('discountValue', e.target.value)} placeholder="e.g. 20" />
              {errors.discountValue && <span className="field-error-label">⚠ {errors.discountValue}</span>}
            </div>

            {/* Original Price */}
            <div className="col-md-4">
              <label className="form-label-gold">Original Price *</label>
              <input type="number" className={inputClass('originalPrice')} value={form.originalPrice} onChange={e => setField('originalPrice', e.target.value)} placeholder="e.g. 5000" />
              {errors.originalPrice && <span className="field-error-label">⚠ {errors.originalPrice}</span>}
            </div>

            {/* Deal Price */}
            <div className="col-md-4">
              <label className="form-label-gold">Deal Price *</label>
              <input type="number" className={inputClass('dealPrice')} value={form.dealPrice} onChange={e => setField('dealPrice', e.target.value)} placeholder="e.g. 3500" />
              {errors.dealPrice && <span className="field-error-label">⚠ {errors.dealPrice}</span>}
            </div>

            {/* Start Date */}
            <div className="col-md-6">
              <label className="form-label-gold">Start Date *</label>
              <input type="date" className={inputClass('startDate')} value={form.startDate} onChange={e => setField('startDate', e.target.value)} />
              {errors.startDate && <span className="field-error-label">⚠ {errors.startDate}</span>}
            </div>

            {/* End Date */}
            <div className="col-md-6">
              <label className="form-label-gold">End Date *</label>
              <input type="date" className={inputClass('endDate')} value={form.endDate} onChange={e => setField('endDate', e.target.value)} />
              {errors.endDate && <span className="field-error-label">⚠ {errors.endDate}</span>}
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleSave}>{editingId ? 'Update' : 'Add'} Deal</button>
        </Modal.Footer>
      </Modal>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';



export default function ManageDeals() {
  const [deals, setDeals] = useState([]);
  const [services, setServices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ title: '', description: '', serviceCategory: '', services: [], discountType: 'percentage', discountValue: '', originalPrice: '', dealPrice: '', startDate: '', endDate: '', imageUrl: '', status: 'active' });

  useEffect(() => {
    fetchDeals();
    API.get('/services')
      .then(res => setServices(res.data.data || res.data));
  }, []);

  const fetchDeals = async () => {
    try {
      const res = await API.get('/deals');
      setDeals(res.data.data || res.data);
    } catch (err) {
      toast.error('Failed to load deals');
    } finally {
      setLoading(false);
    }
  };

  const fetchServices = async () => {
    try {
      const res = await API.get('/services');
      setServices(res.data.data || res.data);
    } catch (err) { console.error(err); }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ title: '', description: '', serviceCategory: '', services: [], discountType: 'percentage', discountValue: '', originalPrice: '', dealPrice: '', startDate: '', endDate: '', imageUrl: '', status: 'active' });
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
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.title) return toast.warn('Deal title is required');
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

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
      <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
    </div>
  );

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
          {editingId && form.imageUrl && (
            <div className="mb-3">
              <img src={form.imageUrl} alt="Current" style={{ width: '100%', maxHeight: 200, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(201,116,138,0.15)' }} />
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 4 }}>Current image</div>
            </div>
          )}
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label-gold">Deal Title</label>
              <input className="form-control form-control-dark" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Discount Type</label>
              <select className="form-select form-select-dark" value={form.discountType} onChange={e => setForm({ ...form, discountType: e.target.value })}>
                <option value="percentage">Percentage</option>
                <option value="fixed">Fixed Amount</option>
              </select>
            </div>
            <div className="col-12">
              <label className="form-label-gold">Service Category (کس category پر deal ہے)</label>
              <input
                className="form-control form-control-dark"
                placeholder="e.g. Haircut, Facial, Bridal, Massage..."
                value={form.serviceCategory}
                onChange={e => setForm({ ...form, serviceCategory: e.target.value })}
              />
            </div>
            {!editingId && (
              <div className="col-12">
                <label className="form-label-gold">Deal Image URL (Optional)</label>
                <input className="form-control form-control-dark" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://... (leave empty to show placeholder)" />
              </div>
            )}
            <div className="col-12">
              <label className="form-label-gold">Included Services (Hold Ctrl to select multiple)</label>
              <select
                multiple
                className="form-control form-control-dark"
                value={form.services}
                onChange={e => setForm({...form,
                  services: Array.from(e.target.selectedOptions, opt => opt.value)
                })}
                style={{ minHeight: 120, background: 'rgba(255,255,255,0.05)' }}
              >
                {services.map(s => (
                  <option key={s._id} value={s._id} style={{ background: '#1C0A1A', padding: 8 }}>
                    {s.name} — Rs.{s.price}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Discount Value</label>
              <input type="number" className="form-control form-control-dark" value={form.discountValue} onChange={e => setForm({ ...form, discountValue: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Original Price</label>
              <input type="number" className="form-control form-control-dark" value={form.originalPrice} onChange={e => setForm({ ...form, originalPrice: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Deal Price</label>
              <input type="number" className="form-control form-control-dark" value={form.dealPrice} onChange={e => setForm({ ...form, dealPrice: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-gold">Start Date</label>
              <input type="date" className="form-control form-control-dark" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} />
            </div>
            <div className="col-md-6">
              <label className="form-label-gold">End Date</label>
              <input type="date" className="form-control form-control-dark" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} />
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleSave}>{editingId ? 'Update' : 'Add'} Deal</button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

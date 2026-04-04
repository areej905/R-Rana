import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaTimes } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

export default function ManageServices() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '', category: '', duration: '', price: '',
    discount: 0, imageUrl: '', description: '', status: 'active'
  });

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catLoading, setCatLoading] = useState(false);

  const [subCatForm, setSubCatForm] = useState({ name: '', description: '', price: '', duration: '', imageUrl: '' });

  useEffect(() => {
    fetchServices();
    fetchCategories();
  }, []);

  const fetchServices = async () => {
    try {
      const res = await API.get('/services');
      setServices(res.data.data || res.data);
    } catch (err) {
      toast.error('Failed to load services');
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await API.get('/services/categories/all');
      setCategories(res.data.data || res.data);
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  const handleAddCategory = async () => {
    if (!catName.trim()) return toast.warn('Category name is required');
    setCatLoading(true);
    try {
      await API.post('/services/categories/create', {
        name: catName.trim(),
        description: catDesc.trim(),
        status: 'active'
      });
      toast.success('Category added!');
      setCatName('');
      setCatDesc('');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add category');
    } finally {
      setCatLoading(false);
    }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      await API.delete(`/services/categories/${id}`);
      toast.success('Category deleted!');
      fetchCategories();
    } catch (err) {
      toast.error('Failed to delete category');
    }
  };

  const openAdd = () => {
    if (categories.length === 0) {
      return toast.warn('Please add a category first before adding a service');
    }
    setEditingId(null);
    setForm({
      name: '', category: '', duration: '', price: '',
      discount: 0, imageUrl: '', description: '', status: 'active'
    });
    setShowModal(true);
  };

  const openEdit = (s) => {
    setEditingId(s._id);
    setForm({
      name: s.name,
      category: s.category?._id || s.category,
      duration: Number(s.duration),
      price: String(s.price),
      discount: String(s.discount || 0),
      imageUrl: s.imageUrl || s.image || '',
      description: s.description || '',
      status: s.status || 'active'
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name) return toast.warn('Service name is required');
    if (!form.category) return toast.warn('Please select a category');
    if (!form.duration) return toast.warn('Duration is required');
    if (!form.price) return toast.warn('Price is required');

    const payload = {
      name: form.name,
      category: form.category,
      description: form.description || '',
      duration: Number(form.duration),
      price: Number(form.price),
      discount: Number(form.discount || 0),
      status: form.status || 'active',
      imageUrl: form.imageUrl || ''
    };

    try {
      if (editingId) {
        await API.put(`/services/${editingId}`, payload);
        toast.success('Service updated!');
      } else {
        await API.post('/services', payload);
        toast.success('Service added!');
      }
      fetchServices();
      setShowModal(false);
      setEditingId(null);
      setForm({
        name: '', category: '', duration: '', price: '',
        discount: 0, imageUrl: '', description: '', status: 'active'
      });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save service');
      console.error(err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this service?')) return;
    try {
      await API.delete(`/services/${id}`);
      toast.success('Service deleted!');
      fetchServices();
    } catch (err) {
      toast.error('Failed to delete service');
    }
  };

  const handleAddSubCategory = async () => {
    if (!subCatForm.name || !subCatForm.price || !subCatForm.duration)
      return toast.warn('Name, price and duration are required');
    try {
      const payload = {
        name: subCatForm.name,
        description: subCatForm.description || '',
        price: Number(subCatForm.price),
        duration: Number(subCatForm.duration),
        imageUrl: subCatForm.imageUrl || ''
      };
      await API.post(`/services/${editingId}/subcategories`, payload);
      toast.success('Subcategory added!');
      await fetchServices();
      // Update form to show new subcat in modal immediately
      const updated = await API.get(`/services/${editingId}`);
      const svc = updated.data.data || updated.data;
      setForm(f => ({ ...f })); // trigger re-render
      // Refresh local services state for subcat list
      setServices(prev => prev.map(s => s._id === editingId ? { ...s, subCategories: svc.subCategories } : s));
      setSubCatForm({ name: '', description: '', price: '', duration: '', imageUrl: '' });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add subcategory');
    }
  };

  const handleRemoveSubCategory = async (subId) => {
    try {
      await API.delete(`/services/${editingId}/subcategories/${subId}`);
      toast.success('Subcategory removed!');
      const updated = await API.get(`/services/${editingId}`);
      const svc = updated.data.data || updated.data;
      setServices(prev => prev.map(s => s._id === editingId ? { ...s, subCategories: svc.subCategories } : s));
    } catch (err) {
      toast.error('Failed to remove subcategory');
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
        <h2 className="gradient-heading-sm">Manage Services</h2>
        <button className="btn-gold d-flex align-items-center gap-2" onClick={openAdd}>
          <FaPlus /> Add Service
        </button>
      </div>

      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>
          Service Categories
        </h4>

        <div className="row g-3 align-items-end mb-4">
          <div className="col-md-4">
            <label className="form-label-gold">Category Name *</label>
            <input
              className="form-control form-control-dark"
              placeholder="e.g. Hair Care"
              value={catName}
              onChange={e => setCatName(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && handleAddCategory()}
            />
          </div>
          <div className="col-md-5">
            <label className="form-label-gold">Description (optional)</label>
            <input
              className="form-control form-control-dark"
              placeholder="Short description..."
              value={catDesc}
              onChange={e => setCatDesc(e.target.value)}
            />
          </div>
          <div className="col-md-3">
            <button
              className="btn-gold w-100 d-flex align-items-center justify-content-center gap-2"
              onClick={handleAddCategory}
              disabled={catLoading}
            >
              <FaPlus /> {catLoading ? 'Adding...' : 'Add Category'}
            </button>
          </div>
        </div>

        {categories.length === 0 ? (
          <div style={{
            padding: '16px 20px',
            background: 'rgba(255,183,77,0.06)',
            border: '1px solid rgba(255,183,77,0.2)',
            borderRadius: 12,
            color: '#FFB74D',
            fontSize: '0.88rem'
          }}>
            No categories yet. Add a category above before adding services.
          </div>
        ) : (
          <div className="d-flex flex-wrap gap-2">
            {categories.map(cat => (
              <div key={cat._id} style={{
                display: 'inline-flex', alignItems: 'center', gap: 8,
                background: 'rgba(232,160,180,0.1)',
                border: '1px solid rgba(232,160,180,0.25)',
                borderRadius: 50, padding: '6px 16px',
                color: 'var(--accent-rose)', fontSize: '0.85rem', fontWeight: 500
              }}>
                <span>{cat.name}</span>
                <button
                  onClick={() => handleDeleteCategory(cat._id)}
                  style={{
                    background: 'none', border: 'none', color: '#EF5350',
                    cursor: 'pointer', padding: '0 0 0 4px',
                    lineHeight: 1, fontSize: '0.75rem', display: 'flex', alignItems: 'center'
                  }}
                >
                  <FaTimes />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass-card p-4" data-aos="fade-up">
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: '700px' }}>
            <thead>
              <tr>
                <th>Image</th>
                <th>Name</th>
                <th>Category</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Discount</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {services.map((s, i) => (
                <tr key={s._id} data-aos="fade-up" data-aos-delay={i * 50}>
                  <td>
                    {(s.imageUrl || s.image) ? (
                      <img
                        src={s.imageUrl || s.image}
                        alt={s.name}
                        style={{
                          width: 48, height: 48, borderRadius: 10,
                          objectFit: 'cover',
                          border: '1px solid rgba(201,116,138,0.15)'
                        }}
                      />
                    ) : (
                      <div style={{ width: 48, height: 48, borderRadius: 10, background: 'rgba(232,160,180,0.1)', border: '1px solid rgba(232,160,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🖼</div>
                    )}
                  </td>
                  <td style={{ fontWeight: 600 }}>{s.name}</td>
                  <td><span className="badge-gold">{s.category?.name}</span></td>
                  <td>{s.duration}</td>
                  <td>Rs. {(s.price || 0).toLocaleString()}</td>
                  <td>{s.discount || 0}%</td>
                  <td>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span className={`status-badge status-${s.status === 'active' ? 'active' : 'cancelled'}`}>{s.status}</span>
                      {s.subCategories?.length > 0 && (
                        <span style={{ fontSize: 11, color: 'var(--accent-rose)', fontFamily: '"DM Sans", sans-serif' }}>{s.subCategories.length} sub-opt{s.subCategories.length > 1 ? 's' : ''}</span>
                      )}
                    </div>
                  </td>
                  <td>
                    <div className="d-flex gap-2">
                      <button
                        onClick={() => openEdit(s)}
                        style={{
                          background: 'rgba(201,116,138,0.08)', border: 'none',
                          color: 'var(--accent-rose)', borderRadius: 8,
                          padding: '6px 10px', cursor: 'pointer'
                        }}
                      >
                        <FaEdit />
                      </button>
                      <button
                        onClick={() => handleDelete(s._id)}
                        style={{
                          background: 'rgba(198,40,40,0.08)', border: 'none',
                          color: '#C62828', borderRadius: 8,
                          padding: '6px 10px', cursor: 'pointer'
                        }}
                      >
                        <FaTrash />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {services.length === 0 && (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    No services yet. Add a category first, then add services.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark" size="lg">
        <Modal.Header closeButton>
          <Modal.Title>{editingId ? 'Edit Service' : 'Add Service'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editingId && (form.imageUrl) && (
            <div className="mb-3">
              <img
                src={form.imageUrl}
                alt="Current"
                style={{
                  width: '100%', maxHeight: 200, objectFit: 'cover',
                  borderRadius: 8, border: '1px solid rgba(201,116,138,0.15)'
                }}
              />
              <div style={{ color: 'var(--text-muted)', fontSize: '0.75rem', marginTop: 4 }}>
                Current image
              </div>
            </div>
          )}
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label-gold">Service Name *</label>
              <input
                className="form-control form-control-dark"
                value={form.name}
                onChange={e => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Hair Cut"
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Category *</label>
              {categories.length === 0 ? (
                <div style={{
                  padding: '10px 14px',
                  background: 'rgba(255,183,77,0.06)',
                  border: '1px solid rgba(255,183,77,0.2)',
                  borderRadius: 12, color: '#FFB74D', fontSize: '0.82rem'
                }}>
                  Please add a category first
                </div>
              ) : (
                <select
                  className="form-select form-control-dark"
                  value={form.category}
                  onChange={e => setForm({ ...form, category: e.target.value })}
                  style={{ color: 'var(--text-primary)', background: 'rgba(255,255,255,0.05)' }}
                >
                  <option value="">-- Select Category --</option>
                  {categories.map(cat => (
                    <option key={cat._id} value={cat._id} style={{ background: '#1C0A1A' }}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              )}
            </div>
            {!editingId && (
              <div className="col-12">
                <label className="form-label-gold">Service Image URL (Optional)</label>
                <input
                  className="form-control form-control-dark"
                  value={form.imageUrl}
                  onChange={e => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... (leave empty to show placeholder)"
                />
              </div>
            )}
            <div className="col-12">
              <label className="form-label-gold">Description</label>
              <textarea
                className="form-control form-control-dark"
                rows={2}
                value={form.description}
                onChange={e => setForm({ ...form, description: e.target.value })}
                placeholder="Short description of the service..."
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Duration (minutes) *</label>
              <input
                type="number"
                className="form-control form-control-dark"
                value={form.duration}
                onChange={e => setForm({ ...form, duration: e.target.value })}
                placeholder="45"
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Price (Rs.) *</label>
              <input
                type="number"
                className="form-control form-control-dark"
                value={form.price}
                onChange={e => setForm({ ...form, price: e.target.value })}
                placeholder="1000"
              />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Discount %</label>
              <input
                type="number"
                className="form-control form-control-dark"
                value={form.discount}
                onChange={e => setForm({ ...form, discount: e.target.value })}
                placeholder="0"
              />
            </div>
            <div className="col-md-6">
              <label className="form-label-gold">Status</label>
              <select
                className="form-select form-control-dark"
                value={form.status}
                onChange={e => setForm({ ...form, status: e.target.value })}
                style={{ color: 'var(--text-primary)', background: 'rgba(255,255,255,0.05)' }}
              >
                <option value="active" style={{ background: '#1C0A1A' }}>Active</option>
                <option value="inactive" style={{ background: '#1C0A1A' }}>Inactive</option>
              </select>
            </div>
          </div>

          {/* ── SUBCATEGORIES SECTION ─ only in edit mode ───────────────────── */}
          {editingId && (
            <div style={{ marginTop: 28, paddingTop: 24, borderTop: '1px solid rgba(232,160,180,0.15)' }}>
              <h5 style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: 'var(--accent-rose)', marginBottom: 16, fontSize: '1.2rem' }}>
                Subcategories / Options
              </h5>

              {/* Existing subcategories */}
              {(services.find(s => s._id === editingId)?.subCategories || []).map(sub => (
                <div key={sub._id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 16px', background: 'rgba(232,160,180,0.06)', borderRadius: 10, marginBottom: 8, border: '1px solid rgba(232,160,180,0.15)' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    {sub.imageUrl && <img src={sub.imageUrl} alt={sub.name} style={{ width: 36, height: 36, borderRadius: 6, objectFit: 'cover' }} />}
                    <div>
                      <div style={{ color: '#FAF0F5', fontWeight: 600, fontSize: 14 }}>{sub.name}</div>
                      <div style={{ color: '#D4A8B8', fontSize: 12 }}>{sub.duration} min — Rs. {sub.price}</div>
                    </div>
                  </div>
                  <button onClick={() => handleRemoveSubCategory(sub._id)} style={{ background: 'none', border: 'none', color: '#EF5350', cursor: 'pointer', padding: '4px 8px' }}>
                    <FaTrash />
                  </button>
                </div>
              ))}

              {(services.find(s => s._id === editingId)?.subCategories || []).length === 0 && (
                <p style={{ color: 'var(--text-muted)', fontSize: 13, fontStyle: 'italic', marginBottom: 16 }}>No subcategories yet. Add below.</p>
              )}

              {/* Add new subcategory form */}
              <div style={{ background: 'rgba(255,255,255,0.02)', borderRadius: 12, padding: 16, border: '1px solid rgba(232,160,180,0.1)', marginTop: 12 }}>
                <p style={{ color: 'var(--accent-rose)', fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', marginBottom: 12, fontFamily: '"DM Sans", sans-serif' }}>Add New Option</p>
                <div className="row g-2">
                  <div className="col-md-6">
                    <input className="form-control form-control-dark" placeholder="Name * (e.g. Hair Cut - Short)" value={subCatForm.name} onChange={e => setSubCatForm({ ...subCatForm, name: e.target.value })} />
                  </div>
                  <div className="col-md-6">
                    <input className="form-control form-control-dark" placeholder="Description" value={subCatForm.description} onChange={e => setSubCatForm({ ...subCatForm, description: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <input type="number" className="form-control form-control-dark" placeholder="Price (Rs.) *" value={subCatForm.price} onChange={e => setSubCatForm({ ...subCatForm, price: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <input type="number" className="form-control form-control-dark" placeholder="Duration (min) *" value={subCatForm.duration} onChange={e => setSubCatForm({ ...subCatForm, duration: e.target.value })} />
                  </div>
                  <div className="col-md-4">
                    <input className="form-control form-control-dark" placeholder="Image URL (optional)" value={subCatForm.imageUrl} onChange={e => setSubCatForm({ ...subCatForm, imageUrl: e.target.value })} />
                  </div>
                  <div className="col-12">
                    <button
                      onClick={handleAddSubCategory}
                      style={{ background: 'linear-gradient(135deg, #E8A0B4, #C9748A)', border: 'none', color: '#fff', padding: '10px 24px', borderRadius: 10, fontFamily: '"DM Sans", sans-serif', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
                    >
                      <FaPlus /> Add Subcategory
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleSave}>
            {editingId ? 'Update Service' : 'Add Service'}
          </button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
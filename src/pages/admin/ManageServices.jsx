import { useState, useEffect, useRef } from 'react';
import { FaPlus, FaEdit, FaTrash, FaTimes, FaUpload } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

export default function ManageServices() {
  const [services, setServices] = useState(() => getCached('services') || []);
  const [categories, setCategories] = useState(() => getCached('categories') || []);
  const [loading, setLoading] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: '', category: '', duration: '', price: '',
    discount: 0, imageUrl: '', description: '', status: 'active'
  });
  const [errors, setErrors] = useState({});
  const [uploading, setUploading] = useState(false);
  const imgInputRef = useRef(null);

  const [catName, setCatName] = useState('');
  const [catDesc, setCatDesc] = useState('');
  const [catLoading, setCatLoading] = useState(false);

  const [subCatForm, setSubCatForm] = useState({ name: '', description: '', price: '', duration: '', imageUrl: '' });
  const subImgInputRef = useRef(null);
  const [subUploading, setSubUploading] = useState(false);

  useEffect(() => {
    fetchServices();
    fetchCategories();
  }, []);

  const fetchServices = async () => {
    try {
      const res = await API.get('/services');
      const data = res.data.data || res.data;
      setServices(data);
      setCached('services', data);
    } catch (err) {
      toast.error('Failed to load services');
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await API.get('/services/categories/all');
      const data = res.data.data || res.data;
      setCategories(data);
      setCached('categories', data);
    } catch (err) {
      console.error('Failed to load categories', err);
    }
  };

  // ── Image Upload ──────────────────────────────────────────────────────────
  const handleImageUpload = async (file, isSubCat = false) => {
    if (!file) return;
    if (isSubCat) setSubUploading(true); else setUploading(true);
    try {
      const data = new FormData();
      data.append('image', file);
      const res = await fetch(`${import.meta.env.VITE_API_URL || 'http://localhost:5000'}/api/upload/image`, {
        method: 'POST', body: data,
      });
      const json = await res.json();
      if (!json.success && !json.url) throw new Error(json.message || 'Upload failed');
      const url = json.url || json.imageUrl || json.data?.url;
      if (isSubCat) {
        setSubCatForm(p => ({ ...p, imageUrl: url }));
      } else {
        setForm(p => ({ ...p, imageUrl: url }));
        setErrors(e => ({ ...e, imageUrl: '' }));
      }
      toast.success('Image uploaded!');
    } catch (err) {
      toast.error(err.message || 'Image upload failed');
    } finally {
      if (isSubCat) setSubUploading(false); else setUploading(false);
    }
  };

  // ── Category Handlers ──────────────────────────────────────────────────────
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
    setForm({ name: '', category: '', duration: '', price: '', discount: 0, imageUrl: '', description: '', status: 'active' });
    setErrors({});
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
    setErrors({});
    setShowModal(true);
  };

  // ── Validation ────────────────────────────────────────────────────────────
  const validate = () => {
    const newErrors = {};
    if (!form.name.trim()) newErrors.name = 'Service name is required';
    if (!form.category) newErrors.category = 'Please select a category';
    if (form.duration === '' || form.duration === undefined || form.duration === null || Number(form.duration) <= 0)
      newErrors.duration = 'Duration must be > 0';
    if (form.price === '' || form.price === undefined || form.price === null || isNaN(Number(form.price)) || Number(form.price) <= 0)
      newErrors.price = 'Valid price is required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      toast.warn('Please fill all required fields');
      return;
    }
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
      setForm({ name: '', category: '', duration: '', price: '', discount: 0, imageUrl: '', description: '', status: 'active' });
      setErrors({});
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save service');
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
    const subErrors = {};
    if (!subCatForm.name) subErrors.subName = true;
    if (subCatForm.price === '') subErrors.subPrice = true;
    if (subCatForm.duration === '') subErrors.subDuration = true;
    if (Object.keys(subErrors).length > 0) {
      return toast.warn('Name, price and duration are required');
    }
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
      const updated = await API.get(`/services/${editingId}`);
      const svc = updated.data.data || updated.data;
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

  const inputClass = (field) => `form-control form-control-dark${errors[field] ? ' field-error' : ''}`;
  const selectClass = (field) => `form-select form-control-dark${errors[field] ? ' field-error' : ''}`;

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
          <div className="row g-3">
            <div className="col-md-8">
              <label className="form-label-gold">Service Name *</label>
              <input
                className={inputClass('name')}
                value={form.name}
                onChange={e => { setForm({ ...form, name: e.target.value }); setErrors(err => ({ ...err, name: '' })); }}
                placeholder="e.g. Hair Cut"
              />
              {errors.name && <span className="field-error-label">⚠ {errors.name}</span>}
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
                <>
                  <select
                    className={selectClass('category')}
                    value={form.category}
                    onChange={e => { setForm({ ...form, category: e.target.value }); setErrors(err => ({ ...err, category: '' })); }}
                  >
                    <option value="">-- Select Category --</option>
                    {categories.map(cat => (
                      <option key={cat._id} value={cat._id}>{cat.name}</option>
                    ))}
                  </select>
                  {errors.category && <span className="field-error-label">⚠ {errors.category}</span>}
                </>
              )}
            </div>

            {/* ── Image Upload ── */}
            <div className="col-12">
              <label className="form-label-gold">Service Image</label>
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
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    transition: 'all 0.2s'
                  }}
                >
                  {uploading
                    ? <span style={{ animation: 'spin 1s linear infinite', display: 'inline-block' }}>⏳</span>
                    : <><FaUpload /> Click to upload service image</>}
                </button>
              ) : (
                <div style={{ position: 'relative', marginTop: 4 }}>
                  <img
                    src={form.imageUrl}
                    alt="Service"
                    style={{
                      width: '100%', maxHeight: 200, objectFit: 'cover',
                      borderRadius: 10, border: '1px solid rgba(102,187,106,0.35)',
                      background: 'rgba(102,187,106,0.04)'
                    }}
                  />
                  <div style={{
                    position: 'absolute', top: 8, left: 8,
                    background: 'rgba(102,187,106,0.9)', color: '#fff',
                    borderRadius: 8, padding: '3px 10px',
                    fontSize: '0.75rem', fontWeight: 700
                  }}>
                    ✓ Uploaded
                  </div>
                  <button
                    type="button"
                    onClick={() => { setForm(p => ({ ...p, imageUrl: '' })); if (imgInputRef.current) imgInputRef.current.value = ''; }}
                    style={{
                      position: 'absolute', top: 8, right: 8,
                      background: 'rgba(239,83,80,0.85)', border: 'none',
                      color: '#fff', borderRadius: 8, padding: '4px 8px',
                      cursor: 'pointer', fontSize: '0.75rem'
                    }}
                  >
                    ✕ Change
                  </button>
                </div>
              )}
            </div>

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
            <div className="col-md-2">
              <label className="form-label-gold">Hours *</label>
              <input
                type="number"
                min="0"
                className={inputClass('duration')}
                value={form.duration ? Math.floor(form.duration / 60) : ''}
                onChange={e => {
                  const hrs = parseInt(e.target.value || 0, 10);
                  const mins = form.duration ? form.duration % 60 : 0;
                  setForm({ ...form, duration: hrs * 60 + mins });
                  setErrors(err => ({ ...err, duration: '' }));
                }}
                placeholder="0"
              />
            </div>
            <div className="col-md-2">
              <label className="form-label-gold">Minutes *</label>
              <input
                type="number"
                min="0"
                max="59"
                className={inputClass('duration')}
                value={form.duration !== '' && form.duration !== undefined && form.duration !== null ? form.duration % 60 : ''}
                onChange={e => {
                  const mins = parseInt(e.target.value || 0, 10);
                  const hrs = form.duration ? Math.floor(form.duration / 60) : 0;
                  setForm({ ...form, duration: hrs * 60 + mins });
                  setErrors(err => ({ ...err, duration: '' }));
                }}
                placeholder="45"
              />
              {errors.duration && <span className="field-error-label">⚠ {errors.duration}</span>}
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Price (Rs.) *</label>
              <input
                type="number"
                className={inputClass('price')}
                value={form.price}
                onChange={e => { setForm({ ...form, price: e.target.value }); setErrors(err => ({ ...err, price: '' })); }}
                placeholder="1000"
              />
              {errors.price && <span className="field-error-label">⚠ {errors.price}</span>}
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
              >
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
              </select>
            </div>
          </div>

          {/* ── SUBCATEGORIES SECTION ─ only in edit mode ── */}
          {editingId && (
            <div style={{ marginTop: 28, paddingTop: 24, borderTop: '1px solid rgba(232,160,180,0.15)' }}>
              <h5 style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: 'var(--accent-rose)', marginBottom: 16, fontSize: '1.2rem' }}>
                Subcategories / Options
              </h5>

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
                  <div className="col-md-2">
                    <input type="number" min="0" className="form-control form-control-dark" placeholder="Hours *" value={subCatForm.duration ? Math.floor(subCatForm.duration / 60) : ''} onChange={e => {
                      const hrs = parseInt(e.target.value || 0, 10);
                      const mins = subCatForm.duration ? subCatForm.duration % 60 : 0;
                      setSubCatForm({ ...subCatForm, duration: hrs * 60 + mins });
                    }} />
                  </div>
                  <div className="col-md-2">
                    <input type="number" min="0" max="59" className="form-control form-control-dark" placeholder="Minutes *" value={subCatForm.duration !== '' && subCatForm.duration !== undefined && subCatForm.duration !== null ? subCatForm.duration % 60 : ''} onChange={e => {
                      const mins = parseInt(e.target.value || 0, 10);
                      const hrs = subCatForm.duration ? Math.floor(subCatForm.duration / 60) : 0;
                      setSubCatForm({ ...subCatForm, duration: hrs * 60 + mins });
                    }} />
                  </div>
                  {/* Sub image upload */}
                  <div className="col-md-4">
                    <input
                      ref={subImgInputRef}
                      type="file"
                      accept="image/*"
                      style={{ display: 'none' }}
                      onChange={e => handleImageUpload(e.target.files[0], true)}
                    />
                    {!subCatForm.imageUrl ? (
                      <button
                        type="button"
                        onClick={() => subImgInputRef.current?.click()}
                        disabled={subUploading}
                        style={{
                          width: '100%', padding: '12px 10px',
                          background: 'rgba(212,96,122,0.06)',
                          border: '1.5px dashed rgba(212,96,122,0.3)',
                          borderRadius: 10, color: 'var(--accent-rose)',
                          cursor: subUploading ? 'not-allowed' : 'pointer',
                          fontWeight: 500, fontSize: '0.8rem',
                          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                        }}
                      >
                        {subUploading ? '⏳' : <><FaUpload /> Sub Image</>}
                      </button>
                    ) : (
                      <div style={{ position: 'relative' }}>
                        <img src={subCatForm.imageUrl} alt="sub" style={{ width: '100%', height: 44, objectFit: 'cover', borderRadius: 8, border: '1px solid rgba(102,187,106,0.4)' }} />
                        <button type="button" onClick={() => { setSubCatForm(p => ({ ...p, imageUrl: '' })); if (subImgInputRef.current) subImgInputRef.current.value = ''; }}
                          style={{ position: 'absolute', top: 2, right: 2, background: 'rgba(239,83,80,0.85)', border: 'none', color: '#fff', borderRadius: 5, padding: '2px 6px', cursor: 'pointer', fontSize: '0.7rem' }}>
                          ✕
                        </button>
                      </div>
                    )}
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
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
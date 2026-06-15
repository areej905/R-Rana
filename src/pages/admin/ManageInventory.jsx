import { useState, useEffect, useRef } from 'react';
import { FaEdit, FaTrash, FaExclamationTriangle, FaTimes, FaUpload } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';
import { getCached, setCached } from '../../utils/dataCache';

export default function ManageInventory() {
  const [items, setItems]           = useState(() => getCached('inventory') || []);
  const [showModal, setShowModal]   = useState(false);
  const [editingId, setEditingId]   = useState(null);
  const [errors, setErrors]         = useState({});
  const [uploading, setUploading]   = useState(false);
  const imgInputRef                 = useRef(null);

  const [form, setForm] = useState({
    productName: '', category: '', quantity: '', unit: '',
    lowStockThreshold: 5, price: '', showInShop: true, imageUrl: ''
  });

  // ── Product Categories ─────────────────────────────────────────────────────
  const [categories, setCategories] = useState(() => getCached('inventoryCategories') || []);
  const [catName, setCatName]       = useState('');
  const [catDesc, setCatDesc]       = useState('');
  const [catLoading, setCatLoading] = useState(false);

  const fetchCategories = async () => {
    try {
      const res  = await API.get('/inventory/categories/all');
      const data = res.data.data || res.data;
      setCategories(data);
      setCached('inventoryCategories', data);
      return data;
    } catch { return []; }
  };

  useEffect(() => {
    fetchItems();
    fetchCategories();
  }, []);

  const fetchItems = async () => {
    try {
      const res  = await API.get('/inventory');
      const data = res.data.data || res.data;
      setItems(data);
      setCached('inventory', data);
    } catch { toast.error('Failed to load inventory'); }
  };

  // ── Image Upload ──────────────────────────────────────────────────────────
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
      setErrors(e => ({ ...e, imageUrl: '' }));
      toast.success('Image uploaded!');
    } catch (err) {
      toast.error(err.message || 'Image upload failed');
    } finally {
      setUploading(false);
    }
  };

  // ── Category handlers ──────────────────────────────────────────────────────
  const handleAddCategory = async () => {
    if (!catName.trim()) return toast.warn('Category name is required');
    setCatLoading(true);
    try {
      await API.post('/inventory/categories/create', {
        name: catName.trim(),
        description: catDesc.trim(),
      });
      toast.success('Category added!');
      setCatName('');
      setCatDesc('');
      fetchCategories();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to add category');
    } finally { setCatLoading(false); }
  };

  const handleDeleteCategory = async (id) => {
    if (!window.confirm('Delete this category?')) return;
    try {
      const used = items.some(i => (i.category?._id || i.category) === id);
      if (used) return toast.warn('Cannot delete — products are using this category');
      await API.delete(`/inventory/categories/${id}`);
      toast.success('Category deleted!');
      fetchCategories();
    } catch (err) {
      toast.error('Failed to delete category');
    }
  };

  // ── Product modal handlers ─────────────────────────────────────────────────
  const openAdd = () => {
    if (categories.length === 0) {
      return toast.warn('Please add a product category first before adding products');
    }
    setEditingId(null);
    setForm({ productName: '', category: '', quantity: '', unit: '', lowStockThreshold: 5, price: '', showInShop: true, imageUrl: '' });
    setErrors({});
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id);
    setForm({
      productName:       item.productName || item.name,
      category:          item.category?._id || item.category,
      quantity:          String(item.quantity),
      unit:              item.unit,
      lowStockThreshold: item.lowStockThreshold || item.minStock || 5,
      price:             String(item.price || 0),
      showInShop:        item.showInShop || false,
      imageUrl:          item.imageUrl || item.image || '',
    });
    setErrors({});
    setShowModal(true);
  };

  // ── Validation ─────────────────────────────────────────────────────────────
  const validate = () => {
    const newErrors = {};
    if (!form.productName.trim()) newErrors.productName = 'Product name is required';
    if (!form.category) newErrors.category = 'Please select a category';
    if (form.quantity === '' || isNaN(Number(form.quantity)) || Number(form.quantity) < 0) newErrors.quantity = 'Valid quantity required';
    if (!form.unit.trim()) newErrors.unit = 'Unit is required (e.g. ml, pcs)';
    if (form.lowStockThreshold === '' || isNaN(Number(form.lowStockThreshold))) newErrors.lowStockThreshold = 'Low stock alert required';
    if (form.price === '' || isNaN(Number(form.price)) || Number(form.price) < 0) newErrors.price = 'Valid price required';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validate()) {
      toast.warn('Please fill all required fields');
      return;
    }
    const payload = {
      productName:       form.productName,
      category:          form.category,
      quantity:          Number(form.quantity || 0),
      unit:              form.unit,
      lowStockThreshold: Number(form.lowStockThreshold || 5),
      price:             Number(form.price || 0),
      showInShop:        form.showInShop,
      imageUrl:          form.imageUrl || '',
    };
    try {
      if (editingId) {
        await API.put(`/inventory/${editingId}`, payload);
        toast.success('Product updated!');
      } else {
        await API.post('/inventory', payload);
        toast.success('Product added!');
      }
      fetchItems();
      setShowModal(false);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save product');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this product?')) return;
    setItems(prev => prev.filter(i => i._id !== id));
    try {
      await API.delete(`/inventory/${id}`);
      toast.success('Product removed!');
    } catch {
      fetchItems();
      toast.error('Failed to delete product');
    }
  };

  const isLowStock = (item) => item.quantity <= (item.lowStockThreshold || item.minStock || 0);

  const inputClass = (field) => `form-control form-control-dark${errors[field] ? ' field-error' : ''}`;
  const setField = (field, value) => {
    setForm(p => ({ ...p, [field]: value }));
    setErrors(e => ({ ...e, [field]: '' }));
  };

  return (
    <div>
      {/* ── Top Bar ── */}
      <div className="topbar">
        <h2 className="gradient-heading-sm">Manage Inventory</h2>
        <button className="btn-gold" onClick={openAdd} style={{ fontSize: '1rem', fontWeight: 800, letterSpacing: 0.5 }}>
          Add Product
        </button>
      </div>

      {/* ── Product Categories Section ── */}
      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <h4 style={{ fontFamily: 'var(--font-heading)', color: 'var(--accent-rose)', marginBottom: 20 }}>
          Product Categories
        </h4>

        <div className="row g-3 align-items-end mb-4">
          <div className="col-md-4">
            <label className="form-label-gold">Category Name *</label>
            <input
              className="form-control form-control-dark"
              placeholder="e.g. Hair Care, Skin Care"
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
              className="btn-gold w-100"
              onClick={handleAddCategory}
              disabled={catLoading}
              style={{ fontSize: '1rem', fontWeight: 800 }}
            >
              {catLoading ? 'Adding...' : 'Add Category'}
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
            ⚠️ No categories yet. Add a category above before adding products.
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

      {/* ── Products Table ── */}
      <div className="glass-card p-4" data-aos="fade-up">
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: '700px' }}>
            <thead>
              <tr>
                <th>Image</th>
                <th>Product</th>
                <th>Category</th>
                <th>Price</th>
                <th>Qty</th>
                <th>Unit</th>
                <th>Shop</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => {
                const low = isLowStock(item);
                return (
                  <tr key={item._id} style={low ? { boxShadow: 'inset 0 0 0 1px rgba(239,83,80,0.3)' } : {}}>
                    <td>
                      {(item.imageUrl || item.image)
                        ? <img src={item.imageUrl || item.image} alt={item.productName || item.name} style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--glass-border)' }} />
                        : <div style={{ width: 48, height: 48, borderRadius: 10, background: 'rgba(232,160,180,0.1)', border: '1px solid rgba(232,160,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🖼</div>}
                    </td>
                    <td style={{ fontWeight: 600 }}>
                      {item.productName || item.name}
                      {low && <FaExclamationTriangle style={{ color: '#EF5350', marginLeft: 8, fontSize: '0.8rem' }} />}
                    </td>
                    <td><span className="badge-gold">{item.category?.name || item.category || '—'}</span></td>
                    <td style={{ color: '#D4A853', fontWeight: 600 }}>Rs. {(item.price || 0).toLocaleString()}</td>
                    <td style={{ color: low ? '#EF5350' : 'var(--text-primary)', fontWeight: low ? 700 : 400 }}>{item.quantity}</td>
                    <td>{item.unit}</td>
                    <td>
                      <span style={{
                        fontSize: '0.75rem', padding: '3px 10px', borderRadius: 20,
                        background: item.showInShop ? 'rgba(102,187,106,0.12)' : 'rgba(255,255,255,0.04)',
                        color: item.showInShop ? '#66BB6A' : 'var(--text-muted)',
                        border: `1px solid ${item.showInShop ? 'rgba(102,187,106,0.3)' : 'var(--glass-border)'}`,
                        fontWeight: 600
                      }}>
                        {item.showInShop ? '🛍️ In Shop' : 'Hidden'}
                      </span>
                    </td>
                    <td>
                      <span className={`status-badge ${low ? 'status-cancelled' : 'status-active'}`}>
                        {low ? 'Low Stock' : 'In Stock'}
                      </span>
                    </td>
                    <td>
                      <div className="d-flex gap-2">
                        <button onClick={() => openEdit(item)} style={{ background: 'rgba(232,160,180,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaEdit /></button>
                        <button onClick={() => handleDelete(item._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaTrash /></button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr>
                  <td colSpan={9} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 32 }}>
                    No products yet. Add a category first, then add products.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Add / Edit Product Modal ── */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark">
        <Modal.Header closeButton>
          <Modal.Title>{editingId ? 'Edit Product' : 'Add Product'}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <div className="row g-3">

            {/* Product Name */}
            <div className="col-md-8">
              <label className="form-label-gold">Product Name *</label>
              <input className={inputClass('productName')} value={form.productName} onChange={e => setField('productName', e.target.value)} placeholder="e.g. Argan Oil Shampoo" />
              {errors.productName && <span className="field-error-label">⚠ {errors.productName}</span>}
            </div>

            {/* Category — dropdown with light background */}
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
                    className={`form-select form-control-dark${errors.category ? ' field-error' : ''}`}
                    value={form.category}
                    onChange={e => setField('category', e.target.value)}
                    style={{ backgroundColor: '#fff', color: '#2d1a2e' }}
                  >
                    <option value="" style={{ background: '#fff', color: '#2d1a2e' }}>-- Select Category --</option>
                    {categories.map(cat => (
                      <option key={cat._id} value={cat._id} style={{ background: '#fff', color: '#2d1a2e' }}>
                        {cat.name}
                      </option>
                    ))}
                  </select>
                  {errors.category && <span className="field-error-label">⚠ {errors.category}</span>}
                </>
              )}
            </div>

            {/* Image Upload */}
            <div className="col-12">
              <label className="form-label-gold">Product Image</label>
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
                    : <><FaUpload /> Click to upload product image</>}
                </button>
              ) : (
                <div style={{ position: 'relative', marginTop: 4 }}>
                  <img
                    src={form.imageUrl}
                    alt="Product"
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

            {/* Quantity */}
            <div className="col-md-4">
              <label className="form-label-gold">Quantity *</label>
              <input type="number" className={inputClass('quantity')} value={form.quantity} onChange={e => setField('quantity', e.target.value)} placeholder="0" />
              {errors.quantity && <span className="field-error-label">⚠ {errors.quantity}</span>}
            </div>

            {/* Unit */}
            <div className="col-md-4">
              <label className="form-label-gold">Unit *</label>
              <input className={inputClass('unit')} value={form.unit} onChange={e => setField('unit', e.target.value)} placeholder="ml, pcs, kg..." />
              {errors.unit && <span className="field-error-label">⚠ {errors.unit}</span>}
            </div>

            {/* Low Stock Alert */}
            <div className="col-md-4">
              <label className="form-label-gold">Low Stock Alert *</label>
              <input type="number" className={inputClass('lowStockThreshold')} value={form.lowStockThreshold} onChange={e => setField('lowStockThreshold', e.target.value)} />
              {errors.lowStockThreshold && <span className="field-error-label">⚠ {errors.lowStockThreshold}</span>}
            </div>

            {/* Price */}
            <div className="col-md-4">
              <label className="form-label-gold">Price (Rs.) *</label>
              <input type="number" className={inputClass('price')} value={form.price} onChange={e => setField('price', e.target.value)} placeholder="0" />
              {errors.price && <span className="field-error-label">⚠ {errors.price}</span>}
            </div>

            {/* Show in Shop toggle */}
            <div className="col-md-8 d-flex align-items-end gap-3 pb-1">
              <label className="form-label-gold" style={{ marginBottom: 0 }}>Show in Customer Shop?</label>
              <div
                onClick={() => setForm({ ...form, showInShop: !form.showInShop })}
                style={{
                  width: 48, height: 26, borderRadius: 13,
                  background: form.showInShop ? '#66BB6A' : 'rgba(255,255,255,0.1)',
                  border: `1px solid ${form.showInShop ? '#66BB6A' : 'var(--glass-border)'}`,
                  cursor: 'pointer', position: 'relative', transition: 'all 0.3s', flexShrink: 0
                }}
              >
                <div style={{
                  position: 'absolute', top: 3,
                  left: form.showInShop ? 24 : 3,
                  width: 18, height: 18, borderRadius: '50%',
                  background: '#fff', transition: 'left 0.3s', boxShadow: '0 1px 4px rgba(0,0,0,0.3)'
                }} />
              </div>
              <span style={{ color: form.showInShop ? '#66BB6A' : 'var(--text-muted)', fontSize: '0.82rem', fontWeight: 600 }}>
                {form.showInShop ? '✅ Visible in Shop' : 'Hidden from Shop'}
              </span>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setShowModal(false)} style={{ fontSize: '0.95rem', fontWeight: 800 }}>Cancel</button>
          <button className="btn-gold" onClick={handleSave} style={{ fontSize: '0.95rem', fontWeight: 800 }}>{editingId ? 'Update' : 'Add'} Product</button>
        </Modal.Footer>
      </Modal>
      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}

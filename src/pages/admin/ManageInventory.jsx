import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaExclamationTriangle, FaCamera } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

export default function ManageInventory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({ productName: '', category: '', quantity: '', unit: '', lowStockThreshold: 5, imageUrl: '' });
  const [categories, setCategories] = useState([]);

  useEffect(() => { 
    fetchItems();
    API.get('/inventory/categories').then(res => setCategories(res.data.data || res.data)).catch(() => {});
  }, []);

  const fetchItems = async () => {
    try {
      const res = await API.get('/inventory');
      setItems(res.data.data || res.data);
    } catch (err) {
      toast.error('Failed to load inventory');
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setForm({ productName: '', category: '', quantity: '', unit: '', lowStockThreshold: 5, imageUrl: '' });
    setShowModal(true);
  };

  const openEdit = (item) => {
    setEditingId(item._id);
    setForm({
      productName: item.productName || item.name,
      category: item.category?._id || item.category,
      quantity: String(item.quantity),
      unit: item.unit,
      lowStockThreshold: item.lowStockThreshold || item.minStock || 5,
      imageUrl: item.imageUrl || item.image || ''
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.productName) return toast.warn('Product name is required');
    const payload = {
      productName: form.productName,
      category: form.category,
      quantity: Number(form.quantity || 0),
      unit: form.unit,
      lowStockThreshold: Number(form.lowStockThreshold || 5),
      imageUrl: form.imageUrl || ''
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
    } catch (err) {
      fetchItems();
      toast.error('Failed to delete product');
    }
  };

  const isLowStock = (item) => item.quantity <= (item.lowStockThreshold || item.minStock || 0);

  if (loading) return (
    <div className="d-flex justify-content-center align-items-center" style={{ minHeight: 400 }}>
      <div className="spinner-border" style={{ color: 'var(--accent-rose)' }} role="status" />
    </div>
  );

  return (
    <div>
      <div className="topbar"><h2 className="gradient-heading-sm">Manage Inventory</h2><button className="btn-gold d-flex align-items-center gap-2" onClick={openAdd}><FaPlus /> Add Product</button></div>
      <div className="glass-card p-4" data-aos="fade-up">
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: '700px' }}>
            <thead><tr><th>Image</th><th>Product</th><th>Category</th><th>Qty</th><th>Unit</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map(item => {
                const low = isLowStock(item);
                return (
                  <tr key={item._id} style={low ? { boxShadow: 'inset 0 0 0 1px rgba(239,83,80,0.3)' } : {}}>
                    <td>{(item.imageUrl || item.image) ? <img src={item.imageUrl || item.image} alt={item.productName || item.name} style={{ width: 48, height: 48, borderRadius: 10, objectFit: 'cover', border: '1px solid var(--glass-border)' }} /> : <div style={{ width: 48, height: 48, borderRadius: 10, background: 'rgba(232,160,180,0.1)', border: '1px solid rgba(232,160,180,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🖼</div>}</td>
                    <td style={{ fontWeight: 600 }}>{item.productName || item.name}{low && <FaExclamationTriangle style={{ color: '#EF5350', marginLeft: 8, fontSize: '0.8rem' }} />}</td>
                    <td><span className="badge-gold">{item.category}</span></td>
                    <td style={{ color: low ? '#EF5350' : 'var(--text-primary)', fontWeight: low ? 700 : 400 }}>{item.quantity}</td>
                    <td>{item.unit}</td>
                    <td><span className={`status-badge ${low ? 'status-cancelled' : 'status-active'}`}>{low ? 'Low Stock' : 'In Stock'}</span></td>
                    <td><div className="d-flex gap-2"><button onClick={() => openEdit(item)} style={{ background: 'rgba(232,160,180,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaEdit /></button><button onClick={() => handleDelete(item._id)} style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 10px', cursor: 'pointer' }}><FaTrash /></button></div></td>
                  </tr>
                );
              })}
              {items.length === 0 && (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 24 }}>No inventory items yet</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark">
        <Modal.Header closeButton><Modal.Title>{editingId ? 'Edit Product' : 'Add Product'}</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            <div className="col-md-8"><label className="form-label-gold">Product Name</label><input className="form-control form-control-dark" value={form.productName} onChange={e => setForm({ ...form, productName: e.target.value })} /></div>
            <div className="col-md-4">
              <label className="form-label-gold">Category</label>
              <select
                className="form-select form-control-dark"
                value={form.category}
                onChange={e => setForm({...form, category: e.target.value})}
                style={{ color: 'var(--text-primary)', background: 'rgba(255,255,255,0.05)' }}
              >
                <option value="">-- Select Category --</option>
                {categories.map(cat => (
                  <option key={cat._id} value={cat._id} style={{ background: '#1C0A1A' }}>
                    {cat.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-md-4"><label className="form-label-gold">Quantity</label><input type="number" className="form-control form-control-dark" value={form.quantity} onChange={e => setForm({ ...form, quantity: e.target.value })} /></div>
            <div className="col-md-4"><label className="form-label-gold">Unit</label><input className="form-control form-control-dark" value={form.unit} onChange={e => setForm({ ...form, unit: e.target.value })} placeholder="ml, pcs, kg..." /></div>
            <div className="col-md-4"><label className="form-label-gold">Low Stock Alert</label><input type="number" className="form-control form-control-dark" value={form.lowStockThreshold} onChange={e => setForm({ ...form, lowStockThreshold: e.target.value })} /></div>
            <div className="col-12"><label className="form-label-gold">Image URL (optional)</label><input className="form-control form-control-dark" value={form.imageUrl} onChange={e => setForm({ ...form, imageUrl: e.target.value })} /></div>
          </div>
        </Modal.Body>
        <Modal.Footer><button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button><button className="btn-gold" onClick={handleSave}>{editingId ? 'Update' : 'Add'} Product</button></Modal.Footer>
      </Modal>
    </div>
  );
}

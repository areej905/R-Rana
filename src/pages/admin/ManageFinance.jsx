import { useState, useEffect } from 'react';
import { FaPlus, FaEdit, FaTrash, FaKey } from 'react-icons/fa';
import { Modal } from 'react-bootstrap';
import { toast } from 'react-toastify';
import API from '../../utils/api';

function getInitials(name) {
  const p = (name || 'Finance User').split(' ');
  return ((p[0]?.[0] || '') + (p[p.length - 1]?.[0] || '')).toUpperCase();
}

export default function ManageFinance() {
  const [financeUsers, setFinanceUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  const [countryCode, setCountryCode] = useState('+92');
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', salary: '', salaryType: 'cash', weeklyOffDay: 'Sunday' });
  
  const [resetModal, setResetModal] = useState(false);
  const [resetTarget, setResetTarget] = useState(null);
  const [newPwd, setNewPwd] = useState('');
  
  const countryCodes = [
    {code: '+92', flag: '🇵🇰', label: 'Pakistan'},
    {code: '+1',  flag: '🇺🇸', label: 'USA'},
    {code: '+44', flag: '🇬🇧', label: 'UK'},
    {code: '+971', flag: '🇦🇪', label: 'UAE'},
    {code: '+966', flag: '🇸🇦', label: 'Saudi Arabia'}
  ];

  useEffect(() => {
    fetchFinanceUsers();
  }, []);

  const fetchFinanceUsers = async () => {
    setLoading(true);
    try {
      const res = await API.get('/auth/finance');
      setFinanceUsers(res.data.data || res.data);
    } catch (err) {
      toast.error('Failed to load finance users');
    } finally {
      setLoading(false);
    }
  };

  const openAdd = () => {
    setEditingId(null);
    setCountryCode('+92');
    setForm({ name: '', email: '', phone: '', password: '', salary: '', salaryType: 'cash', weeklyOffDay: 'Sunday' });
    setShowModal(true);
  };

  const openEdit = (f) => {
    setEditingId(f._id);
    let pulledPhone = f.phone || '';
    let pulledCode = '+92';
    for (let c of countryCodes) {
       if (pulledPhone.startsWith(c.code)) {
         pulledCode = c.code;
         pulledPhone = pulledPhone.slice(c.code.length);
         break;
       }
    }
    setCountryCode(pulledCode);
    setForm({ 
      name: f.name, email: f.email, phone: pulledPhone, password: '',
      salary: f.salary || '',
      salaryType: f.salaryType || 'cash',
      weeklyOffDay: f.weeklyOffDay || 'Sunday'
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name || !form.email || !form.phone) return toast.warn('Please fill required fields');
    if (form.phone.length !== 11) return toast.warn('Phone number must be exactly 11 digits');

    try {
      const payload = {
        name: form.name,
        email: form.email,
        phone: `${countryCode}${form.phone}`,
        salary: Number(form.salary || 0),
        salaryType: form.salaryType,
        weeklyOffDay: form.weeklyOffDay
      };

      if (editingId) {
        if (form.password) payload.password = form.password;
        await API.put(`/auth/finance/${editingId}`, payload);
        toast.success('Finance user updated!');
      } else {
        payload.password = form.password || Math.random().toString(36).slice(-8) + '@Hub1';
        await API.post('/auth/finance', payload);
        toast.success(`Finance user added! Password: ${payload.password}`);
      }
      setShowModal(false);
      fetchFinanceUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this finance user?')) return;
    try {
      await API.delete(`/auth/finance/${id}`);
      toast.success('Finance user removed!');
      fetchFinanceUsers();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete');
    }
  };

  const handleResetPassword = async () => {
    if (!newPwd || newPwd.trim().length < 6) return toast.warn('Password must be at least 6 chars');
    try {
      await API.put(`/auth/finance/${resetTarget._id}`, { password: newPwd });
      toast.success(`Password reset for ${resetTarget.name}!`);
      setResetModal(false);
    } catch (err) {
      toast.error('Failed to reset password');
    }
  };

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Manage Finance Users</h2>
        {/* Only allow one Finance user as requested */}
        {financeUsers.length === 0 && (
          <button className="btn-gold d-flex align-items-center gap-2" onClick={openAdd}>
            <FaPlus /> Add Finance
          </button>
        )}
      </div>

      <div className="row g-4 mb-5">
        {loading ? (
          <div className="col-12 text-center py-5"><div className="spinner-border text-gold" /></div>
        ) : financeUsers.map((f, i) => (
          <div key={f._id} className="col-lg-4 col-md-6" data-aos="fade-up" data-aos-delay={i * 80}>
            <div className="staff-card">
              <div className="initials-avatar">{getInitials(f.name)}</div>
              <div style={{ fontFamily: 'var(--font-heading)', fontSize: '1.4rem', fontWeight: 800, marginBottom: 8, color: 'var(--text-primary)' }}>{f.name}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 600, marginBottom: 4 }}>{f.email}</div>
              <div style={{ color: 'var(--text-muted)', fontSize: '0.95rem', fontWeight: 600, marginBottom: 12 }}>📞 {f.phone || 'N/A'}</div>
              
              {f.salary > 0 && (
                <div style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 700, marginBottom: 6 }}>
                  Salary: <span style={{ color: '#66BB6A', fontSize: '1rem' }}>Rs.{f.salary?.toLocaleString()}</span> <span style={{ color: 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 500 }}>via {f.salaryType === 'online' ? '🏦 Online' : '💵 Cash'}</span>
                </div>
              )}
              {f.weeklyOffDay && (
                <div style={{ color: 'var(--text-primary)', fontSize: '0.95rem', fontWeight: 700, marginBottom: 16 }}>
                  Off Day: <span className="badge-rose" style={{ fontSize: '0.85rem' }}>{f.weeklyOffDay}</span>
                </div>
              )}
              
              <div className="d-flex gap-2 justify-content-center">
                <button onClick={() => openEdit(f)} title="Edit" style={{ background: 'rgba(232,160,180,0.08)', border: 'none', color: 'var(--accent-rose)', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaEdit /></button>
                <button onClick={() => { setResetTarget(f); setNewPwd(''); setResetModal(true); }} title="Reset Password" style={{ background: 'rgba(100,181,246,0.08)', border: 'none', color: '#64B5F6', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaKey /></button>
                <button onClick={() => handleDelete(f._id)} title="Delete" style={{ background: 'rgba(239,83,80,0.08)', border: 'none', color: '#EF5350', borderRadius: 8, padding: '6px 14px', cursor: 'pointer' }}><FaTrash /></button>
              </div>
            </div>
          </div>
        ))}
        {!loading && financeUsers.length === 0 && (
          <div className="col-12 text-center" style={{ color: 'var(--text-muted)', padding: 40 }}>No finance user added yet</div>
        )}
      </div>

      <Modal show={showModal} onHide={() => setShowModal(false)} centered className="modal-dark" size="md">
        <Modal.Header closeButton><Modal.Title>{editingId ? 'Edit Finance' : 'Add Finance'}</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="row g-3">
            <div className="col-12"><label className="form-label-gold">Name *</label><input className="form-control form-control-dark" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div className="col-12"><label className="form-label-gold">Email *</label><input type="email" className="form-control form-control-dark" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div className="col-12">
              <label className="form-label-gold">Phone *</label>
              <div className="input-group">
                <select className="form-select form-select-dark" style={{maxWidth: 110}} value={countryCode} onChange={e => setCountryCode(e.target.value)}>
                  {countryCodes.map(c => <option key={c.code} value={c.code}>{c.flag} {c.code}</option>)}
                </select>
                <input className="form-control form-control-dark" placeholder="11 digits (e.g. 03001234567)" value={form.phone} onChange={e => {
                  let val = e.target.value.replace(/\D/g, '');
                  if (val.length <= 11) setForm({...form, phone: val});
                }} />
              </div>
            </div>
            {!editingId && (
              <div className="col-12">
                <label className="form-label-gold">Password (leave blank for auto-generate)</label>
                <input type="text" className="form-control form-control-dark" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} />
              </div>
            )}
            <div className="col-12">
              <div style={{ height: 1, background: 'var(--glass-border)', margin: '8px 0' }} />
              <div style={{ color: 'var(--accent-gold)', fontWeight: 700, fontSize: '0.82rem', marginBottom: 10 }}>💰 Salary Settings</div>
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Monthly Salary (Rs.)</label>
              <input type="number" className="form-control form-control-dark" placeholder="e.g. 25000" value={form.salary} onChange={e => setForm({ ...form, salary: e.target.value })} />
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Salary Method</label>
              <select className="form-select form-select-dark" value={form.salaryType} onChange={e => setForm({ ...form, salaryType: e.target.value })}>
                <option value="cash">💵 Cash</option>
                <option value="online">🏦 Online Transfer</option>
              </select>
            </div>
            <div className="col-md-4">
              <label className="form-label-gold">Weekly Off Day</label>
              <select className="form-select form-select-dark" value={form.weeklyOffDay} onChange={e => setForm({ ...form, weeklyOffDay: e.target.value })}>
                <option value="Sunday">Sunday</option>
                <option value="Monday">Monday</option>
                <option value="Tuesday">Tuesday</option>
                <option value="Wednesday">Wednesday</option>
                <option value="Thursday">Thursday</option>
                <option value="Friday">Friday</option>
                <option value="Saturday">Saturday</option>
              </select>
            </div>
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setShowModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleSave}>Save</button>
        </Modal.Footer>
      </Modal>

      <Modal show={resetModal} onHide={() => setResetModal(false)} centered className="modal-dark">
        <Modal.Header closeButton><Modal.Title>Reset Password</Modal.Title></Modal.Header>
        <Modal.Body>
          <div className="form-group mb-3">
            <label className="form-label-gold">New Password for {resetTarget?.name}</label>
            <input type="text" className="form-control form-control-dark" value={newPwd} onChange={e => setNewPwd(e.target.value)} />
          </div>
        </Modal.Body>
        <Modal.Footer>
          <button className="btn-outline-gold" onClick={() => setResetModal(false)}>Cancel</button>
          <button className="btn-gold" onClick={handleResetPassword}>Update Password</button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

import { useState, useEffect } from 'react';
import API from '../../utils/api';
import { toast } from 'react-toastify';

const getToken    = () => localStorage.getItem('adminToken');
const authHeader  = () => ({ headers: { Authorization: `Bearer ${getToken()}` } });

export default function ManageCustomers() {
  const [customers, setCustomers] = useState([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState('');

  useEffect(() => {
    API.get('/customer/admin/list', authHeader())
      .then(res => setCustomers(res.data.data || []))
      .catch(() => toast.error('Failed to load customers'))
      .finally(() => setLoading(false));
  }, []);

  const filtered = customers.filter(c =>
    c.name?.toLowerCase().includes(search.toLowerCase()) ||
    c.email?.toLowerCase().includes(search.toLowerCase()) ||
    c.username?.toLowerCase().includes(search.toLowerCase())
  );

  const handleDelete = async (id) => {
    if (!window.confirm('Are you sure you want to delete this customer? This cannot be undone.')) return;
    try {
      await API.delete(`/customer/admin/list/${id}`, authHeader());
      setCustomers(prev => prev.filter(c => c._id !== id));
      toast.success('Customer deleted successfully');
    } catch (err) {
      toast.error('Failed to delete customer');
    }
  };

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm">Customer Accounts</h2>
        <span style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
          {customers.length} registered customer{customers.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <input
          className="form-control form-control-dark"
          placeholder="🔍 Search by name, email or username..."
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ maxWidth: 380 }}
        />
      </div>

      <div className="glass-card p-4" data-aos="fade-up">
        <div className="table-responsive">
          <table className="table-dark-custom" style={{ minWidth: 700 }}>
            <thead>
              <tr>
                <th>Photo</th>
                <th>Name</th>
                <th>Username</th>
                <th>Email</th>
                <th>Joined</th>
                <th>Last Login</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>Loading…</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={7} style={{ textAlign: 'center', color: 'var(--text-muted)', padding: 40 }}>
                  {search ? 'No customers match your search' : 'No customers registered yet'}
                </td></tr>
              ) : (
                filtered.map(c => (
                  <tr key={c._id}>
                    <td>
                      {c.picture
                        ? <img src={c.picture} alt={c.name} style={{ width: 40, height: 40, borderRadius: '50%', objectFit: 'cover', border: '2px solid rgba(232,160,180,0.3)' }} />
                        : <div style={{ width: 40, height: 40, borderRadius: '50%', background: 'rgba(232,160,180,0.15)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', color: 'var(--accent-rose)', fontWeight: 800 }}>
                            {c.name?.[0]?.toUpperCase() || '?'}
                          </div>
                      }
                    </td>
                    <td style={{ fontWeight: 700 }}>{c.name}</td>
                    <td>
                      <span style={{ background: 'rgba(232,160,180,0.08)', border: '1px solid rgba(232,160,180,0.2)', borderRadius: 6, padding: '3px 10px', fontSize: '0.82rem', color: 'var(--accent-rose)' }}>
                        @{c.username}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>{c.email}</td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {c.createdAt ? new Date(c.createdAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      {c.lastLoginAt ? new Date(c.lastLoginAt).toLocaleDateString('en-PK', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td>
                      <button 
                        onClick={() => handleDelete(c._id)} 
                        style={{ background: 'rgba(239,83,80,0.1)', border: '1px solid rgba(239,83,80,0.3)', color: '#EF5350', borderRadius: 8, padding: '4px 10px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6 }}
                        onMouseEnter={e => e.currentTarget.style.background = 'rgba(239,83,80,0.2)'}
                        onMouseLeave={e => e.currentTarget.style.background = 'rgba(239,83,80,0.1)'}
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

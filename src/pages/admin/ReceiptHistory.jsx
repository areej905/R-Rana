import { useState, useEffect } from 'react';
import { FaFileInvoiceDollar, FaPrint, FaSearch } from 'react-icons/fa';
import API from '../../utils/api';
import { toast } from 'react-toastify';
import ReceiptDocument from '../../components/ReceiptDocument';

export default function ReceiptHistory() {
  const [receipts, setReceipts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  useEffect(() => {
    fetchReceipts();
  }, []);

  const fetchReceipts = async () => {
    setLoading(true);
    try {
      const res = await API.get('/reports/receipts');
      setReceipts(res.data.data);
    } catch (err) {
      toast.error('Failed to load receipts');
    } finally {
      setLoading(false);
    }
  };

  const filtered = receipts.filter(r =>
    r.id?.toLowerCase().includes(search.toLowerCase()) ||
    r.customerName?.toLowerCase().includes(search.toLowerCase()) ||
    r.phone?.includes(search)
  );

  return (
    <div>
      <div className="topbar">
        <h2 className="gradient-heading-sm"><FaFileInvoiceDollar /> Receipt History</h2>
      </div>

      <div className="glass-card p-4 mb-4" data-aos="fade-up">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20, flexWrap: 'wrap', gap: 15 }}>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            History of all Paid Bookings and Delivered Orders.
          </p>
          <div style={{ position: 'relative', width: 250 }}>
            <FaSearch style={{ position: 'absolute', top: 12, left: 12, color: 'var(--text-muted)' }} />
            <input
              type="text"
              className="form-control form-control-dark"
              placeholder="Search ID, Name, Phone..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              style={{ paddingLeft: 35 }}
            />
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5"><div className="spinner-border text-gold" /></div>
        ) : (
          <div className="table-responsive">
            <table className="table-dark-custom" style={{ minWidth: 800 }}>
              <thead>
                <tr>
                  <th>Receipt No / ID</th>
                  <th>Type</th>
                  <th>Customer</th>
                  <th>Date</th>
                  <th>Total Amount</th>
                  <th>Method</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map(r => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700, color: 'var(--accent-gold)' }}>{r.id}</td>
                    <td>
                      <span style={{
                        padding: '3px 10px', borderRadius: 8, fontSize: '0.75rem', fontWeight: 700,
                        background: r.type === 'booking' ? 'rgba(232,160,180,0.1)' : 'rgba(102,187,106,0.1)',
                        color: r.type === 'booking' ? '#E8A0B4' : '#66BB6A'
                      }}>
                        {r.type.toUpperCase()}
                      </span>
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{r.customerName}</div>
                      <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{r.phone}</div>
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                      {new Date(r.updatedAt || r.date).toLocaleDateString('en-PK', { year: 'numeric', month: 'short', day: 'numeric' })}
                    </td>
                    <td style={{ color: '#66BB6A', fontWeight: 700 }}>Rs. {r.totalAmount?.toLocaleString()}</td>
                    <td style={{ textTransform: 'capitalize', fontSize: '0.85rem' }}>{r.paymentMethod}</td>
                    <td>
                      <button onClick={() => setSelectedReceipt(r)} className="btn-gold" style={{ padding: '6px 12px', fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <FaPrint /> View Receipt
                      </button>
                    </td>
                  </tr>
                ))}
                {filtered.length === 0 && (
                  <tr><td colSpan="7" className="text-center py-4" style={{ color: 'var(--text-muted)' }}>No receipts found</td></tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {selectedReceipt && (
        <ReceiptDocument data={selectedReceipt} onClose={() => setSelectedReceipt(null)} />
      )}
    </div>
  );
}

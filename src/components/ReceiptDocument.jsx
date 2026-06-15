import { FaPrint, FaTimes, FaDownload } from 'react-icons/fa';

export default function ReceiptDocument({ data, onClose }) {
  if (!data) return null;

  const isOrder = data.type === 'order';
  const receiptDate = new Date(data.date || data.updatedAt).toLocaleDateString('en-PK', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const receiptHTML = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Receipt – ${data.id || data.receiptId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Arial, sans-serif;
      background: #fff;
      color: #111;
      padding: 40px;
      max-width: 480px;
      margin: auto;
    }
    .logo { text-align: center; margin-bottom: 6px; }
    .logo h1 {
      font-size: 2rem;
      color: #C4943A;
      font-weight: 900;
      letter-spacing: 2px;
    }
    .logo p { font-size: 0.8rem; color: #666; margin-top: 2px; }
    .divider { border: none; border-top: 2px dashed #ddd; margin: 16px 0; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 16px; font-size: 0.82rem; line-height: 1.7; }
    .meta strong { color: #333; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; margin-bottom: 16px; }
    thead tr { border-bottom: 2px solid #222; }
    th { padding: 8px 4px; text-align: left; font-weight: 700; color: #333; }
    th:last-child { text-align: right; }
    tbody tr { border-bottom: 1px solid #f0f0f0; }
    td { padding: 8px 4px; color: #444; }
    td:nth-child(2) { text-align: center; }
    td:last-child { text-align: right; font-weight: 600; }
    .totals { background: #f9f9f9; border-radius: 8px; padding: 14px 16px; margin-bottom: 24px; }
    .total-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 0.88rem; }
    .grand { font-size: 1.1rem; font-weight: 800; border-top: 2px dashed #ccc; padding-top: 10px; margin-top: 8px; color: #111; }
    .method { color: #2E7D32; font-weight: 700; font-size: 0.8rem; margin-top: 4px; }
    .stamp-row { display: flex; justify-content: center; margin: 24px 0; }
    .stamp {
      border: 3px solid #27AE60;
      color: #27AE60;
      border-radius: 8px;
      padding: 10px 24px;
      transform: rotate(-8deg);
      display: inline-block;
      text-align: center;
      background: rgba(39,174,96,0.05);
    }
    .stamp .big { font-size: 1.8rem; font-weight: 900; letter-spacing: 5px; display: block; }
    .stamp .small { font-size: 0.6rem; letter-spacing: 2px; border-top: 1px solid #27AE60; margin-top: 4px; padding-top: 3px; }
    .footer { text-align: center; font-size: 0.75rem; color: #888; margin-top: 10px; }
    .footer strong { color: #C4943A; }
    @media print {
      body { padding: 20px; }
      button { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="logo">
    <h1>✦ Beautify Hub</h1>
    <p>Beauty & Grooming | Your Premium Salon Experience</p>
    <p>📍 Salon Road, Beauty City &nbsp;|&nbsp; 📞 +92-300-0000000</p>
  </div>

  <hr class="divider" />

  <div class="meta">
    <div>
      <strong>Receipt No:</strong> ${data.id || data.receiptId}<br />
      <strong>Type:</strong> ${isOrder ? '🛍️ Product Order' : '💆 Service Booking'}<br />
      <strong>Date:</strong> ${receiptDate}
    </div>
    <div style="text-align:right">
      <strong>Billed To:</strong><br />
      ${data.customerName || 'Walk-in Customer'}<br />
      ${data.phone || ''}
    </div>
  </div>

  <hr class="divider" />

  <table>
    <thead>
      <tr>
        <th>Description</th>
        <th style="text-align:center">Qty</th>
        <th style="text-align:right">Amount</th>
      </tr>
    </thead>
    <tbody>
      ${(data.items || []).map(item => `
        <tr>
          <td>${item.name || '—'}</td>
          <td style="text-align:center">${item.quantity || 1}</td>
          <td style="text-align:right">Rs. ${(item.price || 0).toLocaleString()}</td>
        </tr>
      `).join('')}
    </tbody>
  </table>

  <div class="totals">
    <div class="total-row"><span>Subtotal</span><span>Rs. ${(data.totalAmount || 0).toLocaleString()}</span></div>
    <div class="total-row"><span>Discount</span><span>Rs. 0</span></div>
    <div class="total-row grand"><span>Total Paid</span><span>Rs. ${(data.totalAmount || 0).toLocaleString()}</span></div>
    <div class="total-row method">
      <span>Payment Method</span>
      <span>✔ ${data.paymentMethod === 'cod' ? 'Cash on Delivery' : (data.paymentMethod || 'Cash')}</span>
    </div>
  </div>

  <div class="stamp-row">
    <div class="stamp">
      <span class="big">PAID</span>
      <span class="small">BEAUTIFY HUB &nbsp;·&nbsp; ${new Date().toLocaleDateString('en-PK')}</span>
    </div>
  </div>

  <div class="footer">
    <strong>Thank you for choosing Beautify Hub! 💖</strong><br />
    This is a computer-generated receipt and does not require a physical signature.<br />
    For queries, contact: info@beautifyhub.com
  </div>

  <script>
    window.onload = function() { window.print(); }
  </script>
</body>
</html>`;

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=560,height=800');
    win.document.write(receiptHTML);
    win.document.close();
  };

  const handleDownload = () => {
    const blob = new Blob([receiptHTML], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Receipt-${data.id || data.receiptId}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,0.85)', backdropFilter: 'blur(8px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20
    }} onClick={onClose}>
      <div style={{
        background: '#fff', color: '#111', width: '100%', maxWidth: 460,
        borderRadius: 12, overflow: 'hidden',
        boxShadow: '0 24px 60px rgba(0,0,0,0.6)',
        fontFamily: "'Segoe UI', Arial, sans-serif"
      }} onClick={e => e.stopPropagation()}>

        {/* Action bar */}
        <div style={{ background: '#f5f5f5', padding: '12px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #ddd' }}>
          <div style={{ display: 'flex', gap: 10 }}>
            <button onClick={handlePrint} style={{ background: '#C4943A', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
              <FaPrint /> Print / Save PDF
            </button>
            <button onClick={handleDownload} style={{ background: '#2E7D32', color: '#fff', border: 'none', padding: '8px 16px', borderRadius: 8, cursor: 'pointer', fontWeight: 700, display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.85rem' }}>
              <FaDownload /> Download
            </button>
          </div>
          <button onClick={onClose} style={{ background: '#EF5350', color: '#fff', border: 'none', padding: '8px 12px', borderRadius: 8, cursor: 'pointer' }}>
            <FaTimes />
          </button>
        </div>

        {/* Receipt Preview */}
        <div style={{ padding: '28px 30px', maxHeight: '80vh', overflowY: 'auto', background: '#fff' }}>
          {/* Header */}
          <div style={{ textAlign: 'center', marginBottom: 16 }}>
            <div style={{ fontSize: '1.7rem', fontWeight: 900, color: '#C4943A', letterSpacing: 2 }}>✦ Beautify Hub</div>
            <div style={{ fontSize: '0.75rem', color: '#777', marginTop: 3 }}>Beauty &amp; Grooming | Your Premium Salon Experience</div>
            <div style={{ fontSize: '0.72rem', color: '#999', marginTop: 2 }}>📍 Salon Road, Beauty City &nbsp;|&nbsp; 📞 +92-300-0000000</div>
          </div>

          <div style={{ borderTop: '2px dashed #ccc', margin: '14px 0' }} />

          {/* Meta */}
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.78rem', marginBottom: 14, lineHeight: 1.7 }}>
            <div>
              <div><strong>Receipt No:</strong> <span style={{ color: '#C4943A', fontWeight: 700 }}>{data.id || data.receiptId}</span></div>
              <div><strong>Type:</strong> {isOrder ? '🛍️ Product Order' : '💆 Service Booking'}</div>
              <div><strong>Date:</strong> {receiptDate}</div>
            </div>
            <div style={{ textAlign: 'right' }}>
              <div><strong>Billed To:</strong></div>
              <div style={{ fontWeight: 700 }}>{data.customerName || 'Walk-in'}</div>
              <div style={{ color: '#666' }}>{data.phone || ''}</div>
            </div>
          </div>

          <div style={{ borderTop: '2px dashed #ccc', margin: '14px 0' }} />

          {/* Items */}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.8rem', marginBottom: 14 }}>
            <thead>
              <tr style={{ borderBottom: '2px solid #222' }}>
                <th style={{ padding: '7px 4px', textAlign: 'left' }}>Description</th>
                <th style={{ padding: '7px 4px', textAlign: 'center' }}>Qty</th>
                <th style={{ padding: '7px 4px', textAlign: 'right' }}>Amount</th>
              </tr>
            </thead>
            <tbody>
              {(data.items || []).map((item, i) => (
                <tr key={i} style={{ borderBottom: '1px solid #f0f0f0' }}>
                  <td style={{ padding: '7px 4px', color: '#333' }}>{item.name}</td>
                  <td style={{ padding: '7px 4px', textAlign: 'center', color: '#555' }}>{item.quantity || 1}</td>
                  <td style={{ padding: '7px 4px', textAlign: 'right', fontWeight: 600 }}>Rs. {(item.price || 0).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Totals */}
          <div style={{ background: '#f9f9f9', borderRadius: 8, padding: '12px 14px', marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '3px 0' }}>
              <span>Subtotal</span><span>Rs. {(data.totalAmount || 0).toLocaleString()}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.82rem', padding: '3px 0' }}>
              <span>Discount</span><span>Rs. 0</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 800, fontSize: '1.05rem', borderTop: '2px dashed #ccc', marginTop: 8, paddingTop: 8 }}>
              <span>Total Paid</span><span>Rs. {(data.totalAmount || 0).toLocaleString()}</span>
            </div>
            <div style={{ fontSize: '0.75rem', color: '#2E7D32', fontWeight: 700, marginTop: 5 }}>
              ✔ Paid via: {data.paymentMethod === 'cod' ? 'Cash on Delivery' : (data.paymentMethod || 'Cash')}
            </div>
          </div>

          {/* Stamp */}
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 18 }}>
            <div style={{ border: '3px solid #27AE60', color: '#27AE60', borderRadius: 8, padding: '8px 20px', transform: 'rotate(-8deg)', textAlign: 'center', background: 'rgba(39,174,96,0.05)' }}>
              <div style={{ fontSize: '1.6rem', fontWeight: 900, letterSpacing: 5 }}>PAID</div>
              <div style={{ fontSize: '0.55rem', letterSpacing: 2, borderTop: '1px solid #27AE60', marginTop: 3, paddingTop: 3 }}>
                BEAUTIFY HUB · {new Date().toLocaleDateString('en-PK')}
              </div>
            </div>
          </div>

          {/* Footer */}
          <div style={{ textAlign: 'center', fontSize: '0.7rem', color: '#888' }}>
            <div style={{ color: '#C4943A', fontWeight: 700, marginBottom: 3 }}>Thank you for choosing Beautify Hub! 💖</div>
            <div>This is a computer-generated receipt.</div>
            <div>For queries: info@beautifyhub.com</div>
          </div>
        </div>
      </div>
    </div>
  );
}

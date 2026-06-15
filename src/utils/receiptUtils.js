// Utility: generate and auto-download a receipt as an HTML file (works as PDF via browser)
export function generateReceiptHTML(data) {
  const isOrder = data.type === 'order';
  const receiptDate = new Date(data.date || data.updatedAt || Date.now()).toLocaleDateString('en-PK', {
    year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
  });

  const itemsHTML = (data.items || []).map(item => `
    <tr>
      <td>${item.name || item.productName || '—'}</td>
      <td style="text-align:center">${item.quantity || 1}</td>
      <td style="text-align:right">Rs. ${(item.price || 0).toLocaleString()}</td>
    </tr>
  `).join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Receipt – ${data.id || data.receiptId || data.bookingId || data.orderId}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Segoe UI', Arial, sans-serif; background: #fff; color: #111; padding: 40px; max-width: 480px; margin: auto; }
    .logo { text-align: center; margin-bottom: 6px; }
    .logo h1 { font-size: 2rem; color: #C4943A; font-weight: 900; letter-spacing: 2px; }
    .logo p { font-size: 0.8rem; color: #666; margin-top: 2px; }
    .divider { border: none; border-top: 2px dashed #ddd; margin: 14px 0; }
    .meta { display: flex; justify-content: space-between; margin-bottom: 14px; font-size: 0.82rem; line-height: 1.7; }
    .meta strong { color: #333; }
    table { width: 100%; border-collapse: collapse; font-size: 0.85rem; margin-bottom: 14px; }
    thead tr { border-bottom: 2px solid #222; }
    th { padding: 8px 4px; text-align: left; font-weight: 700; color: #333; }
    th:last-child { text-align: right; }
    tbody tr { border-bottom: 1px solid #f0f0f0; }
    td { padding: 8px 4px; color: #444; }
    td:nth-child(2) { text-align: center; }
    td:last-child { text-align: right; font-weight: 600; }
    .totals { background: #f9f9f9; border-radius: 8px; padding: 14px 16px; margin-bottom: 22px; }
    .total-row { display: flex; justify-content: space-between; padding: 4px 0; font-size: 0.88rem; }
    .grand { font-size: 1.1rem; font-weight: 800; border-top: 2px dashed #ccc; padding-top: 10px; margin-top: 8px; color: #111; }
    .method { color: #2E7D32; font-weight: 700; font-size: 0.8rem; margin-top: 4px; }
    .stamp-row { display: flex; justify-content: center; margin: 20px 0; }
    .stamp { border: 3px solid #27AE60; color: #27AE60; border-radius: 8px; padding: 10px 24px; transform: rotate(-8deg); display: inline-block; text-align: center; background: rgba(39,174,96,0.05); }
    .stamp .big { font-size: 1.8rem; font-weight: 900; letter-spacing: 5px; display: block; }
    .stamp .small { font-size: 0.6rem; letter-spacing: 2px; border-top: 1px solid #27AE60; margin-top: 4px; padding-top: 3px; }
    .footer { text-align: center; font-size: 0.75rem; color: #888; margin-top: 10px; }
    .footer strong { color: #C4943A; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="logo">
    <h1>✦ Beautify Hub</h1>
    <p>Beauty &amp; Grooming | Your Premium Salon Experience</p>
    <p>📍 Salon Road, Beauty City &nbsp;|&nbsp; 📞 +92-300-0000000</p>
  </div>
  <hr class="divider" />
  <div class="meta">
    <div>
      <strong>Receipt No:</strong> ${data.id || data.receiptId || data.bookingId || data.orderId}<br />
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
    <thead><tr><th>Description</th><th style="text-align:center">Qty</th><th style="text-align:right">Amount</th></tr></thead>
    <tbody>${itemsHTML}</tbody>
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
    Keep this receipt to show at the salon for verification.
  </div>
</body>
</html>`;
}

// Auto-download receipt HTML (browser will offer "Save as PDF" option too)
export function downloadReceiptPDF(data) {
  const html = generateReceiptHTML(data);
  const blob = new Blob([html], { type: 'text/html' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  const id   = data.id || data.receiptId || data.bookingId || data.orderId || 'receipt';
  a.href     = url;
  a.download = `BeautifyHub-Receipt-${id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Open receipt in new window and auto-print (for admin)
export function printReceipt(data) {
  const html = generateReceiptHTML(data);
  const win  = window.open('', '_blank', 'width=560,height=800');
  win.document.write(html + '<script>window.onload=function(){window.print()}<\/script>');
  win.document.close();
}

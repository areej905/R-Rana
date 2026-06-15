import PDFDocument from 'pdfkit'

// ─────────────────────────────────────────────────────────────
//  Helper: build PDF into buffer (safe, no stream crash)
// ─────────────────────────────────────────────────────────────
const buildPDF = (buildFn) =>
  new Promise((resolve, reject) => {
    const doc    = new PDFDocument({ size: 'A4', margin: 40, autoFirstPage: true })
    const chunks = []
    doc.on('data',  c => chunks.push(c))
    doc.on('end',   () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
    try { buildFn(doc) } catch (e) { reject(e) }
  })

// ─────────────────────────────────────────────────────────────
//  Booking Receipt PDF
// ─────────────────────────────────────────────────────────────
export const generateBookingReceipt = async (res, booking) => {
  try {
    const buf = await buildPDF(doc => {
      doc.rect(0, 0, 595, 72).fill('#1C0A1A')
      doc.fontSize(20).fillColor('#E8A0B4').font('Helvetica-Bold')
         .text('BEAUTIFYHUB SALON', 40, 16, { width: 515, align: 'center' })
      doc.fontSize(10).fillColor('#D4A853').font('Helvetica')
         .text('Booking Receipt', 40, 46, { width: 515, align: 'center' })

      doc.moveDown(3.5)
      const fields = [
        ['Booking ID',      booking.bookingId],
        ['Customer',        booking.customerName],
        ['Phone',           booking.phone],
        ['Email',           booking.email || 'N/A'],
        ['Date',            new Date(booking.bookingDate).toDateString()],
        ['Time Slot',       booking.timeSlot],
        ['Payment Method',  booking.paymentMethod],
        ['Payment Status',  booking.paymentStatus],
        ['Booking Status',  booking.status],
      ]
      fields.forEach(([l, v]) => {
        doc.fontSize(10).fillColor('#888').text(`${l}:  `, { continued: true })
           .fillColor('#111').text(String(v || ''))
      })
      doc.moveDown()
      doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor('#ddd').stroke()
      doc.moveDown()
      doc.fontSize(12).fillColor('#c46a85').font('Helvetica-Bold').text('Services:')
      doc.font('Helvetica').fillColor('#333').fontSize(10)
      if (booking.selectedServices?.length) {
        booking.selectedServices.forEach(s => doc.text(`  - ${s.name || s}`))
      }
      doc.moveDown()
      doc.moveTo(40, doc.y).lineTo(555, doc.y).strokeColor('#ddd').stroke()
      doc.moveDown()
      doc.fontSize(13).fillColor('#b8913a').font('Helvetica-Bold')
         .text(`Total:  PKR ${(booking.totalAmount || 0).toLocaleString()}`, { align: 'right' })
      doc.end()
    })

    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=receipt-${booking.bookingId}.pdf`)
    res.setHeader('Content-Length', buf.length)
    res.end(buf)
  } catch (err) {
    console.error('❌ Receipt PDF error:', err.message)
    if (!res.headersSent) res.status(500).json({ message: 'PDF generation failed' })
  }
}

// ─────────────────────────────────────────────────────────────
//  Revenue Report PDF
// ─────────────────────────────────────────────────────────────
export const generateRevenueReport = async (res, daily = [], expenses = [], range = {}) => {
  try {
    const buf = await buildPDF(doc => {
      // Colors
      const ROSE  = '#c46a85'
      const GOLD  = '#b8913a'
      const DARK  = '#222222'
      const MUTED = '#888888'
      const GREEN = '#2d7a2d'
      const RED   = '#b92222'
      const pageW = 515

      // Totals
      const totalRev  = daily.reduce((s, d) => s + (d.totalRevenue  || 0), 0)
      const totalExp  = expenses.reduce((s, e) => s + (e.amount     || 0), 0)
      const netProfit = totalRev - totalExp
      const totalBook = daily.reduce((s, d) => s + (d.totalBookings || 0), 0)
      const totalConf = daily.reduce((s, d) => s + (d.confirmed     || 0), 0)
      const totalComp = daily.reduce((s, d) => s + (d.completed     || 0), 0)
      const totalCanc = daily.reduce((s, d) => s + (d.cancelled     || 0), 0)
      const totalPend = daily.reduce((s, d) => s + (d.pending       || 0), 0)
      const totalCash = daily.reduce((s, d) => s + (d.cashRev       || 0), 0)
      const totalJazz = daily.reduce((s, d) => s + (d.jazzcashRev   || 0), 0)
      const totalEasy = daily.reduce((s, d) => s + (d.easypaisaRev  || 0), 0)
      const period    = range.from
        ? `${range.from}  to  ${range.to || new Date().toISOString().split('T')[0]}`
        : 'All Time'

      // ── HEADER ──────────────────────────────────────────────
      doc.rect(0, 0, 595, 72).fill('#1C0A1A')
      doc.fontSize(22).fillColor('#E8A0B4').font('Helvetica-Bold')
         .text('BEAUTIFYHUB SALON', 40, 16, { width: pageW, align: 'center' })
      doc.fontSize(10).fillColor('#D4A853').font('Helvetica')
         .text('Revenue & Analytics Report', 40, 46, { width: pageW, align: 'center' })
      doc.rect(0, 72, 595, 2).fill('#D4A853')
      doc.rect(0, 74, 595, 22).fill('#f7eef2')
      doc.fontSize(8).fillColor(MUTED)
         .text(`Generated: ${new Date().toLocaleString()}`, 44, 81, { width: 230 })
         .text(`Period: ${period}`, 44, 81, { width: pageW, align: 'right' })

      // ── KPI BOXES ────────────────────────────────────────────
      const kpiY = 108
      const kpis = [
        { label: 'Total Revenue',  value: `Rs.${totalRev.toLocaleString()}`,   color: GOLD  },
        { label: 'Total Expenses', value: `Rs.${totalExp.toLocaleString()}`,   color: RED   },
        { label: 'Net Profit',     value: `Rs.${netProfit.toLocaleString()}`,  color: netProfit >= 0 ? GREEN : RED },
        { label: 'Bookings',       value: totalBook.toString(),                color: ROSE  },
      ]
      const bw = 123, bh = 50
      kpis.forEach((k, i) => {
        const bx = 40 + i * (bw + 4)
        doc.rect(bx, kpiY, bw, bh).fill('#f9f9f9')
        doc.rect(bx, kpiY, 4, bh).fill(k.color)
        doc.fontSize(13).fillColor(k.color).font('Helvetica-Bold')
           .text(k.value, bx + 8, kpiY + 8, { width: bw - 14 })
        doc.fontSize(8).fillColor(MUTED).font('Helvetica')
           .text(k.label, bx + 8, kpiY + 32, { width: bw - 14 })
      })

      // ── STATUS ROW ───────────────────────────────────────────
      const stY = kpiY + bh + 8
      const statuses = [
        { label: 'Confirmed', val: totalConf, color: '#2e7d2e' },
        { label: 'Completed', val: totalComp, color: '#1565c0' },
        { label: 'Cancelled', val: totalCanc, color: RED },
        { label: 'Pending',   val: totalPend, color: '#e65100' },
      ]
      const sw = 127
      statuses.forEach((s, i) => {
        const sx = 40 + i * (sw + 4)
        doc.rect(sx, stY, sw, 28).fill('#f4f4f4')
        doc.rect(sx, stY, 4, 28).fill(s.color)
        doc.fontSize(14).fillColor(s.color).font('Helvetica-Bold')
           .text(s.val.toString(), sx + 10, stY + 2, { width: 50 })
        doc.fontSize(8).fillColor(MUTED).font('Helvetica')
           .text(s.label, sx + 10, stY + 16, { width: sw - 14 })
      })

      // ── PAYMENT ROW ──────────────────────────────────────────
      const pmY = stY + 36
      const payments = [
        { label: 'Cash',      val: totalCash, color: GOLD },
        { label: 'JazzCash',  val: totalJazz, color: '#c62a85' },
        { label: 'EasyPaisa', val: totalEasy, color: '#00796b' },
      ]
      const pmW = 169
      payments.forEach((p, i) => {
        const px = 40 + i * (pmW + 4)
        doc.rect(px, pmY, pmW, 24).fill('#fafafa')
        doc.rect(px, pmY, 4, 24).fill(p.color)
        doc.fontSize(10).fillColor(p.color).font('Helvetica-Bold')
           .text(`Rs.${(p.val || 0).toLocaleString()}`, px + 8, pmY + 3, { width: pmW - 12 })
        doc.fontSize(8).fillColor(MUTED).font('Helvetica')
           .text(p.label, px + 8, pmY + 14, { width: pmW - 12 })
      })

      // ── DAILY TABLE ──────────────────────────────────────────
      let curY = pmY + 32
      doc.rect(40, curY, pageW, 20).fill('#1C0A1A')
      doc.fontSize(9).fillColor('#E8A0B4').font('Helvetica-Bold')
         .text('DAILY REVENUE BREAKDOWN', 48, curY + 5)
      curY += 20

      if (daily.length === 0) {
        doc.rect(40, curY, pageW, 24).fill('#f8f8f8')
        doc.fontSize(9).fillColor(MUTED).font('Helvetica')
           .text('No booking data for this period.', 48, curY + 7)
        curY += 32
      } else {
        const cols = [
          { h: 'Date',      w: 68 },
          { h: 'Revenue',   w: 70 },
          { h: 'Bookings',  w: 52 },
          { h: 'Confirmed', w: 55 },
          { h: 'Completed', w: 55 },
          { h: 'Cancelled', w: 55 },
          { h: 'Pending',   w: 50 },
          { h: 'Online',    w: 60 },
        ]

        // Table header
        doc.rect(40, curY, pageW, 16).fill('#e8d4dc')
        let cx = 44
        cols.forEach(c => {
          doc.fontSize(7.5).fillColor(DARK).font('Helvetica-Bold')
             .text(c.h, cx, curY + 4, { width: c.w - 4 })
          cx += c.w
        })
        curY += 16

        daily.forEach((d, idx) => {
          if (curY > 740) { doc.addPage(); curY = 40 }
          doc.rect(40, curY, pageW, 15).fill(idx % 2 === 0 ? '#f9f3f5' : '#ffffff')
          cx = 44
          const online = (d.jazzcashRev || 0) + (d.easypaisaRev || 0)
          const vals = [
            String(d.date || ''),
            `Rs.${(d.totalRevenue || 0).toLocaleString()}`,
            String(d.totalBookings || 0),
            String(d.confirmed  || 0),
            String(d.completed  || 0),
            String(d.cancelled  || 0),
            String(d.pending    || 0),
            `Rs.${online.toLocaleString()}`,
          ]
          cols.forEach((c, j) => {
            doc.fontSize(7.5).fillColor(j === 1 ? '#7a5800' : DARK).font('Helvetica')
               .text(vals[j], cx, curY + 4, { width: c.w - 4, ellipsis: true })
            cx += c.w
          })
          curY += 15
        })

        // Totals row
        doc.rect(40, curY, pageW, 16).fill('#dfc8d0')
        cx = 44
        const tv = [
          'TOTAL', `Rs.${totalRev.toLocaleString()}`,
          String(totalBook), String(totalConf), String(totalComp),
          String(totalCanc), String(totalPend),
          `Rs.${(totalJazz + totalEasy).toLocaleString()}`,
        ]
        cols.forEach((c, j) => {
          doc.fontSize(8).fillColor(j === 1 ? GOLD : DARK).font('Helvetica-Bold')
             .text(tv[j], cx, curY + 4, { width: c.w - 4 })
          cx += c.w
        })
        curY += 20
      }

      // ── EXPENSES ─────────────────────────────────────────────
      if (curY > 680) { doc.addPage(); curY = 40 }
      curY += 6
      doc.rect(40, curY, pageW, 20).fill('#1C0A1A')
      doc.fontSize(9).fillColor('#E8A0B4').font('Helvetica-Bold')
         .text('EXPENSES', 48, curY + 5)
      curY += 20

      if (expenses.length === 0) {
        doc.rect(40, curY, pageW, 22).fill('#f8f8f8')
        doc.fontSize(9).fillColor(MUTED).font('Helvetica').text('No expenses recorded.', 48, curY + 6)
        curY += 28
      } else {
        const ec = [
          { h: 'Title',    w: 165 },
          { h: 'Category', w: 100 },
          { h: 'Amount',   w: 90  },
          { h: 'Date',     w: 90  },
          { h: 'Notes',    w: 70  },
        ]
        doc.rect(40, curY, pageW, 16).fill('#e8d4dc')
        let ecx = 44
        ec.forEach(c => {
          doc.fontSize(7.5).fillColor(DARK).font('Helvetica-Bold')
             .text(c.h, ecx, curY + 4, { width: c.w - 4 })
          ecx += c.w
        })
        curY += 16

        expenses.forEach((e, idx) => {
          if (curY > 740) { doc.addPage(); curY = 40 }
          doc.rect(40, curY, pageW, 15).fill(idx % 2 === 0 ? '#f9f3f5' : '#ffffff')
          ecx = 44
          const ev = [
            String(e.title || ''), String(e.category || '—'),
            `Rs.${(e.amount || 0).toLocaleString()}`,
            e.date ? new Date(e.date).toLocaleDateString() : '—',
            String(e.notes || '—'),
          ]
          ec.forEach((c, j) => {
            doc.fontSize(7.5).fillColor(j === 2 ? RED : DARK).font('Helvetica')
               .text(ev[j], ecx, curY + 4, { width: c.w - 4, ellipsis: true })
            ecx += c.w
          })
          curY += 15
        })

        doc.rect(40, curY, pageW, 18).fill('#fde8e8')
        doc.fontSize(9).fillColor(RED).font('Helvetica-Bold')
           .text(`Total Expenses:  Rs.${totalExp.toLocaleString()}`, 44, curY + 4, { width: pageW - 8, align: 'right' })
        curY += 22
      }

      // ── NET PROFIT ───────────────────────────────────────────
      if (curY > 700) { doc.addPage(); curY = 40 }
      curY += 8
      const pColor = netProfit >= 0 ? GREEN : RED
      const pBg    = netProfit >= 0 ? '#e8f5e8' : '#fce8e8'
      doc.rect(40, curY, pageW, 36).fill(pBg)
      doc.rect(40, curY, 5, 36).fill(pColor)
      doc.fontSize(11).fillColor(pColor).font('Helvetica-Bold')
         .text(
           `Net Profit = Rs.${totalRev.toLocaleString()} - Rs.${totalExp.toLocaleString()} = Rs.${netProfit.toLocaleString()}`,
           50, curY + 6, { width: pageW - 20 }
         )
      doc.fontSize(8).fillColor(pColor).font('Helvetica')
         .text(netProfit >= 0 ? 'Profitable Period' : 'Loss Period', 50, curY + 22)

      // ── FOOTER ───────────────────────────────────────────────
      doc.fontSize(8).fillColor(MUTED).font('Helvetica')
         .text('BeautifyHub Salon  |  Confidential Revenue Report', 40, 800, { width: pageW, align: 'center' })

      doc.end()
    })

    const fileName = `BeautifyHub-Revenue-${new Date().toISOString().split('T')[0]}.pdf`
    res.setHeader('Content-Type', 'application/pdf')
    res.setHeader('Content-Disposition', `attachment; filename=${fileName}`)
    res.setHeader('Content-Length', buf.length)
    res.end(buf)
  } catch (err) {
    console.error('❌ Revenue PDF error:', err.message)
    if (!res.headersSent) res.status(500).json({ message: 'PDF generation failed: ' + err.message })
  }
}

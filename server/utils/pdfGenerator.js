import PDFDocument from 'pdfkit'

/**
 * Generate a booking receipt PDF and pipe to response stream
 * @param {object} res - Express response object
 * @param {object} booking - Booking document (populated)
 */
export const generateBookingReceipt = (res, booking) => {
  const doc = new PDFDocument({ margin: 50 })

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', `attachment; filename=receipt-${booking.bookingId}.pdf`)

  doc.pipe(res)

  // Header
  doc.fontSize(22).fillColor('#a0566b').text('BeautifyHub Salon', { align: 'center' })
  doc.fontSize(12).fillColor('#555').text('Booking Receipt', { align: 'center' })
  doc.moveDown()
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke()
  doc.moveDown()

  // Details
  doc.fontSize(12).fillColor('#333')
  doc.text(`Booking ID: ${booking.bookingId}`)
  doc.text(`Customer: ${booking.customerName}`)
  doc.text(`Phone: ${booking.phone}`)
  doc.text(`Email: ${booking.email || 'N/A'}`)
  doc.text(`Date: ${new Date(booking.bookingDate).toDateString()}`)
  doc.text(`Time Slot: ${booking.timeSlot}`)
  doc.text(`Payment Method: ${booking.paymentMethod}`)
  doc.text(`Payment Status: ${booking.paymentStatus}`)
  doc.text(`Booking Status: ${booking.status}`)
  doc.moveDown()

  // Services
  doc.fontSize(14).fillColor('#a0566b').text('Services:')
  doc.fontSize(12).fillColor('#333')
  if (booking.selectedServices && booking.selectedServices.length > 0) {
    booking.selectedServices.forEach((srv) => {
      const name = srv.name || srv.toString()
      doc.text(`  - ${name}`)
    })
  }
  doc.moveDown()

  // Total
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke()
  doc.moveDown()
  doc.fontSize(14).fillColor('#333').text(`Total Amount: PKR ${booking.totalAmount}`, { align: 'right' })

  doc.end()
}

/**
 * Generate a revenue report PDF and pipe to response stream
 * @param {object} res - Express response object
 * @param {Array} data - Array of RevenueSummary documents
 */
export const generateRevenueReport = (res, data) => {
  const doc = new PDFDocument({ margin: 50 })

  res.setHeader('Content-Type', 'application/pdf')
  res.setHeader('Content-Disposition', 'attachment; filename=revenue-report.pdf')

  doc.pipe(res)

  doc.fontSize(22).fillColor('#a0566b').text('BeautifyHub Salon', { align: 'center' })
  doc.fontSize(12).fillColor('#555').text('Revenue Report', { align: 'center' })
  doc.moveDown()
  doc.moveTo(50, doc.y).lineTo(550, doc.y).stroke()
  doc.moveDown()

  data.forEach((row) => {
    doc.fontSize(11).fillColor('#333')
    doc.text(
      `Date: ${new Date(row.date).toDateString()} | Revenue: PKR ${row.totalRevenue} | Bookings: ${row.totalBookings} | Completed: ${row.completedBookings} | Cancelled: ${row.cancelledBookings}`
    )
  })

  doc.end()
}

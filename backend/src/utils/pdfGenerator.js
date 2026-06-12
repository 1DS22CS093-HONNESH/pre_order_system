const PDFDocument = require('pdfkit');

/**
 * Generate a PDF invoice and pipe it to a writeable stream (like express response)
 */
const generateInvoicePDF = (booking, restaurant, user, stream) => {
  const doc = new PDFDocument({ margin: 50 });

  // Pipe to response/stream
  doc.pipe(stream);

  // Styling helpers
  const blueColor = '#1e3a8a';
  const grayColor = '#4b5563';
  const lightGrayColor = '#f3f4f6';

  // 1. Header (Company Logo Placeholder & Title)
  doc.fillColor(blueColor)
     .fontSize(22)
     .text('SmartDine Invoice', 50, 45, { bold: true });
  
  doc.fillColor(grayColor)
     .fontSize(10)
     .text('Smart Restaurant & Reservation Platform', 50, 70);

  doc.fontSize(10)
     .text(`Invoice Date: ${new Date().toLocaleDateString()}`, 400, 45, { align: 'right' })
     .text(`Invoice No: INV-${booking._id.toString().substring(0, 8).toUpperCase()}`, 400, 60, { align: 'right' })
     .text(`Booking Status: ${booking.status.toUpperCase()}`, 400, 75, { align: 'right' });

  // Draw line
  doc.moveTo(50, 95).lineTo(550, 95).strokeColor('#e5e7eb').lineWidth(1).stroke();

  // 2. Billing Info
  doc.fillColor(blueColor).fontSize(12).text('RESTAURANT DETAILS', 50, 110, { bold: true });
  doc.fillColor('#000000').fontSize(10)
     .text(restaurant.name, 50, 125, { bold: true })
     .text(restaurant.address, 50, 140)
     .text(`Phone: ${restaurant.phone || 'N/A'}`, 50, 155);

  doc.fillColor(blueColor).fontSize(12).text('CUSTOMER DETAILS', 300, 110, { bold: true });
  doc.fillColor('#000000').fontSize(10)
     .text(user.name, 300, 125, { bold: true })
     .text(`Email: ${user.email}`, 300, 140)
     .text(`Phone: ${user.phone || 'N/A'}`, 300, 155);

  // Draw line
  doc.moveTo(50, 180).lineTo(550, 180).strokeColor('#e5e7eb').stroke();

  // 3. Reservation Details
  doc.fillColor(blueColor).fontSize(12).text('RESERVATION INFORMATION', 50, 195, { bold: true });
  doc.fillColor('#000000').fontSize(10)
     .text(`Date: ${new Date(booking.bookingDate).toLocaleDateString()}`, 50, 210)
     .text(`Time Slot: ${booking.timeSlot}`, 50, 225)
     .text(`Guest Count: ${booking.guestCount} Persons`, 300, 210)
     .text(`Table Number: ${booking.tableId?.tableNumber || 'Assigned on arrival'}`, 300, 225);

  // Draw line
  doc.moveTo(50, 250).lineTo(550, 250).strokeColor('#e5e7eb').stroke();

  // 4. Pre-Ordered Items Table
  let currentY = 265;
  doc.fillColor(blueColor).fontSize(12).text('PRE-ORDERED DISHES', 50, currentY, { bold: true });
  currentY += 20;

  if (booking.preOrderItems && booking.preOrderItems.length > 0) {
    // Table Headers
    doc.fillColor('#000000').fontSize(10);
    doc.rect(50, currentY, 500, 20).fill(lightGrayColor);
    doc.fillColor('#000000').text('Dish Name', 60, currentY + 5, { bold: true });
    doc.text('Qty', 300, currentY + 5, { bold: true });
    doc.text('Price (INR)', 380, currentY + 5, { bold: true });
    doc.text('Amount (INR)', 470, currentY + 5, { bold: true });

    currentY += 20;

    // Table rows
    booking.preOrderItems.forEach(item => {
      // menuItemId might be populated, or fallback
      const itemName = item.menuItemId?.name || 'Dish Item';
      doc.text(itemName, 60, currentY + 5);
      doc.text(item.quantity.toString(), 300, currentY + 5);
      doc.text(item.price.toFixed(2), 380, currentY + 5);
      doc.text((item.quantity * item.price).toFixed(2), 470, currentY + 5);

      doc.moveTo(50, currentY + 20).lineTo(550, currentY + 20).strokeColor('#f3f4f6').stroke();
      currentY += 20;
    });
  } else {
    doc.fillColor(grayColor).fontSize(10).text('No pre-ordered food items for this booking.', 50, currentY + 5);
    currentY += 20;
  }

  currentY += 15;

  // 5. Total and Payment status
  doc.moveTo(50, currentY).lineTo(550, currentY).strokeColor('#9ca3af').stroke();
  currentY += 10;

  doc.fillColor('#000000').fontSize(10)
     .text('Subtotal:', 350, currentY)
     .text(`INR ${booking.totalAmount.toFixed(2)}`, 470, currentY, { align: 'left' });

  currentY += 15;
  doc.fontSize(12).fillColor(blueColor)
     .text('Total Paid:', 350, currentY, { bold: true })
     .text(`INR ${booking.totalAmount.toFixed(2)}`, 470, currentY, { bold: true, align: 'left' });

  currentY += 25;
  doc.fontSize(10).fillColor('#10b981')
     .text(`Payment Status: ${booking.paymentStatus.toUpperCase()}`, 350, currentY, { bold: true });
  
  if (booking.paymentId) {
    currentY += 15;
    doc.fontSize(8).fillColor(grayColor)
       .text(`Transaction Ref: ${booking.paymentId}`, 350, currentY);
  }

  // Footer note
  doc.fontSize(9).fillColor(grayColor)
     .text('Thank you for choosing SmartDine! Enjoy your meal.', 50, 700, { align: 'center' });

  doc.end();
};

module.exports = {
  generateInvoicePDF
};

import PDFDocument from 'pdfkit';
import { IOrder } from '../models/Order';
import { env } from '../config/env';

export function generateInvoicePdf(order: IOrder): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ margin: 50, size: 'A4' });
    const chunks: Buffer[] = [];
    doc.on('data', (c: Buffer) => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    doc.fontSize(22).text('VEX Marketplace', { continued: false });
    doc.fontSize(10).fillColor('#555').text('Tax Invoice');
    doc.moveDown();
    doc.fillColor('#000').fontSize(11);
    doc.text(`Invoice #: ${order.orderNumber}`);
    doc.text(`Date: ${new Date(order.createdAt).toDateString()}`);
    doc.text(`Payment: ${order.paymentMethod.toUpperCase()} (${order.paymentStatus})`);
    doc.moveDown();
    const addr = order.shippingAddress || {};
    doc.text(`Bill to: ${addr.fullName ?? ''}`);
    doc.text(`${addr.line1 ?? ''} ${addr.line2 ?? ''}`);
    doc.text(`${addr.city ?? ''}, ${addr.state ?? ''} ${addr.pincode ?? ''}`);
    doc.moveDown();

    doc.font('Helvetica-Bold').text('Items');
    doc.font('Helvetica');
    order.items.forEach((item) => {
      const label = item.variantLabel ? ` (${item.variantLabel})` : '';
      doc.text(`${item.name}${label}  x${item.quantity}  —  ${env.currency} ${(item.price * item.quantity).toFixed(2)}`);
    });
    doc.moveDown();
    doc.text(`Subtotal: ${env.currency} ${order.subtotal.toFixed(2)}`);
    if (order.discount > 0) doc.text(`Discount${order.couponCode ? ` (${order.couponCode})` : ''}: -${env.currency} ${order.discount.toFixed(2)}`);
    doc.text(`Tax (GST 18%): ${env.currency} ${order.tax.toFixed(2)}`);
    doc.text(`Shipping: ${env.currency} ${order.shippingFee.toFixed(2)}`);
    doc.font('Helvetica-Bold').text(`Total: ${env.currency} ${order.total.toFixed(2)}`);
    doc.moveDown(2);
    doc.font('Helvetica').fontSize(9).fillColor('#777').text('Thank you for shopping with VEX. This is a system generated invoice.');
    doc.end();
  });
}

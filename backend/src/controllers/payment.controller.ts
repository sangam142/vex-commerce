import { asyncHandler } from '../utils/asyncHandler';
import * as paymentService from '../services/payment.service';
import { audit } from '../services/audit.service';

export const createIntent = asyncHandler(async (req, res) => {
  const result = await paymentService.createPaymentIntent(req.body.orderId, String(req.user!._id));
  res.status(201).json({ success: true, data: result });
});

export const confirmMock = asyncHandler(async (req, res) => {
  const payment = await paymentService.confirmMockPayment(
    req.body.paymentId, String(req.user!._id), req.body.outcome === 'failure' ? 'failure' : 'success'
  );
  audit({ actor: String(req.user!._id), action: 'payment.confirm', entity: 'Payment', entityId: String(payment._id) });
  res.json({ success: true, data: { payment } });
});

export const stripeWebhook = asyncHandler(async (req, res) => {
  const signature = req.headers['stripe-signature'] as string;
  await paymentService.handleStripeWebhook(req.body as Buffer, signature);
  res.json({ received: true });
});

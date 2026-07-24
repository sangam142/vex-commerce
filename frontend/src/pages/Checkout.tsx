import { useEffect, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Ticket, CreditCard, Banknote, CheckCircle2, XCircle } from 'lucide-react';
import { api, apiError } from '../lib/api';
import type { Address, CartItem, Order } from '../types';
import { inr } from '../lib/format';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India' };

export default function Checkout() {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const queryClient = useQueryClient();
  const [addressId, setAddressId] = useState<string | 'new'>('new');
  const [form, setForm] = useState(EMPTY);
  const [paymentMethod, setPaymentMethod] = useState<'cod' | 'mock'>('cod');
  const [couponCode, setCouponCode] = useState((location.state as { coupon?: string })?.coupon || '');
  const [discount, setDiscount] = useState<number | null>(null);
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null);
  const [paymentId, setPaymentId] = useState<string | null>(null);

  const { data: cart, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => (await api.get('/cart')).data.data as { items: CartItem[]; subtotal: number },
  });
  const { data: addresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => (await api.get('/addresses')).data.data.items as Address[],
  });

  const subtotal = cart?.subtotal ?? 0;
  const effectiveDiscount = discount ?? 0;
  const taxable = Math.max(0, subtotal - effectiveDiscount);
  const tax = Math.round(taxable * 0.18 * 100) / 100;
  const shipping = taxable >= 999 ? 0 : 49;
  const total = Math.round((taxable + tax + shipping) * 100) / 100;

  const applyCoupon = useMutation({
    mutationFn: () => api.post('/coupons/validate', { code: couponCode, subtotal }),
    onSuccess: (res) => { setDiscount(res.data.data.discount); toast(`Coupon applied: −${inr(res.data.data.discount)}`); },
    onError: (e) => { setDiscount(null); toast(apiError(e), 'err'); },
  });

  // Auto-apply a coupon carried over from the cart page, once the subtotal is known.
  const autoApplied = useRef(false);
  useEffect(() => {
    if (!autoApplied.current && couponCode && subtotal > 0 && discount === null) {
      autoApplied.current = true;
      applyCoupon.mutate();
    }
  }, [couponCode, subtotal, discount, applyCoupon]);

  const placeOrder = useMutation({
    mutationFn: async () => {
      const chosen = addressId !== 'new' ? addresses?.find((a) => a._id === addressId) : null;
      const shippingAddress = chosen
        ? { fullName: chosen.fullName, phone: chosen.phone, line1: chosen.line1, line2: chosen.line2 || '', city: chosen.city, state: chosen.state, pincode: chosen.pincode, country: chosen.country }
        : form;
      const { data } = await api.post('/orders/checkout', {
        shippingAddress, paymentMethod, couponCode: discount !== null ? couponCode : undefined,
      });
      return data.data.order as Order;
    },
    onSuccess: async (order) => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      if (paymentMethod === 'cod') {
        toast('Order placed — pay on delivery');
        navigate(`/orders/${order._id}`);
        return;
      }
      setPlacedOrder(order);
      const { data } = await api.post('/payments/intent', { orderId: order._id });
      setPaymentId(data.data.payment._id);
    },
    onError: (e) => toast(apiError(e), 'err'),
  });

  const confirmPayment = useMutation({
    mutationFn: (outcome: 'success' | 'failure') => api.post('/payments/mock/confirm', { paymentId, outcome }),
    onSuccess: () => { toast('Payment successful'); navigate(`/orders/${placedOrder!._id}`); },
    onError: (e) => toast(apiError(e), 'err'),
  });

  if (isLoading) return <Spinner />;
  if (!cart || cart.items.length === 0) {
    if (!placedOrder) return <p className="py-20 text-center text-gray-500">Your cart is empty.</p>;
  }

  if (placedOrder && paymentMethod === 'mock') {
    return (
      <div className="mx-auto max-w-md px-6 pt-16">
        <div className="card p-8 text-center">
          <CreditCard size={32} className="mx-auto text-gray-300" />
          <h1 className="mt-4 text-lg font-medium">Mock payment gateway</h1>
          <p className="mt-1 text-sm text-gray-400">Order {placedOrder.orderNumber} · {inr(placedOrder.total)}</p>
          <p className="mt-4 text-xs text-gray-500">This simulates a real gateway (with webhooks and retry handling). Choose an outcome:</p>
          <div className="mt-6 flex gap-3">
            <button className="btn-primary flex-1" disabled={!paymentId || confirmPayment.isPending} onClick={() => confirmPayment.mutate('success')}>
              <CheckCircle2 size={15} /> Pay {inr(placedOrder.total)}
            </button>
            <button className="btn-ghost flex-1" disabled={!paymentId || confirmPayment.isPending} onClick={() => confirmPayment.mutate('failure')}>
              <XCircle size={15} /> Fail payment
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-6 pt-8">
      <h1 className="text-xl font-medium">Checkout</h1>
      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr,320px]">
        <div className="space-y-6">
          <div className="card p-5">
            <p className="label">Shipping address</p>
            {(addresses ?? []).length > 0 && (
              <div className="mb-4 space-y-2">
                {(addresses ?? []).map((a) => (
                  <label key={a._id} className="flex cursor-pointer items-start gap-3 rounded-lg border border-white/10 p-3 text-sm hover:bg-white/5">
                    <input type="radio" checked={addressId === a._id} onChange={() => setAddressId(a._id)} className="mt-1" />
                    <span><span className="font-medium">{a.fullName}</span> · {a.phone}<br />
                      <span className="text-gray-400">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode}</span></span>
                  </label>
                ))}
                <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 p-3 text-sm hover:bg-white/5">
                  <input type="radio" checked={addressId === 'new'} onChange={() => setAddressId('new')} /> Use a new address
                </label>
              </div>
            )}
            {addressId === 'new' && (
              <div className="grid gap-3 sm:grid-cols-2">
                {([['fullName', 'Full name'], ['phone', 'Phone'], ['line1', 'Address line 1'], ['line2', 'Address line 2 (optional)'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'], ['country', 'Country']] as const).map(([key, label]) => (
                  <input key={key} placeholder={label} value={form[key]} onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))} className="input" />
                ))}
              </div>
            )}
          </div>

          <div className="card p-5">
            <p className="label">Payment method</p>
            <div className="space-y-2">
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 p-3 text-sm hover:bg-white/5">
                <input type="radio" checked={paymentMethod === 'cod'} onChange={() => setPaymentMethod('cod')} />
                <Banknote size={16} className="text-gray-300" /> Cash on delivery
              </label>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 p-3 text-sm hover:bg-white/5">
                <input type="radio" checked={paymentMethod === 'mock'} onChange={() => setPaymentMethod('mock')} />
                <CreditCard size={16} className="text-gray-300" /> Card / UPI <span className="text-xs text-gray-500">(mock gateway — simulates webhooks & retries)</span>
              </label>
            </div>
          </div>
        </div>

        <div className="card h-fit p-5">
          <p className="label">Order summary</p>
          <div className="space-y-1.5 text-sm text-gray-300">
            <div className="flex justify-between"><span>Subtotal ({cart!.items.length} items)</span><span>{inr(subtotal)}</span></div>
            {effectiveDiscount > 0 && <div className="flex justify-between text-green-400"><span>Coupon</span><span>−{inr(effectiveDiscount)}</span></div>}
            <div className="flex justify-between"><span>GST (18%)</span><span>{inr(tax)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>{shipping === 0 ? 'Free' : inr(shipping)}</span></div>
            <div className="mt-2 flex justify-between border-t border-white/10 pt-2 text-base font-semibold text-white"><span>Total</span><span>{inr(total)}</span></div>
          </div>
          <div className="mt-4 border-t border-white/10 pt-4">
            <p className="label flex items-center gap-1.5"><Ticket size={13} /> Have a coupon?</p>
            {effectiveDiscount > 0 ? (
              <div className="flex items-center justify-between rounded-lg border border-green-500/30 bg-green-500/10 px-3 py-2.5">
                <span className="flex items-center gap-2 text-sm">
                  <CheckCircle2 size={15} className="text-green-400" />
                  <span className="font-medium uppercase">{couponCode}</span>
                  <span className="text-green-400">applied</span>
                </span>
                <button className="text-xs text-gray-400 hover:text-white" onClick={() => { setDiscount(null); setCouponCode(''); }}>Remove</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Ticket size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                  <input value={couponCode}
                    onChange={(e) => { setCouponCode(e.target.value.toUpperCase()); setDiscount(null); }}
                    onKeyDown={(e) => { if (e.key === 'Enter' && couponCode) applyCoupon.mutate(); }}
                    placeholder="e.g. WELCOME10" className="input pl-8 uppercase tracking-wider" />
                </div>
                <button className="btn-ghost !px-5" disabled={!couponCode || applyCoupon.isPending} onClick={() => applyCoupon.mutate()}>
                  {applyCoupon.isPending ? 'Applying…' : 'Apply'}
                </button>
              </div>
            )}
            <p className="mt-2 text-xs text-gray-500">Try <b className="text-gray-400">WELCOME10</b>, <b className="text-gray-400">FLAT200</b> or <b className="text-gray-400">MEGA25</b> — seeded demo codes.</p>
          </div>
          <button className="btn-primary mt-4 w-full" disabled={placeOrder.isPending} onClick={() => placeOrder.mutate()}>
            {paymentMethod === 'cod' ? 'Place order' : 'Place order & pay'}
          </button>
        </div>
      </div>
    </div>
  );
}

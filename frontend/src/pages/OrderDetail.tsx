import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { FileDown, XCircle, RotateCcw, Radio } from 'lucide-react';
import { api, apiError } from '../lib/api';
import type { Order } from '../types';
import { inr, dateTime, statusLabel } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';
import { getSocket } from '../lib/socket';

const FLOW = ['pending', 'confirmed', 'packed', 'shipped', 'out_for_delivery', 'delivered'];

export default function OrderDetail() {
  const { id } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [live, setLive] = useState(false);

  const { data: order, isLoading } = useQuery({
    queryKey: ['order', id],
    queryFn: async () => (await api.get(`/orders/${id}`)).data.data.order as Order,
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket || !id) return;
    socket.emit('order:watch', id);
    setLive(true);
    const onStatus = () => {
      queryClient.invalidateQueries({ queryKey: ['order', id] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    };
    socket.on('order:status', onStatus);
    return () => { socket.off('order:status', onStatus); };
  }, [id, queryClient]);

  const cancel = useMutation({
    mutationFn: () => api.post(`/orders/${id}/cancel`, { reason: 'Changed my mind' }),
    onSuccess: () => { toast('Order cancelled'); queryClient.invalidateQueries({ queryKey: ['order', id] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });
  const requestReturn = useMutation({
    mutationFn: () => api.post(`/orders/${id}/return`, { reason: 'Item not as expected' }),
    onSuccess: () => { toast('Return requested'); queryClient.invalidateQueries({ queryKey: ['order', id] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });

  const downloadInvoice = async () => {
    try {
      const res = await api.get(`/orders/${id}/invoice`, { responseType: 'blob' });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement('a');
      a.href = url; a.download = `${order?.orderNumber}.pdf`; a.click();
      URL.revokeObjectURL(url);
    } catch (e) { toast(apiError(e), 'err'); }
  };

  if (isLoading || !order) return <Spinner label="Loading order" />;
  const cancellable = ['pending', 'confirmed', 'packed'].includes(order.status);
  const currentIdx = FLOW.indexOf(order.status);

  return (
    <div className="mx-auto max-w-4xl px-6 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-medium">{order.orderNumber}</h1>
          <p className="text-xs text-gray-500">Placed {dateTime(order.createdAt)} · {order.paymentMethod.toUpperCase()} · payment {order.paymentStatus}</p>
        </div>
        <div className="flex items-center gap-2">
          {live && <span className="flex items-center gap-1 text-xs text-green-400"><Radio size={12} className="animate-pulse" /> Live updates</span>}
          <StatusBadge status={order.status} />
        </div>
      </div>

      {currentIdx >= 0 && (
        <div className="card mt-6 p-5">
          <div className="flex items-center">
            {FLOW.map((s, i) => (
              <div key={s} className="flex flex-1 items-center last:flex-none">
                <div className="flex flex-col items-center">
                  <div className={`h-3 w-3 rounded-full ${i <= currentIdx ? 'bg-white' : 'bg-white/20'}`} />
                  <span className={`mt-1.5 hidden text-[10px] sm:block ${i <= currentIdx ? 'text-white' : 'text-gray-500'}`}>{statusLabel(s)}</span>
                </div>
                {i < FLOW.length - 1 && <div className={`mx-1 h-px flex-1 ${i < currentIdx ? 'bg-white' : 'bg-white/15'}`} />}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-6 md:grid-cols-[1fr,280px]">
        <div className="space-y-3">
          {order.items.map((i, idx) => (
            <div key={idx} className="card flex items-center gap-4 p-4">
              <div className="h-16 w-16 overflow-hidden rounded-lg bg-white/5">
                {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="line-clamp-1 text-sm font-medium">{i.name}</p>
                {i.variantLabel && <p className="text-xs text-gray-500">{i.variantLabel}</p>}
                <p className="text-xs text-gray-500">Qty {i.quantity}</p>
              </div>
              <p className="text-sm font-semibold">{inr(i.price * i.quantity)}</p>
            </div>
          ))}

          <div className="card p-5">
            <p className="label">Timeline</p>
            <div className="space-y-3">
              {[...order.statusHistory].reverse().map((h, i) => (
                <div key={i} className="flex gap-3 text-sm">
                  <div className="mt-1 h-2 w-2 shrink-0 rounded-full bg-white/60" />
                  <div>
                    <p>{statusLabel(h.status)} {h.note && <span className="text-gray-500">— {h.note}</span>}</p>
                    <p className="text-xs text-gray-500">{dateTime(h.at)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <div className="card p-5 text-sm">
            <p className="label">Summary</p>
            <div className="space-y-1 text-gray-300">
              <div className="flex justify-between"><span>Subtotal</span><span>{inr(order.subtotal)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-green-400"><span>Coupon {order.couponCode}</span><span>−{inr(order.discount)}</span></div>}
              <div className="flex justify-between"><span>GST</span><span>{inr(order.tax)}</span></div>
              <div className="flex justify-between"><span>Shipping</span><span>{order.shippingFee === 0 ? 'Free' : inr(order.shippingFee)}</span></div>
              {order.refundedAmount > 0 && <div className="flex justify-between text-teal-300"><span>Refunded</span><span>{inr(order.refundedAmount)}</span></div>}
              <div className="flex justify-between border-t border-white/10 pt-2 font-semibold text-white"><span>Total</span><span>{inr(order.total)}</span></div>
            </div>
          </div>
          <div className="card p-5 text-sm">
            <p className="label">Deliver to</p>
            <p className="font-medium">{order.shippingAddress.fullName}</p>
            <p className="text-gray-400">{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}</p>
            <p className="text-gray-400">{order.shippingAddress.city}, {order.shippingAddress.state} {order.shippingAddress.pincode}</p>
            <p className="text-gray-400">{order.shippingAddress.phone}</p>
          </div>
          <button className="btn-ghost w-full" onClick={downloadInvoice}><FileDown size={15} /> Download invoice</button>
          {cancellable && (
            <button className="btn-ghost w-full !border-red-500/30 !text-red-300 hover:!bg-red-500/10" disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              <XCircle size={15} /> Cancel order
            </button>
          )}
          {order.status === 'delivered' && !order.returnRequest && (
            <button className="btn-ghost w-full" disabled={requestReturn.isPending} onClick={() => requestReturn.mutate()}>
              <RotateCcw size={15} /> Request return
            </button>
          )}
          {order.returnRequest && <p className="text-center text-xs text-gray-500">Return {order.returnRequest.status}</p>}
        </div>
      </div>
    </div>
  );
}

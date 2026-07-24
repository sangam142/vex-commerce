import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, apiError } from '../../lib/api';
import type { Order, Meta, OrderStatus } from '../../types';
import { inr, dateShort, statusLabel } from '../../lib/format';
import StatusBadge from '../../components/StatusBadge';
import Spinner from '../../components/Spinner';
import { useToast } from '../../components/Toast';

const NEXT: Record<string, OrderStatus | null> = {
  pending: 'confirmed', confirmed: 'packed', packed: 'shipped',
  shipped: 'out_for_delivery', out_for_delivery: 'delivered',
  delivered: null, cancelled: null, returned: null, refunded: null,
};

export default function SellerOrders({ admin = false }: { admin?: boolean }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const key = admin ? 'admin-orders' : 'seller-orders';

  const { data, isLoading } = useQuery({
    queryKey: [key],
    queryFn: async () => (await api.get(admin ? '/orders/all' : '/orders/store', { params: { limit: 30 } })).data.data as { items: Order[]; meta: Meta },
  });

  const advance = useMutation({
    mutationFn: ({ id, status }: { id: string; status: OrderStatus }) => api.patch(`/orders/${id}/status`, { status }),
    onSuccess: () => { toast('Order updated'); queryClient.invalidateQueries({ queryKey: [key] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });
  const refund = useMutation({
    mutationFn: (id: string) => api.post(`/orders/${id}/refund`, {}),
    onSuccess: () => { toast('Refund issued'); queryClient.invalidateQueries({ queryKey: [key] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });
  const resolveReturn = useMutation({
    mutationFn: ({ id, decision }: { id: string; decision: 'approved' | 'rejected' }) => api.post(`/orders/${id}/return/resolve`, { decision }),
    onSuccess: () => { toast('Return resolved'); queryClient.invalidateQueries({ queryKey: [key] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });

  if (isLoading) return <Spinner />;

  return (
    <div>
      <h2 className="text-lg font-medium">{admin ? 'All orders' : 'Store orders'} ({data?.meta.total ?? 0})</h2>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-gray-500">
              <th className="p-4">Order</th><th className="p-4">Customer</th><th className="p-4">Total</th><th className="p-4">Payment</th><th className="p-4">Status</th><th className="p-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((o) => {
              const next = NEXT[o.status];
              return (
                <tr key={o._id} className="border-b border-white/5 align-top">
                  <td className="p-4">
                    <p className="font-medium">{o.orderNumber}</p>
                    <p className="text-xs text-gray-500">{o.items.length} items · {dateShort(o.createdAt)}</p>
                    {o.returnRequest?.status === 'requested' && <p className="mt-1 text-xs text-pink-300">Return requested: {o.returnRequest.reason}</p>}
                  </td>
                  <td className="p-4 text-gray-300">{o.user?.name}<br /><span className="text-xs text-gray-500">{o.user?.email}</span></td>
                  <td className="p-4 font-medium">{inr(o.total)}</td>
                  <td className="p-4"><StatusBadge status={o.paymentStatus} /></td>
                  <td className="p-4"><StatusBadge status={o.status} /></td>
                  <td className="p-4">
                    <div className="flex flex-wrap justify-end gap-2">
                      {next && (
                        <button className="btn-ghost !px-3 !py-1.5 text-xs" disabled={advance.isPending} onClick={() => advance.mutate({ id: o._id, status: next })}>
                          Mark {statusLabel(next)}
                        </button>
                      )}
                      {admin && o.returnRequest?.status === 'requested' && (
                        <>
                          <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => resolveReturn.mutate({ id: o._id, decision: 'approved' })}>Approve return</button>
                          <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => resolveReturn.mutate({ id: o._id, decision: 'rejected' })}>Reject</button>
                        </>
                      )}
                      {admin && (o.paymentStatus === 'paid' || o.paymentStatus === 'partially_refunded') && (
                        <button className="btn-ghost !px-3 !py-1.5 text-xs !border-teal-500/30 !text-teal-300" disabled={refund.isPending} onClick={() => refund.mutate(o._id)}>Refund</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {(data?.items ?? []).length === 0 && <p className="p-8 text-center text-sm text-gray-500">No orders yet.</p>}
      </div>
    </div>
  );
}

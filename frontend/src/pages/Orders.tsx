import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Order, Meta } from '../types';
import { inr, dateShort } from '../lib/format';
import StatusBadge from '../components/StatusBadge';
import Spinner from '../components/Spinner';

export default function Orders() {
  const { data, isLoading } = useQuery({
    queryKey: ['orders'],
    queryFn: async () => (await api.get('/orders/mine')).data.data as { items: Order[]; meta: Meta },
  });

  if (isLoading) return <Spinner label="Loading orders" />;
  const items = data?.items ?? [];

  return (
    <div className="mx-auto max-w-4xl px-6 pt-8">
      <h1 className="text-xl font-medium">My orders</h1>
      {items.length === 0 && (
        <div className="card mt-6 p-10 text-center text-gray-400">
          No orders yet. <Link to="/shop" className="underline">Start shopping</Link>
        </div>
      )}
      <div className="mt-6 space-y-3">
        {items.map((o) => (
          <Link key={o._id} to={`/orders/${o._id}`} className="card flex items-center gap-4 p-4 hover:bg-white/5">
            <div className="flex -space-x-3">
              {o.items.slice(0, 3).map((i, idx) => (
                <div key={idx} className="h-12 w-12 overflow-hidden rounded-lg border border-black bg-white/5">
                  {i.image && <img src={i.image} alt="" className="h-full w-full object-cover" />}
                </div>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium">{o.orderNumber}</p>
              <p className="text-xs text-gray-500">{o.items.length} item{o.items.length > 1 ? 's' : ''} · {dateShort(o.createdAt)}</p>
            </div>
            <div className="text-right">
              <p className="text-sm font-semibold">{inr(o.total)}</p>
              <div className="mt-1"><StatusBadge status={o.status} /></div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

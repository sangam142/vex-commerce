import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, PackagePlus } from 'lucide-react';
import { api, apiError } from '../../lib/api';
import type { Product, Meta } from '../../types';
import { inr } from '../../lib/format';
import Spinner from '../../components/Spinner';
import { useToast } from '../../components/Toast';

export default function SellerProducts() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [restockId, setRestockId] = useState<string | null>(null);
  const [qty, setQty] = useState('10');

  const { data, isLoading } = useQuery({
    queryKey: ['seller-products'],
    queryFn: async () => (await api.get('/seller/products', { params: { limit: 50 } })).data.data as { items: Product[]; meta: Meta },
  });

  const del = useMutation({
    mutationFn: (id: string) => api.delete(`/products/${id}`),
    onSuccess: () => { toast('Product removed'); queryClient.invalidateQueries({ queryKey: ['seller-products'] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });
  const restock = useMutation({
    mutationFn: (productId: string) => api.post('/seller/restock', { productId, quantity: Number(qty) }),
    onSuccess: () => { toast('Stock added'); setRestockId(null); queryClient.invalidateQueries({ queryKey: ['seller-products'] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });

  if (isLoading) return <Spinner />;

  return (
    <div>
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-medium">Your products ({data?.meta.total ?? 0})</h2>
        <Link to="/seller/products/new" className="btn-primary !py-2 text-sm"><PackagePlus size={15} /> Add product</Link>
      </div>
      <div className="card mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-gray-500">
              <th className="p-4">Product</th><th className="p-4">Price</th><th className="p-4">Stock</th><th className="p-4">Sold</th><th className="p-4">Rating</th><th className="p-4"></th>
            </tr>
          </thead>
          <tbody>
            {(data?.items ?? []).map((p) => (
              <tr key={p._id} className="border-b border-white/5">
                <td className="p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 overflow-hidden rounded-lg bg-white/5"><img src={p.images[0]} className="h-full w-full object-cover" alt="" /></div>
                    <Link to={`/product/${p.slug}`} className="line-clamp-1 max-w-56 hover:underline">{p.name}</Link>
                  </div>
                </td>
                <td className="p-4">{inr(p.basePrice)}</td>
                <td className={`p-4 ${p.stock <= 5 ? 'text-orange-400' : ''}`}>{p.stock}</td>
                <td className="p-4">{p.soldCount}</td>
                <td className="p-4">{p.ratingAvg || '—'}</td>
                <td className="p-4">
                  <div className="flex items-center justify-end gap-2">
                    {restockId === p._id ? (
                      <>
                        <input className="input !w-20" value={qty} onChange={(e) => setQty(e.target.value)} />
                        <button className="btn-primary !px-3 !py-1.5 text-xs" onClick={() => restock.mutate(p._id)}>Add</button>
                        <button className="text-xs text-gray-500" onClick={() => setRestockId(null)}>Cancel</button>
                      </>
                    ) : (
                      <>
                        <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => setRestockId(p._id)}>Restock</button>
                        <button className="text-gray-500 hover:text-red-300" onClick={() => del.mutate(p._id)}><Trash2 size={15} /></button>
                      </>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(data?.items ?? []).length === 0 && <p className="p-8 text-center text-sm text-gray-500">No products yet — add your first one.</p>}
      </div>
    </div>
  );
}

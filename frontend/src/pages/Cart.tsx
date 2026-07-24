import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2, BookmarkPlus, ArrowRight, Undo2, Ticket } from 'lucide-react';
import { api, apiError } from '../lib/api';
import type { CartItem } from '../types';
import { inr } from '../lib/format';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';
import { useAppSelector } from '../store';

export default function Cart() {
  const queryClient = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const { user } = useAppSelector((s) => s.auth);
  const [coupon, setCoupon] = useState('');

  const goToCheckout = () => {
    const state = { from: '/checkout', coupon: coupon.trim() || undefined };
    navigate(user ? '/checkout' : '/login', { state: user ? { coupon: coupon.trim() || undefined } : state });
  };

  const { data, isLoading } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => (await api.get('/cart')).data.data as { items: CartItem[]; savedForLater: CartItem[]; subtotal: number },
  });

  const invalidate = () => queryClient.invalidateQueries({ queryKey: ['cart'] });
  const updateQty = useMutation({
    mutationFn: (p: { productId: string; variantSku?: string; quantity: number }) => api.patch('/cart/items', p),
    onSuccess: invalidate, onError: (e) => toast(apiError(e), 'err'),
  });
  const saveLater = useMutation({
    mutationFn: (p: { productId: string; variantSku?: string }) => api.post('/cart/save-for-later', p),
    onSuccess: invalidate,
  });
  const moveBack = useMutation({
    mutationFn: (p: { productId: string; variantSku?: string }) => api.post('/cart/move-to-cart', p),
    onSuccess: invalidate,
  });

  if (isLoading) return <Spinner label="Loading cart" />;
  const items = data?.items ?? [];
  const saved = data?.savedForLater ?? [];

  const Row = ({ item, savedRow }: { item: CartItem; savedRow?: boolean }) => (
    <div className="card flex gap-4 p-4">
      <Link to={`/product/${item.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-lg bg-white/5">
        {item.image && <img src={item.image} alt="" className="h-full w-full object-cover" />}
      </Link>
      <div className="min-w-0 flex-1">
        <Link to={`/product/${item.slug}`} className="line-clamp-1 text-sm font-medium hover:underline">{item.name}</Link>
        {item.variantLabel && <p className="text-xs text-gray-500">{item.variantLabel}</p>}
        <p className="text-xs text-gray-500">Sold by {item.storeName}</p>
        <div className="mt-1.5 flex items-baseline gap-2">
          <span className="font-semibold">{inr(item.price)}</span>
          {item.mrp > item.price && <span className="text-xs text-gray-500 line-through">{inr(item.mrp)}</span>}
        </div>
        {item.stock <= 0 && <p className="text-xs text-red-400">Out of stock — remove to checkout</p>}
        <div className="mt-2 flex items-center gap-3 text-sm">
          {!savedRow ? (
            <>
              <div className="flex items-center rounded-full border border-white/15">
                <button className="px-3 py-1 hover:bg-white/10 rounded-l-full" onClick={() => updateQty.mutate({ productId: item.product, variantSku: item.variantSku, quantity: item.quantity - 1 })}>−</button>
                <span className="w-8 text-center text-sm">{item.quantity}</span>
                <button className="px-3 py-1 hover:bg-white/10 rounded-r-full" onClick={() => updateQty.mutate({ productId: item.product, variantSku: item.variantSku, quantity: Math.min(item.quantity + 1, 10) })}>+</button>
              </div>
              <button className="flex items-center gap-1 text-xs text-gray-400 hover:text-white" onClick={() => saveLater.mutate({ productId: item.product, variantSku: item.variantSku })}>
                <BookmarkPlus size={13} /> Save for later
              </button>
              <button className="flex items-center gap-1 text-xs text-gray-400 hover:text-red-300" onClick={() => updateQty.mutate({ productId: item.product, variantSku: item.variantSku, quantity: 0 })}>
                <Trash2 size={13} /> Remove
              </button>
            </>
          ) : (
            <button className="flex items-center gap-1 text-xs text-gray-400 hover:text-white" onClick={() => moveBack.mutate({ productId: item.product, variantSku: item.variantSku })}>
              <Undo2 size={13} /> Move to cart
            </button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="mx-auto max-w-5xl px-6 pt-8">
      <h1 className="text-xl font-medium">Your cart {items.length > 0 && <span className="text-sm text-gray-500">({items.length} items)</span>}</h1>
      {items.length === 0 ? (
        <div className="card mt-6 p-10 text-center">
          <p className="text-gray-400">Your cart is empty.</p>
          <Link to="/shop" className="btn-primary mt-4">Browse products</Link>
        </div>
      ) : (
        <div className="mt-6 grid gap-6 lg:grid-cols-[1fr,300px]">
          <div className="space-y-3">{items.map((i) => <Row key={i.product + (i.variantSku ?? '')} item={i} />)}</div>
          <div className="card h-fit p-5">
            <p className="label">Order summary</p>
            <div className="flex justify-between text-sm text-gray-300"><span>Subtotal</span><span>{inr(data!.subtotal)}</span></div>
            <p className="mt-1 text-xs text-gray-500">Taxes and shipping are calculated at checkout.</p>

            <div className="mt-4 border-t border-white/10 pt-4">
              <p className="label flex items-center gap-1.5"><Ticket size={13} /> Coupon code</p>
              <div className="relative">
                <Ticket size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())}
                  placeholder="e.g. WELCOME10" className="input pl-8 uppercase tracking-wider" />
              </div>
              <p className="mt-1.5 text-xs text-gray-500">Applied and validated at checkout.</p>
            </div>

            <button className="btn-primary mt-4 w-full" onClick={goToCheckout}>
              Proceed to checkout <ArrowRight size={15} />
            </button>
            {!user && <p className="mt-2 text-center text-xs text-gray-500">Your guest cart merges automatically when you sign in.</p>}
          </div>
        </div>
      )}

      {saved.length > 0 && (
        <div className="mt-10">
          <h2 className="text-lg font-medium">Saved for later ({saved.length})</h2>
          <div className="mt-4 space-y-3">{saved.map((i) => <Row key={'s' + i.product + (i.variantSku ?? '')} item={i} savedRow />)}</div>
        </div>
      )}
    </div>
  );
}

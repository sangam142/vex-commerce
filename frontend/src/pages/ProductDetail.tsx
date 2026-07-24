import { useMemo, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Heart, ShoppingCart, ThumbsUp, BadgeCheck, Store, Truck, RotateCcw, ShieldCheck, Minus, Plus, ChevronRight } from 'lucide-react';
import { api, apiError } from '../lib/api';
import type { Product, Review, Meta } from '../types';
import { inr, dateShort, fallbackImage } from '../lib/format';
import RatingStars from '../components/RatingStars';
import Spinner from '../components/Spinner';
import { useToast } from '../components/Toast';
import { useAppSelector } from '../store';

export default function ProductDetail() {
  const { slug } = useParams();
  const toast = useToast();
  const queryClient = useQueryClient();
  const { user } = useAppSelector((s) => s.auth);
  const [imageIdx, setImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [selection, setSelection] = useState<Record<string, string>>({});
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });

  const { data: product, isLoading } = useQuery({
    queryKey: ['product', slug],
    queryFn: async () => (await api.get(`/products/slug/${slug}`)).data.data.product as Product,
  });

  const { data: reviews } = useQuery({
    queryKey: ['reviews', product?._id],
    enabled: Boolean(product),
    queryFn: async () => (await api.get(`/products/${product!._id}/reviews`)).data.data as { items: Review[]; meta: Meta },
  });

  const selectedVariant = useMemo(() => {
    if (!product || product.variants.length === 0) return null;
    const names = product.attributeOptions.map((o) => o.name);
    if (!names.every((n) => selection[n])) return null;
    return product.variants.find((v) => v.attributes.every((a) => selection[a.name] === a.value)) ?? null;
  }, [product, selection]);

  const price = selectedVariant?.price ?? product?.basePrice ?? 0;
  const mrp = selectedVariant?.mrp ?? product?.mrp ?? 0;
  const stock = selectedVariant?.stock ?? product?.stock ?? 0;
  const needsVariant = (product?.variants.length ?? 0) > 0 && !selectedVariant;

  const addToCart = useMutation({
    mutationFn: () => api.post('/cart/items', { productId: product!._id, variantSku: selectedVariant?.sku, quantity: qty }),
    onSuccess: () => { toast(`Added ${qty} to cart`); queryClient.invalidateQueries({ queryKey: ['cart'] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });

  const toggleWish = useMutation({
    mutationFn: () => api.post('/cart/wishlist/toggle', { productId: product!._id }),
    onSuccess: (res) => toast(res.data.data.inWishlist ? 'Added to wishlist' : 'Removed from wishlist'),
    onError: (e) => toast(apiError(e), 'err'),
  });

  const submitReview = useMutation({
    mutationFn: () => api.post(`/products/${product!._id}/reviews`, reviewForm),
    onSuccess: () => {
      toast('Review posted');
      setReviewForm({ rating: 5, comment: '' });
      queryClient.invalidateQueries({ queryKey: ['reviews', product?._id] });
    },
    onError: (e) => toast(apiError(e), 'err'),
  });

  const voteHelpful = useMutation({
    mutationFn: (reviewId: string) => api.post(`/reviews/${reviewId}/helpful`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['reviews', product?._id] }),
  });

  if (isLoading || !product) return <Spinner label="Loading product" />;
  const off = mrp > price ? Math.round(((mrp - price) / mrp) * 100) : 0;

  const maxQty = Math.min(stock || 1, 10);

  return (
    <div className="mx-auto max-w-7xl px-6 pt-8">
      <nav className="mb-5 flex items-center gap-1 text-xs text-gray-500">
        <Link to="/" className="hover:text-white">Home</Link>
        <ChevronRight size={12} />
        <Link to="/shop" className="hover:text-white">Shop</Link>
        <ChevronRight size={12} />
        <span className="truncate text-gray-400">{product.name}</span>
      </nav>

      <div className="grid gap-10 lg:grid-cols-2">
        <div className="fade-up lg:sticky lg:top-24 lg:self-start">
          <div className="card group overflow-hidden">
            <img
              src={product.images[imageIdx]}
              alt={product.name}
              onError={(e) => { e.currentTarget.src = fallbackImage(product.slug + imageIdx); }}
              className="aspect-square w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          </div>
          {product.images.length > 1 && (
            <div className="mt-3 flex gap-2">
              {product.images.map((img, i) => (
                <button key={i} onClick={() => setImageIdx(i)}
                  className={`h-16 w-16 overflow-hidden rounded-lg border transition-all ${i === imageIdx ? 'border-white ring-2 ring-white/30' : 'border-white/15 opacity-70 hover:opacity-100'}`}>
                  <img src={img} alt="" onError={(e) => { e.currentTarget.src = fallbackImage(product.slug + i); }} className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="fade-up" style={{ animationDelay: '120ms' }}>
          <p className="flex items-center gap-1.5 text-sm text-gray-400">
            <Store size={14} /> {product.store?.name} {product.brand && <>· {product.brand.name}</>}
          </p>
          <h1 className="mt-1 text-2xl font-medium leading-snug md:text-3xl">{product.name}</h1>
          <div className="mt-2"><RatingStars value={product.ratingAvg} count={product.ratingCount} size={16} /></div>

          <div className="mt-4 flex items-baseline gap-3">
            <span className="text-3xl font-semibold">{inr(price)}</span>
            {off > 0 && <><span className="text-gray-500 line-through">{inr(mrp)}</span><span className="rounded-full bg-green-500/15 px-2 py-0.5 text-sm font-medium text-green-400">{off}% off</span></>}
          </div>
          <p className="mt-1 text-xs text-gray-500">Inclusive of all taxes · Free delivery over ₹999</p>

          {product.attributeOptions.map((option) => (
            <div key={option.name} className="mt-5">
              <p className="label">{option.name}</p>
              <div className="flex flex-wrap gap-2">
                {option.values.map((value) => (
                  <button key={value}
                    onClick={() => setSelection((s) => ({ ...s, [option.name]: value }))}
                    className={`rounded-full border px-4 py-1.5 text-sm transition-all ${selection[option.name] === value ? 'border-white bg-white text-black' : 'border-white/20 text-gray-300 hover:border-white/40 hover:bg-white/10'}`}>
                    {value}
                  </button>
                ))}
              </div>
            </div>
          ))}

          <p className={`mt-5 text-sm ${stock > 0 ? (stock <= 5 ? 'text-orange-400' : 'text-green-400') : 'text-red-400'}`}>
            {needsVariant ? 'Select options to see availability' : stock > 0 ? (stock <= 5 ? `Only ${stock} left in stock` : 'In stock') : 'Out of stock'}
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-full border border-white/15">
              <button className="rounded-l-full px-3 py-2.5 hover:bg-white/10 disabled:opacity-40" disabled={qty <= 1} onClick={() => setQty((n) => Math.max(1, n - 1))}><Minus size={14} /></button>
              <span className="w-10 text-center text-sm">{qty}</span>
              <button className="rounded-r-full px-3 py-2.5 hover:bg-white/10 disabled:opacity-40" disabled={qty >= maxQty} onClick={() => setQty((n) => Math.min(maxQty, n + 1))}><Plus size={14} /></button>
            </div>
            <button className="btn-primary flex-1" disabled={needsVariant || stock <= 0 || addToCart.isPending} onClick={() => addToCart.mutate()}>
              <ShoppingCart size={16} /> Add to cart
            </button>
            {user && (
              <button className="btn-ghost !px-4" onClick={() => toggleWish.mutate()} title="Add to wishlist"><Heart size={16} /></button>
            )}
          </div>

          <div className="mt-6 grid grid-cols-3 gap-2 text-center">
            {[
              { icon: Truck, label: 'Free delivery', sub: 'over ₹999' },
              { icon: RotateCcw, label: 'Easy returns', sub: '7-day window' },
              { icon: ShieldCheck, label: 'Secure', sub: 'payments' },
            ].map((t) => (
              <div key={t.label} className="card p-3">
                <t.icon size={16} className="mx-auto text-gray-300" />
                <p className="mt-1.5 text-xs font-medium">{t.label}</p>
                <p className="text-[11px] text-gray-500">{t.sub}</p>
              </div>
            ))}
          </div>

          <div className="card mt-8 p-5">
            <h2 className="text-sm font-medium uppercase tracking-wider text-gray-400">About this item</h2>
            <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-gray-300">{product.description}</p>
            {product.tags.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {product.tags.map((tag) => (
                  <Link key={tag} to={`/shop?q=${encodeURIComponent(tag)}`} className="rounded-full bg-white/5 px-2.5 py-1 text-xs text-gray-400 hover:bg-white/10 hover:text-white">#{tag}</Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      <section className="mt-14 max-w-3xl">
        <h2 className="text-lg font-medium">Ratings & reviews</h2>
        {user ? (
          <div className="card mt-4 p-5">
            <p className="label">Write a review</p>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((r) => (
                <button key={r} onClick={() => setReviewForm((f) => ({ ...f, rating: r }))}
                  className={`text-xl ${r <= reviewForm.rating ? 'text-white' : 'text-gray-600'}`}>★</button>
              ))}
            </div>
            <textarea value={reviewForm.comment} onChange={(e) => setReviewForm((f) => ({ ...f, comment: e.target.value }))}
              placeholder="Share your experience with this product" rows={3} className="input mt-3" />
            <button className="btn-primary mt-3" disabled={reviewForm.comment.length < 3 || submitReview.isPending} onClick={() => submitReview.mutate()}>
              Post review
            </button>
          </div>
        ) : (
          <p className="mt-3 text-sm text-gray-500"><Link to="/login" className="underline">Sign in</Link> to write a review.</p>
        )}

        <div className="mt-6 space-y-4">
          {(reviews?.items ?? []).length === 0 && <p className="text-sm text-gray-500">No reviews yet — be the first.</p>}
          {(reviews?.items ?? []).map((r) => (
            <div key={r._id} className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <RatingStars value={r.rating} />
                  {r.isVerifiedPurchase && <span className="flex items-center gap-1 text-xs text-green-400"><BadgeCheck size={13} /> Verified purchase</span>}
                </div>
                <span className="text-xs text-gray-500">{dateShort(r.createdAt)}</span>
              </div>
              {r.title && <p className="mt-2 text-sm font-medium">{r.title}</p>}
              <p className="mt-1 text-sm text-gray-300">{r.comment}</p>
              <div className="mt-3 flex items-center gap-4 text-xs text-gray-500">
                <span>{r.user?.name}</span>
                <button onClick={() => voteHelpful.mutate(r._id)} className="flex items-center gap-1 hover:text-white">
                  <ThumbsUp size={12} /> Helpful ({r.helpfulVotes.length})
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

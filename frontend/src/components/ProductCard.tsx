import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { inr } from '../lib/format';
import RatingStars from './RatingStars';
import { fallbackImage } from '../lib/format';

export default function ProductCard({ product, index = 0 }: { product: Product; index?: number }) {
  const off = product.mrp > product.basePrice ? Math.round(((product.mrp - product.basePrice) / product.mrp) * 100) : 0;
  const soldOut = product.stock <= 0;
  const lowStock = !soldOut && product.stock <= 5;

  return (
    <Link
      to={`/product/${product.slug}`}
      className="card group relative block overflow-hidden rise-in transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-hover)]"
      style={{ animationDelay: `${Math.min(index, 8) * 60}ms` }}
    >
      <div className="relative aspect-square overflow-hidden rounded-t-2xl bg-white/5">
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          onError={(e) => { e.currentTarget.src = fallbackImage(product.slug); }}
          className={`h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-110 ${soldOut ? 'opacity-40' : ''}`}
        />
        {/* Subtle gradient lift on hover */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/25 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        {off > 0 && (
          <span className="absolute left-3 top-3 rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-black shadow-sm">
            {off}% OFF
          </span>
        )}
        {soldOut ? (
          <span className="absolute right-3 top-3 rounded-full bg-black/70 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur">
            Sold out
          </span>
        ) : lowStock && (
          <span className="absolute right-3 top-3 rounded-full bg-orange-500/90 px-2 py-0.5 text-[11px] font-medium text-white">
            Only {product.stock} left
          </span>
        )}
      </div>
      <div className="p-4">
        <p className="truncate text-xs text-gray-500">{product.brand?.name || product.store?.name}</p>
        <h3 className="mt-0.5 line-clamp-2 min-h-[2.5rem] text-sm font-medium text-gray-100 transition-colors group-hover:text-white">
          {product.name}
        </h3>
        <div className="mt-1.5"><RatingStars value={product.ratingAvg} count={product.ratingCount} /></div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-base font-semibold">{inr(product.basePrice)}</span>
          {off > 0 && (
            <>
              <span className="text-xs text-gray-500 line-through">{inr(product.mrp)}</span>
              <span className="text-xs font-medium text-green-400">{off}% off</span>
            </>
          )}
        </div>
      </div>
    </Link>
  );
}

import { Link } from 'react-router-dom';
import type { Product } from '../types';
import { inr } from '../lib/format';
import RatingStars from './RatingStars';

export default function ProductCard({ product }: { product: Product }) {
  const off = product.mrp > product.basePrice ? Math.round(((product.mrp - product.basePrice) / product.mrp) * 100) : 0;
  return (
    <Link to={`/product/${product.slug}`} className="card group block overflow-hidden">
      <div className="aspect-square overflow-hidden rounded-t-2xl bg-white/5">
        <img
          src={product.images[0]}
          alt={product.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
      </div>
      <div className="p-4">
        <p className="text-xs text-gray-500">{product.brand?.name || product.store?.name}</p>
        <h3 className="mt-0.5 line-clamp-2 text-sm font-medium text-gray-100">{product.name}</h3>
        <div className="mt-1.5"><RatingStars value={product.ratingAvg} count={product.ratingCount} /></div>
        <div className="mt-2 flex items-baseline gap-2">
          <span className="text-base font-semibold">{inr(product.basePrice)}</span>
          {off > 0 && (
            <>
              <span className="text-xs text-gray-500 line-through">{inr(product.mrp)}</span>
              <span className="text-xs text-green-400">{off}% off</span>
            </>
          )}
        </div>
        {product.stock <= 0 && <p className="mt-1 text-xs text-red-400">Out of stock</p>}
      </div>
    </Link>
  );
}

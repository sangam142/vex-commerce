import { Star } from 'lucide-react';

export default function RatingStars({ value, count, size = 14 }: { value: number; count?: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-1">
      <span className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} size={size} className={i <= Math.round(value) ? 'fill-white text-white' : 'text-gray-600'} />
        ))}
      </span>
      {count !== undefined && <span className="text-xs text-gray-400">({count})</span>}
    </span>
  );
}

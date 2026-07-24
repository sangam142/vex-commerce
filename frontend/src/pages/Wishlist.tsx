import { useQuery } from '@tanstack/react-query';
import { api } from '../lib/api';
import type { Product } from '../types';
import ProductCard from '../components/ProductCard';
import Spinner from '../components/Spinner';

export default function Wishlist() {
  const { data, isLoading } = useQuery({
    queryKey: ['wishlist'],
    queryFn: async () => (await api.get('/cart/wishlist')).data.data.products as Product[],
  });
  if (isLoading) return <Spinner />;
  return (
    <div className="mx-auto max-w-7xl px-6 pt-8">
      <h1 className="text-xl font-medium">Wishlist</h1>
      {(data ?? []).length === 0 ? (
        <p className="mt-6 text-gray-500">Nothing saved yet. Tap the heart on any product.</p>
      ) : (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          {(data ?? []).map((p) => <ProductCard key={p._id} product={p} />)}
        </div>
      )}
    </div>
  );
}

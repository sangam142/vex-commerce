import { useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { SlidersHorizontal } from 'lucide-react';
import { api } from '../lib/api';
import type { Product, Ref, Meta } from '../types';
import ProductCard from '../components/ProductCard';
import Spinner from '../components/Spinner';

const SORTS = [
  ['newest', 'Newest'], ['best_selling', 'Best selling'], ['trending', 'Trending'],
  ['price_asc', 'Price: low to high'], ['price_desc', 'Price: high to low'], ['rating', 'Top rated'],
] as const;

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const setParam = (key: string, value?: string) => {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value); else next.delete(key);
    if (key !== 'page') next.delete('page');
    setParams(next);
  };

  const queryObject = Object.fromEntries(params.entries());
  const { data, isLoading } = useQuery({
    queryKey: ['products', queryObject],
    queryFn: async () => (await api.get('/products', { params: queryObject })).data.data as { items: Product[]; meta: Meta },
  });
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data.items as (Ref & { parent?: string | null })[],
  });
  const { data: brands } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => (await api.get('/brands')).data.data.items as Ref[],
  });

  const meta = data?.meta;

  return (
    <div className="mx-auto max-w-7xl px-6 pt-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-xl font-medium">
          {params.get('q') ? <>Results for “{params.get('q')}”</> : 'Shop all products'}
          {meta && <span className="ml-2 text-sm text-gray-500">({meta.total})</span>}
        </h1>
        <select value={params.get('sort') || 'newest'} onChange={(e) => setParam('sort', e.target.value)} className="input !w-52 bg-black">
          {SORTS.map(([v, l]) => <option key={v} value={v} className="bg-black">{l}</option>)}
        </select>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[220px,1fr]">
        <aside className="card h-fit space-y-5 p-5 text-sm">
          <p className="flex items-center gap-2 text-xs uppercase tracking-wider text-gray-400"><SlidersHorizontal size={13} /> Filters</p>
          <div>
            <p className="label">Category</p>
            <div className="space-y-1.5">
              <button onClick={() => setParam('category')} className={`block ${!params.get('category') ? 'text-white' : 'text-gray-400 hover:text-white'}`}>All</button>
              {(categories ?? []).map((c) => (
                <button key={c._id} onClick={() => setParam('category', c.slug)}
                  className={`block ${params.get('category') === c.slug ? 'text-white' : 'text-gray-400 hover:text-white'} ${c.parent ? 'pl-3 text-xs' : ''}`}>
                  {c.name}
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="label">Brand</p>
            <select value={params.get('brand') || ''} onChange={(e) => setParam('brand', e.target.value || undefined)} className="input bg-black">
              <option value="" className="bg-black">All brands</option>
              {(brands ?? []).map((b) => <option key={b._id} value={b.slug} className="bg-black">{b.name}</option>)}
            </select>
          </div>
          <div>
            <p className="label">Price (₹)</p>
            <div className="flex gap-2">
              <input className="input" placeholder="Min" defaultValue={params.get('minPrice') || ''} onBlur={(e) => setParam('minPrice', e.target.value || undefined)} />
              <input className="input" placeholder="Max" defaultValue={params.get('maxPrice') || ''} onBlur={(e) => setParam('maxPrice', e.target.value || undefined)} />
            </div>
          </div>
          <div>
            <p className="label">Rating</p>
            {[4, 3, 2].map((r) => (
              <button key={r} onClick={() => setParam('minRating', String(r))}
                className={`block ${params.get('minRating') === String(r) ? 'text-white' : 'text-gray-400 hover:text-white'}`}>
                {r}★ & above
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-gray-300">
            <input type="checkbox" checked={params.get('inStock') === 'true'} onChange={(e) => setParam('inStock', e.target.checked ? 'true' : undefined)} />
            In stock only
          </label>
          <button onClick={() => setParams(new URLSearchParams())} className="text-xs text-gray-500 underline hover:text-white">Clear all filters</button>
        </aside>

        <div>
          {isLoading ? <Spinner /> : (
            <>
              {(data?.items ?? []).length === 0 && <p className="py-16 text-center text-gray-500">No products match these filters.</p>}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
                {(data?.items ?? []).map((p, i) => <ProductCard key={p._id} product={p} index={i} />)}
              </div>
              {meta && meta.pages > 1 && (
                <div className="mt-8 flex items-center justify-center gap-2">
                  {Array.from({ length: meta.pages }, (_, i) => i + 1).slice(0, 10).map((n) => (
                    <button key={n} onClick={() => setParam('page', String(n))}
                      className={`h-9 w-9 rounded-full text-sm ${meta.page === n ? 'bg-white text-black' : 'border border-white/15 text-gray-300 hover:bg-white/10'}`}>
                      {n}
                    </button>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

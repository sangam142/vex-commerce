import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, ShieldCheck, Truck, RotateCcw, Store, Sparkles, BadgePercent } from 'lucide-react';
import { api } from '../lib/api';
import type { Product, Ref } from '../types';
import ProductCard from '../components/ProductCard';
import Spinner from '../components/Spinner';

const VIDEO = 'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260403_050628_c4e32401-fab4-4a27-b7a8-6e9291cd5959.mp4';
const HEADLINE = ['Everything you want,', 'from sellers you trust.'];

function AnimatedHeadline() {
  const [start, setStart] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setStart(true), 200);
    return () => clearTimeout(t);
  }, []);
  let index = 0;
  return (
    <h1 className="on-media text-4xl font-light leading-tight tracking-tight md:text-6xl">
      {HEADLINE.map((line, li) => (
        <span key={li} className="block">
          {line.split('').map((ch, ci) => {
            const delay = index++ * 30;
            return (
              <span key={ci} className={start ? 'char-in' : 'opacity-0'} style={{ animationDelay: `${delay}ms` }}>
                {ch === ' ' ? '\u00A0' : ch}
              </span>
            );
          })}
        </span>
      ))}
    </h1>
  );
}

export default function Home() {
  const { data: featured, isLoading } = useQuery({
    queryKey: ['featured'],
    queryFn: async () => (await api.get('/products/featured')).data.data.items as Product[],
  });
  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data.items as (Ref & { parent?: string | null })[],
  });
  const topCategories = useMemo(() => (categories ?? []).filter((c) => !c.parent).slice(0, 6), [categories]);

  return (
    <div className="-mt-[96px]">
      <section className="relative flex min-h-screen flex-col justify-end overflow-hidden">
        <video className="absolute inset-0 h-full w-full object-cover" src={VIDEO} autoPlay muted loop playsInline />
        <div className="on-media relative mx-auto w-full max-w-7xl px-6 pb-16 pt-40">
          <div className="grid items-end gap-10 md:grid-cols-2">
            <div>
              <p className="on-media-dim fade-up mb-4 text-xs uppercase tracking-[0.35em]" style={{ animationDelay: '800ms' }}>
                Shop. Sell. Scale.
              </p>
              <AnimatedHeadline />
            </div>
            <div className="md:justify-self-end">
              <p className="on-media-dim fade-up max-w-sm text-sm leading-relaxed" style={{ animationDelay: '1200ms' }}>
                A multi-vendor marketplace with live order tracking, secure payments and thousands of products from independent sellers.
              </p>
              <div className="fade-up mt-6 flex gap-3" style={{ animationDelay: '1400ms' }}>
                <Link to="/shop" className="btn-primary">Start shopping <ArrowRight size={16} /></Link>
                <Link to="/become-seller" className="btn-ghost">Become a seller</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pt-20">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Truck, title: 'Fast delivery', body: 'Free shipping on orders over ₹999, tracked in real time.' },
            { icon: ShieldCheck, title: 'Secure payments', body: 'Cards, COD and instant refunds with webhook verification.' },
            { icon: RotateCcw, title: 'Easy returns', body: 'Request a return on any delivered order in one click.' },
            { icon: Store, title: 'Independent sellers', body: 'Every purchase supports a verified small business.' },
          ].map((f) => (
            <div key={f.title} className="card p-5">
              <f.icon size={20} className="text-gray-300" />
              <h3 className="mt-3 text-sm font-medium">{f.title}</h3>
              <p className="mt-1 text-xs leading-relaxed text-gray-400">{f.body}</p>
            </div>
          ))}
        </div>
      </section>

      {topCategories.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pt-16">
          <h2 className="flex items-center gap-2 text-lg font-medium"><Sparkles size={18} /> Browse categories</h2>
          <div className="mt-5 flex flex-wrap gap-3">
            {topCategories.map((c) => (
              <Link key={c._id} to={`/shop?category=${c.slug}`} className="btn-ghost !py-2 text-gray-200">
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-7xl px-6 pt-16">
        <div className="flex items-end justify-between">
          <h2 className="flex items-center gap-2 text-lg font-medium"><BadgePercent size={18} /> Trending right now</h2>
          <Link to="/shop?sort=best_selling" className="text-sm text-gray-400 hover:text-white">View all →</Link>
        </div>
        {isLoading ? <Spinner /> : (
          <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {(featured ?? []).map((p, i) => <ProductCard key={p._id} product={p} index={i} />)}
          </div>
        )}
      </section>
    </div>
  );
}

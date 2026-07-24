import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { IndianRupee, Package, ShoppingBag, Wallet } from 'lucide-react';
import { api } from '../../lib/api';
import { inr } from '../../lib/format';
import Spinner from '../../components/Spinner';

interface DashboardData {
  summary: { revenue: number; unitsSold: number; orders: number; balance: number; totalEarnings: number };
  revenueByDay: { date: string; revenue: number; orders: number }[];
  topProducts: { _id: string; name: string; image?: string; unitsSold: number; revenue: number }[];
}

export default function SellerDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['seller-dashboard'],
    queryFn: async () => (await api.get('/seller/dashboard')).data.data as DashboardData,
  });

  if (isLoading || !data) return <Spinner label="Crunching numbers" />;
  const cards = [
    { icon: IndianRupee, label: 'Revenue (paid)', value: inr(data.summary.revenue) },
    { icon: ShoppingBag, label: 'Orders', value: String(data.summary.orders) },
    { icon: Package, label: 'Units sold', value: String(data.summary.unitsSold) },
    { icon: Wallet, label: 'Balance', value: inr(data.summary.balance) },
  ];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <c.icon size={18} className="text-gray-400" />
            <p className="mt-2 text-2xl font-semibold">{c.value}</p>
            <p className="text-xs text-gray-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="card mt-6 p-5">
        <p className="label">Revenue — last 30 days</p>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data.revenueByDay}>
              <defs>
                <linearGradient id="rev" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity={0.35} />
                  <stop offset="100%" stopColor="#ffffff" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
              <XAxis dataKey="date" tick={{ fill: '#777', fontSize: 11 }} tickLine={false} axisLine={false} />
              <YAxis tick={{ fill: '#777', fontSize: 11 }} tickLine={false} axisLine={false} />
              <Tooltip contentStyle={{ background: '#111', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8 }} labelStyle={{ color: '#aaa' }} />
              <Area type="monotone" dataKey="revenue" stroke="#fff" strokeWidth={1.5} fill="url(#rev)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        {data.revenueByDay.length === 0 && <p className="pb-4 text-center text-sm text-gray-500">No paid orders yet — revenue appears here after your first sale.</p>}
      </div>

      <div className="card mt-6 p-5">
        <p className="label">Top products</p>
        <div className="space-y-3">
          {data.topProducts.length === 0 && <p className="text-sm text-gray-500">Nothing sold yet.</p>}
          {data.topProducts.map((p) => (
            <div key={p._id} className="flex items-center gap-3 text-sm">
              <div className="h-10 w-10 overflow-hidden rounded-lg bg-white/5">{p.image && <img src={p.image} className="h-full w-full object-cover" alt="" />}</div>
              <span className="flex-1 line-clamp-1">{p.name}</span>
              <span className="text-gray-400">{p.unitsSold} sold</span>
              <span className="w-24 text-right font-medium">{inr(p.revenue)}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

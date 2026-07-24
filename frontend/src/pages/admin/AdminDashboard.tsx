import { useQuery } from '@tanstack/react-query';
import { AreaChart, Area, BarChart, Bar, LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { IndianRupee, Users, Store, ShoppingBag, Undo2 } from 'lucide-react';
import { api } from '../../lib/api';
import { inr } from '../../lib/format';
import Spinner from '../../components/Spinner';

interface DashData {
  summary: { totalOrders: number; revenue: number; refunded: number; customers: number; sellers: number };
  revenueByDay: { date: string; revenue: number; orders: number }[];
  topProducts: { _id: string; name: string; unitsSold: number; revenue: number }[];
  topSellers: { _id: string; name: string; revenue: number; units: number }[];
  customerGrowth: { date: string; count: number }[];
}

const tooltipStyle = { background: '#111', border: '1px solid rgba(255,255,255,0.15)', borderRadius: 8 } as const;

export default function AdminDashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['admin-dashboard'],
    queryFn: async () => (await api.get('/admin/dashboard')).data.data as DashData,
  });

  if (isLoading || !data) return <Spinner label="Loading analytics" />;
  const cards = [
    { icon: IndianRupee, label: 'Revenue', value: inr(data.summary.revenue) },
    { icon: ShoppingBag, label: 'Orders', value: String(data.summary.totalOrders) },
    { icon: Users, label: 'Customers', value: String(data.summary.customers) },
    { icon: Store, label: 'Sellers', value: String(data.summary.sellers) },
    { icon: Undo2, label: 'Refunded', value: inr(data.summary.refunded) },
  ];

  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <c.icon size={18} className="text-gray-400" />
            <p className="mt-2 text-xl font-semibold">{c.value}</p>
            <p className="text-xs text-gray-500">{c.label}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="card p-5">
          <p className="label">Platform revenue — 30 days</p>
          <div className="h-56">
            <ResponsiveContainer>
              <AreaChart data={data.revenueByDay}>
                <defs><linearGradient id="arev" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#fff" stopOpacity={0.35} /><stop offset="100%" stopColor="#fff" stopOpacity={0} /></linearGradient></defs>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#777', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#777', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#aaa' }} />
                <Area type="monotone" dataKey="revenue" stroke="#fff" strokeWidth={1.5} fill="url(#arev)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <p className="label">Top sellers by revenue</p>
          <div className="h-56">
            <ResponsiveContainer>
              <BarChart data={data.topSellers}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#777', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#777', fontSize: 10 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#aaa' }} cursor={{ fill: 'rgba(255,255,255,0.05)' }} />
                <Bar dataKey="revenue" fill="rgba(255,255,255,0.75)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <p className="label">New customers — 30 days</p>
          <div className="h-56">
            <ResponsiveContainer>
              <LineChart data={data.customerGrowth}>
                <CartesianGrid stroke="rgba(255,255,255,0.06)" vertical={false} />
                <XAxis dataKey="date" tick={{ fill: '#777', fontSize: 10 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#777', fontSize: 10 }} tickLine={false} axisLine={false} allowDecimals={false} />
                <Tooltip contentStyle={tooltipStyle} labelStyle={{ color: '#aaa' }} />
                <Line type="monotone" dataKey="count" stroke="#fff" strokeWidth={1.5} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
        <div className="card p-5">
          <p className="label">Top products</p>
          <div className="space-y-3 pt-1">
            {data.topProducts.map((p) => (
              <div key={p._id} className="flex items-center gap-3 text-sm">
                <span className="flex-1 line-clamp-1">{p.name}</span>
                <span className="text-gray-400">{p.unitsSold} sold</span>
                <span className="w-24 text-right font-medium">{inr(p.revenue)}</span>
              </div>
            ))}
            {data.topProducts.length === 0 && <p className="text-sm text-gray-500">No sales yet.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}

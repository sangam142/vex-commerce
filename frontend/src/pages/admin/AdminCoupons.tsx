import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { api, apiError } from '../../lib/api';
import type { Coupon } from '../../types';
import { inr, dateShort } from '../../lib/format';
import Spinner from '../../components/Spinner';
import { useToast } from '../../components/Toast';

export default function AdminCoupons() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({ code: '', type: 'percent' as 'percent' | 'flat', value: '10', minCartValue: '0', maxDiscount: '', usageLimit: '1000', expiresAt: '' });

  const { data, isLoading } = useQuery({
    queryKey: ['coupons'],
    queryFn: async () => (await api.get('/coupons')).data.data.items as Coupon[],
  });

  const create = useMutation({
    mutationFn: () => api.post('/coupons', {
      code: form.code, type: form.type, value: Number(form.value),
      minCartValue: Number(form.minCartValue || 0),
      maxDiscount: form.maxDiscount ? Number(form.maxDiscount) : undefined,
      usageLimit: Number(form.usageLimit || 1000),
      expiresAt: form.expiresAt || new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString(),
    }),
    onSuccess: () => { toast('Coupon created'); queryClient.invalidateQueries({ queryKey: ['coupons'] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });
  const remove = useMutation({
    mutationFn: (id: string) => api.delete(`/coupons/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['coupons'] }),
  });

  return (
    <div>
      <h2 className="text-lg font-medium">Coupons</h2>
      <div className="card mt-4 grid gap-3 p-5 sm:grid-cols-3 lg:grid-cols-7">
        <input className="input uppercase" placeholder="CODE" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
        <select className="input bg-black" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value as 'percent' | 'flat' })}>
          <option value="percent" className="bg-black">Percent</option><option value="flat" className="bg-black">Flat ₹</option>
        </select>
        <input className="input" placeholder="Value" type="number" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} />
        <input className="input" placeholder="Min cart" type="number" value={form.minCartValue} onChange={(e) => setForm({ ...form, minCartValue: e.target.value })} />
        <input className="input" placeholder="Max disc." type="number" value={form.maxDiscount} onChange={(e) => setForm({ ...form, maxDiscount: e.target.value })} />
        <input className="input" type="date" value={form.expiresAt.slice(0, 10)} onChange={(e) => setForm({ ...form, expiresAt: e.target.value ? new Date(e.target.value).toISOString() : '' })} />
        <button className="btn-primary" disabled={!form.code || create.isPending} onClick={() => create.mutate()}>Create</button>
      </div>
      {isLoading ? <Spinner /> : (
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-gray-500">
                <th className="p-4">Code</th><th className="p-4">Discount</th><th className="p-4">Min cart</th><th className="p-4">Used</th><th className="p-4">Expires</th><th className="p-4">Status</th><th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {(data ?? []).map((c) => (
                <tr key={c._id} className="border-b border-white/5">
                  <td className="p-4 font-mono font-medium">{c.code}</td>
                  <td className="p-4">{c.type === 'percent' ? `${c.value}%${c.maxDiscount ? ` up to ${inr(c.maxDiscount)}` : ''}` : inr(c.value)}</td>
                  <td className="p-4 text-gray-400">{inr(c.minCartValue)}</td>
                  <td className="p-4 text-gray-400">{c.usedCount}/{c.usageLimit}</td>
                  <td className="p-4 text-gray-400">{dateShort(c.expiresAt)}</td>
                  <td className="p-4">{c.isActive ? <span className="text-green-400">Active</span> : <span className="text-red-400">Inactive</span>}</td>
                  <td className="p-4 text-right"><button className="text-gray-500 hover:text-red-300" onClick={() => remove.mutate(c._id)}><Trash2 size={15} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

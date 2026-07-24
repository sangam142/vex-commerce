import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, apiError } from '../../lib/api';
import type { Ref } from '../../types';
import { useToast } from '../../components/Toast';

export default function SellerProductForm() {
  const toast = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    name: '', description: '', category: '', brand: '',
    basePrice: '', mrp: '', stock: '10',
    images: 'https://picsum.photos/seed/newproduct/800/800',
    tags: '',
  });

  const { data: categories } = useQuery({
    queryKey: ['categories'],
    queryFn: async () => (await api.get('/categories')).data.data.items as Ref[],
  });
  const { data: brands } = useQuery({
    queryKey: ['brands'],
    queryFn: async () => (await api.get('/brands')).data.data.items as Ref[],
  });

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/products', {
        name: form.name,
        description: form.description,
        category: form.category,
        brand: form.brand || undefined,
        basePrice: Number(form.basePrice),
        mrp: Number(form.mrp || form.basePrice),
        stock: Number(form.stock),
        images: form.images.split(',').map((s) => s.trim()).filter(Boolean),
        tags: form.tags ? form.tags.split(',').map((s) => s.trim()).filter(Boolean) : [],
        variants: [],
        attributeOptions: [],
      });
      toast('Product published');
      navigate('/seller/products');
    } catch (err) { toast(apiError(err), 'err'); }
    finally { setBusy(false); }
  };

  return (
    <div className="max-w-xl">
      <h2 className="text-lg font-medium">Add a product</h2>
      <form onSubmit={submit} className="card mt-4 space-y-4 p-6">
        <div><label className="label">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={3} /></div>
        <div><label className="label">Description</label><textarea className="input" rows={4} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} required minLength={10} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label">Category</label>
            <select className="input bg-black" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} required>
              <option value="" className="bg-black">Select…</option>
              {(categories ?? []).map((c) => <option key={c._id} value={c._id} className="bg-black">{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="label">Brand (optional)</label>
            <select className="input bg-black" value={form.brand} onChange={(e) => setForm({ ...form, brand: e.target.value })}>
              <option value="" className="bg-black">None</option>
              {(brands ?? []).map((b) => <option key={b._id} value={b._id} className="bg-black">{b.name}</option>)}
            </select>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <div><label className="label">Price (₹)</label><input className="input" type="number" min={1} value={form.basePrice} onChange={(e) => setForm({ ...form, basePrice: e.target.value })} required /></div>
          <div><label className="label">MRP (₹)</label><input className="input" type="number" min={1} value={form.mrp} onChange={(e) => setForm({ ...form, mrp: e.target.value })} /></div>
          <div><label className="label">Stock</label><input className="input" type="number" min={0} value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} required /></div>
        </div>
        <div><label className="label">Image URLs (comma separated)</label><input className="input" value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} required /></div>
        <div><label className="label">Tags (comma separated)</label><input className="input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="phone, 5g" /></div>
        <p className="text-xs text-gray-500">Variants (size/colour matrices) are supported by the API — see /api/docs for the payload shape.</p>
        <button className="btn-primary w-full" disabled={busy}>Publish product</button>
      </form>
    </div>
  );
}

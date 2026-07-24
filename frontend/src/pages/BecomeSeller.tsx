import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, apiError, refreshToken } from '../lib/api';
import { useToast } from '../components/Toast';

export default function BecomeSeller() {
  const [form, setForm] = useState({ name: '', description: '' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/seller/store', form);
      await refreshToken(); // role may have changed to seller
      toast('Store created — welcome aboard!');
      navigate('/seller');
    } catch (err) { toast(apiError(err), 'err'); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-md px-6 pt-16">
      <div className="card p-8">
        <h1 className="text-xl font-medium">Open your store on VEX</h1>
        <p className="mt-1 text-sm text-gray-400">List products, track orders and watch revenue grow in your seller dashboard.</p>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="label">Store name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={3} /></div>
          <div><label className="label">Description</label><textarea className="input" rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
          <button className="btn-primary w-full" disabled={busy}>Create store</button>
        </form>
      </div>
    </div>
  );
}

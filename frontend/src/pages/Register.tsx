import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, apiError } from '../lib/api';
import { useToast } from '../components/Toast';
import OAuthButtons from '../components/OAuthButtons';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'customer' as 'customer' | 'seller' });
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const navigate = useNavigate();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      await api.post('/auth/register', form);
      toast('Account created — check the API console for the verification email, then sign in.');
      navigate('/login');
    } catch (err) { toast(apiError(err), 'err'); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-sm px-6 pt-16">
      <div className="card p-8">
        <h1 className="text-xl font-medium">Create your account</h1>
        <form onSubmit={submit} className="mt-6 space-y-4">
          <div><label className="label">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required minLength={2} /></div>
          <div><label className="label">Email</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required /></div>
          <div><label className="label">Password</label><input className="input" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={8} placeholder="At least 8 characters" /></div>
          <div>
            <label className="label">I want to</label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setForm({ ...form, role: 'customer' })} className={form.role === 'customer' ? 'btn-primary flex-1' : 'btn-ghost flex-1'}>Shop</button>
              <button type="button" onClick={() => setForm({ ...form, role: 'seller' })} className={form.role === 'seller' ? 'btn-primary flex-1' : 'btn-ghost flex-1'}>Sell</button>
            </div>
          </div>
          <button className="btn-primary w-full" disabled={busy}>Create account</button>
        </form>
        <OAuthButtons />
        <p className="mt-5 text-center text-sm text-gray-400">
          Already have an account? <Link to="/login" className="text-white underline">Sign in</Link>
        </p>
      </div>
    </div>
  );
}

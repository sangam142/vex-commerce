import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { MonitorSmartphone, ShieldCheck, MapPin, Trash2 } from 'lucide-react';
import { api, apiError } from '../lib/api';
import type { Address } from '../types';
import { dateTime } from '../lib/format';
import { useAppSelector, useAppDispatch } from '../store';
import { setUser } from '../store/authSlice';
import { useToast } from '../components/Toast';

const EMPTY = { fullName: '', phone: '', line1: '', line2: '', city: '', state: '', pincode: '', country: 'India', isDefault: false };

export default function Profile() {
  const { user } = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(EMPTY);
  const [showForm, setShowForm] = useState(false);
  const [twoFa, setTwoFa] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [code, setCode] = useState('');

  const { data: addresses } = useQuery({
    queryKey: ['addresses'],
    queryFn: async () => (await api.get('/addresses')).data.data.items as Address[],
  });
  const { data: sessions } = useQuery({
    queryKey: ['sessions'],
    queryFn: async () => (await api.get('/auth/sessions')).data.data.sessions as { id: string; userAgent: string; ip: string; createdAt: string; lastUsedAt: string }[],
  });

  const addAddress = useMutation({
    mutationFn: () => api.post('/addresses', form),
    onSuccess: () => { toast('Address saved'); setShowForm(false); setForm(EMPTY); queryClient.invalidateQueries({ queryKey: ['addresses'] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });
  const removeAddress = useMutation({
    mutationFn: (id: string) => api.delete(`/addresses/${id}`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['addresses'] }),
  });
  const logoutAll = useMutation({
    mutationFn: () => api.post('/auth/logout-all'),
    onSuccess: () => toast('Signed out everywhere. Current tab stays until refresh.'),
  });
  const setup2fa = useMutation({
    mutationFn: async () => (await api.post('/auth/2fa/setup')).data.data as { secret: string; otpauthUrl: string },
    onSuccess: (data) => setTwoFa(data),
    onError: (e) => toast(apiError(e), 'err'),
  });
  const enable2fa = useMutation({
    mutationFn: () => api.post('/auth/2fa/enable', { code }),
    onSuccess: () => {
      toast('Two-factor authentication enabled');
      setTwoFa(null); setCode('');
      if (user) dispatch(setUser({ ...user, twoFactorEnabled: true }));
    },
    onError: (e) => toast(apiError(e), 'err'),
  });

  return (
    <div className="mx-auto max-w-3xl px-6 pt-8">
      <h1 className="text-xl font-medium">Profile & security</h1>
      <div className="card mt-6 p-5">
        <p className="text-sm"><span className="text-gray-500">Signed in as</span> {user?.name} · {user?.email}</p>
        <p className="mt-1 text-xs text-gray-500">Role: {user?.role} · Email {user?.isEmailVerified ? 'verified' : 'not verified'}</p>
      </div>

      <div className="card mt-4 p-5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-medium"><ShieldCheck size={15} /> Two-factor authentication</p>
          {user?.twoFactorEnabled ? (
            <span className="text-xs text-green-400">Enabled</span>
          ) : (
            !twoFa && <button className="btn-ghost !py-1.5 text-xs" onClick={() => setup2fa.mutate()}>Set up</button>
          )}
        </div>
        {twoFa && (
          <div className="mt-4 space-y-3 text-sm">
            <p className="text-gray-400">Add this secret to Google Authenticator (or scan the otpauth URL), then enter a code:</p>
            <code className="block break-all rounded-lg bg-white/5 p-3 text-xs">{twoFa.secret}</code>
            <code className="block break-all rounded-lg bg-white/5 p-3 text-[10px] text-gray-500">{twoFa.otpauthUrl}</code>
            <div className="flex gap-2">
              <input className="input flex-1 text-center tracking-[0.4em]" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} placeholder="000000" />
              <button className="btn-primary" disabled={code.length !== 6 || enable2fa.isPending} onClick={() => enable2fa.mutate()}>Enable</button>
            </div>
          </div>
        )}
      </div>

      <div className="card mt-4 p-5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-medium"><MapPin size={15} /> Addresses</p>
          <button className="btn-ghost !py-1.5 text-xs" onClick={() => setShowForm((v) => !v)}>{showForm ? 'Close' : 'Add new'}</button>
        </div>
        {showForm && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([['fullName', 'Full name'], ['phone', 'Phone'], ['line1', 'Address line 1'], ['line2', 'Line 2 (optional)'], ['city', 'City'], ['state', 'State'], ['pincode', 'PIN code'], ['country', 'Country']] as const).map(([k, l]) => (
              <input key={k} placeholder={l} value={form[k] as string} onChange={(e) => setForm((f) => ({ ...f, [k]: e.target.value }))} className="input" />
            ))}
            <label className="flex items-center gap-2 text-sm text-gray-300"><input type="checkbox" checked={form.isDefault} onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))} /> Set as default</label>
            <button className="btn-primary" disabled={addAddress.isPending} onClick={() => addAddress.mutate()}>Save address</button>
          </div>
        )}
        <div className="mt-4 space-y-2">
          {(addresses ?? []).map((a) => (
            <div key={a._id} className="flex items-start justify-between rounded-lg border border-white/10 p-3 text-sm">
              <div>
                <p className="font-medium">{a.fullName} {a.isDefault && <span className="ml-1 text-xs text-gray-500">(default)</span>}</p>
                <p className="text-gray-400">{a.line1}{a.line2 ? `, ${a.line2}` : ''}, {a.city}, {a.state} {a.pincode} · {a.phone}</p>
              </div>
              <button className="text-gray-500 hover:text-red-300" onClick={() => removeAddress.mutate(a._id)}><Trash2 size={15} /></button>
            </div>
          ))}
          {(addresses ?? []).length === 0 && !showForm && <p className="text-sm text-gray-500">No saved addresses.</p>}
        </div>
      </div>

      <div className="card mt-4 p-5">
        <div className="flex items-center justify-between">
          <p className="flex items-center gap-2 text-sm font-medium"><MonitorSmartphone size={15} /> Active sessions</p>
          <button className="btn-ghost !py-1.5 text-xs" onClick={() => logoutAll.mutate()}>Sign out everywhere</button>
        </div>
        <div className="mt-3 space-y-2">
          {(sessions ?? []).map((s) => (
            <div key={s.id} className="rounded-lg border border-white/10 p-3 text-xs text-gray-400">
              <p className="line-clamp-1 text-gray-300">{s.userAgent}</p>
              <p>IP {s.ip || '—'} · created {dateTime(s.createdAt)} · last used {dateTime(s.lastUsedAt)}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { api, apiError, guestId } from '../lib/api';
import { useAppDispatch } from '../store';
import { setCredentials } from '../store/authSlice';
import { connectSocket } from '../lib/socket';
import { useToast } from '../components/Toast';
import OAuthButtons from '../components/OAuthButtons';
import type { User } from '../types';

export default function Login() {
  const [email, setEmail] = useState('customer@vex.local');
  const [password, setPassword] = useState('Password@123');
  const [twoFactorToken, setTwoFactorToken] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const redirectTo = (location.state as { from?: string })?.from || '/';

  // Surface an error bounced back from the OAuth redirect (e.g. cancelled consent).
  useEffect(() => {
    const error = params.get('error');
    if (error) {
      toast(error, 'err');
      params.delete('error');
      setParams(params, { replace: true });
    }
  }, [params, setParams, toast]);

  const finish = (accessToken: string, user: User) => {
    dispatch(setCredentials({ accessToken, user }));
    connectSocket(accessToken);
    queryClient.clear();
    navigate(redirectTo);
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/login', { email, password, guestId: guestId() });
      if (data.data.requiresTwoFactor) setTwoFactorToken(data.data.twoFactorToken);
      else finish(data.data.accessToken, data.data.user);
    } catch (err) { toast(apiError(err), 'err'); }
    finally { setBusy(false); }
  };

  const submit2fa = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data } = await api.post('/auth/2fa/verify', { twoFactorToken, code });
      finish(data.data.accessToken, data.data.user);
    } catch (err) { toast(apiError(err), 'err'); }
    finally { setBusy(false); }
  };

  return (
    <div className="mx-auto max-w-sm px-6 pt-16">
      <div className="card p-8">
        <h1 className="text-xl font-medium">{twoFactorToken ? 'Two-factor code' : 'Welcome back'}</h1>
        {!twoFactorToken ? (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div><label className="label">Email</label><input className="input" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
            <div><label className="label">Password</label><input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
            <button className="btn-primary w-full" disabled={busy}>Sign in</button>
          </form>
        ) : (
          <form onSubmit={submit2fa} className="mt-6 space-y-4">
            <p className="text-sm text-gray-400">Enter the 6-digit code from your authenticator app.</p>
            <input className="input text-center tracking-[0.5em]" maxLength={6} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))} />
            <button className="btn-primary w-full" disabled={busy || code.length !== 6}>Verify</button>
          </form>
        )}
        {!twoFactorToken && <OAuthButtons redirectTo={redirectTo} />}
        <p className="mt-5 text-center text-sm text-gray-400">
          New to VEX? <Link to="/register" className="text-white underline">Create an account</Link>
        </p>
        <p className="mt-3 rounded-lg bg-white/5 p-3 text-xs leading-relaxed text-gray-500">
          Demo accounts (password <code>Password@123</code>): customer@vex.local · seller@vex.local · admin@vex.local
        </p>
      </div>
    </div>
  );
}

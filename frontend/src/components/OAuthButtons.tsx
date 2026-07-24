import { useEffect, useState } from 'react';
import { api, guestId } from '../lib/api';

type Providers = { google: boolean; github: boolean };

const GoogleIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden>
    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1Z" />
    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.65l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z" />
    <path fill="#FBBC05" d="M5.84 14.11a6.6 6.6 0 0 1 0-4.22V7.05H2.18a11 11 0 0 0 0 9.9l3.66-2.84Z" />
    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.05l3.66 2.84C6.71 7.3 9.14 5.38 12 5.38Z" />
  </svg>
);

const GitHubIcon = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
    <path d="M12 1a11 11 0 0 0-3.48 21.44c.55.1.75-.24.75-.53v-1.86c-3.06.67-3.7-1.47-3.7-1.47-.5-1.28-1.23-1.62-1.23-1.62-1-.68.08-.67.08-.67 1.1.08 1.69 1.14 1.69 1.14.98 1.69 2.58 1.2 3.21.92.1-.71.38-1.2.7-1.47-2.44-.28-5.01-1.22-5.01-5.44 0-1.2.43-2.18 1.13-2.95-.11-.28-.49-1.4.11-2.92 0 0 .92-.3 3.02 1.13a10.4 10.4 0 0 1 5.5 0c2.1-1.43 3.02-1.13 3.02-1.13.6 1.52.22 2.64.11 2.92.7.77 1.13 1.75 1.13 2.95 0 4.23-2.58 5.16-5.03 5.43.4.34.75 1 .75 2.03v3.01c0 .3.2.64.76.53A11 11 0 0 0 12 1Z" />
  </svg>
);

/** Social sign-in buttons. Full-page navigations to the API so the browser follows
 *  the provider redirect round-trip. Renders nothing until a provider is configured. */
export default function OAuthButtons({ redirectTo = '/' }: { redirectTo?: string }) {
  const [providers, setProviders] = useState<Providers | null>(null);

  useEffect(() => {
    api.get('/auth/oauth/providers')
      .then(({ data }) => setProviders(data.data.providers))
      .catch(() => setProviders({ google: false, github: false }));
  }, []);

  if (!providers || (!providers.google && !providers.github)) return null;

  const start = (provider: 'google' | 'github') => {
    const params = new URLSearchParams({ redirect: redirectTo, guestId: guestId() });
    window.location.href = `/api/v1/auth/oauth/${provider}?${params.toString()}`;
  };

  return (
    <div className="mt-6">
      <div className="flex items-center gap-3 text-xs text-gray-500">
        <span className="h-px flex-1 bg-white/10" />or continue with<span className="h-px flex-1 bg-white/10" />
      </div>
      <div className="mt-4 space-y-2">
        {providers.google && (
          <button type="button" onClick={() => start('google')} className="btn-ghost flex w-full items-center justify-center gap-2">
            <GoogleIcon /> Continue with Google
          </button>
        )}
        {providers.github && (
          <button type="button" onClick={() => start('github')} className="btn-ghost flex w-full items-center justify-center gap-2">
            <GitHubIcon /> Continue with GitHub
          </button>
        )}
      </div>
    </div>
  );
}

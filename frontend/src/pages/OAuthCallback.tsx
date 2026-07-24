import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { refreshToken } from '../lib/api';
import { store } from '../store';
import { connectSocket } from '../lib/socket';
import Spinner from '../components/Spinner';

/** Landing page after the OAuth round-trip. The backend has already set the HttpOnly
 *  refresh cookie, so we swap it for an access token and drop the user where they started. */
export default function OAuthCallback() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const queryClient = useQueryClient();
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return; // guard against React 18 StrictMode double-invoke
    ran.current = true;

    const dest = params.get('redirect') || '/';
    refreshToken().then((token) => {
      if (!token) {
        navigate('/login?error=' + encodeURIComponent('Social sign-in failed, please try again'), { replace: true });
        return;
      }
      queryClient.clear();
      connectSocket(store.getState().auth.accessToken ?? undefined);
      navigate(dest, { replace: true });
    });
  }, [navigate, params, queryClient]);

  return (
    <div className="min-h-[60vh]">
      <Spinner label="Signing you in" />
    </div>
  );
}

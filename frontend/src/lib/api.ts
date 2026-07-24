import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { store } from '../store';
import { setCredentials, clearAuth } from '../store/authSlice';

export function guestId(): string {
  let id = localStorage.getItem('vex_guest_id');
  if (!id) {
    id = 'guest_' + Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem('vex_guest_id', id);
  }
  return id;
}

export const api = axios.create({ baseURL: '/api/v1', withCredentials: true });

api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = store.getState().auth.accessToken;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  config.headers['x-guest-id'] = guestId();
  return config;
});

let refreshing: Promise<string | null> | null = null;

async function refreshToken(): Promise<string | null> {
  try {
    const { data } = await axios.post('/api/v1/auth/refresh', {}, { withCredentials: true });
    const accessToken = data?.data?.accessToken as string;
    store.dispatch(setCredentials({ accessToken, user: data?.data?.user }));
    return accessToken;
  } catch {
    store.dispatch(clearAuth());
    return null;
  }
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as InternalAxiosRequestConfig & { _retried?: boolean };
    const url = original?.url || '';
    if (error.response?.status === 401 && !original._retried && !url.includes('/auth/')) {
      original._retried = true;
      refreshing = refreshing ?? refreshToken();
      const token = await refreshing;
      refreshing = null;
      if (token) {
        original.headers.Authorization = `Bearer ${token}`;
        return api(original);
      }
    }
    return Promise.reject(error);
  }
);

export function apiError(err: unknown): string {
  const e = err as AxiosError<{ message?: string; details?: { path: string; message: string }[] }>;
  const d = e.response?.data;
  if (d?.details?.length) return d.details.map((x) => `${x.path}: ${x.message}`).join(', ');
  return d?.message || e.message || 'Something went wrong';
}

export { refreshToken };

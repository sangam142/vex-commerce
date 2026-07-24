import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Search, ShoppingCart, Heart, Bell, User as UserIcon, LogOut, Store, Shield, Package, Sun, Moon } from 'lucide-react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { useAppSelector, useAppDispatch } from '../store';
import { clearAuth } from '../store/authSlice';
import { getSocket } from '../lib/socket';
import type { Notification } from '../types';
import { dateTime } from '../lib/format';
import { getTheme, toggleTheme, type Theme } from '../lib/theme';

export default function Navbar() {
  const { user } = useAppSelector((s) => s.auth);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [showSuggest, setShowSuggest] = useState(false);
  const [showNotif, setShowNotif] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [theme, setTheme] = useState<Theme>(getTheme());
  const debounce = useRef<ReturnType<typeof setTimeout>>();

  const { data: cart } = useQuery({
    queryKey: ['cart'],
    queryFn: async () => (await api.get('/cart')).data.data as { items: { quantity: number }[] },
  });
  const cartCount = cart?.items?.reduce((n, i) => n + i.quantity, 0) ?? 0;

  const { data: notif } = useQuery({
    queryKey: ['notifications'],
    queryFn: async () => (await api.get('/notifications')).data.data as { items: Notification[]; unread: number },
    enabled: Boolean(user),
    refetchInterval: 60000,
  });

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;
    const onNotif = () => queryClient.invalidateQueries({ queryKey: ['notifications'] });
    socket.on('notification', onNotif);
    return () => { socket.off('notification', onNotif); };
  }, [queryClient, user]);

  const onSearchChange = (value: string) => {
    setQ(value);
    clearTimeout(debounce.current);
    if (value.trim().length < 2) return setSuggestions([]);
    debounce.current = setTimeout(async () => {
      try {
        const { data } = await api.get('/products/suggestions', { params: { q: value } });
        setSuggestions(data.data.suggestions);
        setShowSuggest(true);
      } catch { /* ignore */ }
    }, 200);
  };

  const submitSearch = (term: string) => {
    setShowSuggest(false);
    navigate(`/shop?q=${encodeURIComponent(term)}`);
  };

  const logout = async () => {
    try { await api.post('/auth/logout'); } catch { /* ignore */ }
    dispatch(clearAuth());
    queryClient.clear();
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-50">
      <nav className="nav-glass liquid-glass mx-auto mt-3 flex max-w-7xl items-center gap-3 px-5 py-3 md:gap-6 md:px-6">
        <Link to="/" className="shrink-0 text-lg font-semibold tracking-[0.2em]">VEX</Link>

        <div className="relative mx-auto hidden w-full max-w-xl flex-1 md:block">
          <form onSubmit={(e) => { e.preventDefault(); if (q.trim()) submitSearch(q.trim()); }}>
            <Search size={17} className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-gray-500" />
            <input
              value={q}
              onChange={(e) => onSearchChange(e.target.value)}
              onFocus={() => suggestions.length && setShowSuggest(true)}
              onBlur={() => setTimeout(() => setShowSuggest(false), 150)}
              placeholder="Search for products, brands and categories…"
              className="input rounded-full py-2.5 pl-14 pr-5"
            />
          </form>
          {showSuggest && suggestions.length > 0 && (
            <div className="panel absolute left-0 right-0 top-full mt-2 overflow-hidden py-1">
              {suggestions.map((s) => (
                <button key={s} onMouseDown={() => submitSearch(s)} className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm text-gray-200 hover:bg-white/10">
                  <Search size={13} className="text-gray-500" /> {s}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1.5">
          <Link to="/shop" className="hidden rounded-full px-3 py-2 text-sm text-gray-300 hover:text-white sm:block">Shop</Link>
          <button
            onClick={() => setTheme(toggleTheme())}
            className="rounded-full p-2 text-gray-300 hover:bg-white/10 hover:text-white"
            title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          {user && (
            <Link to="/wishlist" className="rounded-full p-2 text-gray-300 hover:bg-white/10 hover:text-white" title="Wishlist"><Heart size={18} /></Link>
          )}
          <Link to="/cart" className="relative rounded-full p-2 text-gray-300 hover:bg-white/10 hover:text-white" title="Cart">
            <ShoppingCart size={18} />
            {cartCount > 0 && (
              <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-semibold text-black">{cartCount}</span>
            )}
          </Link>

          {user && (
            <div className="relative">
              <button onClick={() => setShowNotif((v) => !v)} className="relative rounded-full p-2 text-gray-300 hover:bg-white/10 hover:text-white" title="Notifications">
                <Bell size={18} />
                {(notif?.unread ?? 0) > 0 && <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-white" />}
              </button>
              {showNotif && (
                <div className="panel absolute right-0 top-full mt-2 max-h-96 w-80 overflow-y-auto py-2">
                  <div className="flex items-center justify-between px-4 py-1">
                    <p className="text-xs uppercase tracking-wider text-gray-400">Notifications</p>
                    <button onClick={() => api.post('/notifications/read-all').then(() => queryClient.invalidateQueries({ queryKey: ['notifications'] }))} className="text-xs text-gray-400 hover:text-white">Mark all read</button>
                  </div>
                  {(notif?.items ?? []).length === 0 && <p className="px-4 py-6 text-sm text-gray-500">Nothing yet.</p>}
                  {(notif?.items ?? []).map((n) => (
                    <Link key={n._id} to={n.link || '#'} onClick={() => setShowNotif(false)} className={`block px-4 py-2.5 hover:bg-white/10 ${n.isRead ? 'opacity-60' : ''}`}>
                      <p className="text-sm font-medium">{n.title}</p>
                      <p className="text-xs text-gray-400">{n.body}</p>
                      <p className="mt-0.5 text-[10px] text-gray-500">{dateTime(n.createdAt)}</p>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {user ? (
            <div className="relative">
              <button onClick={() => setShowMenu((v) => !v)} className="flex items-center gap-2 rounded-full border border-white/15 px-3 py-1.5 text-sm hover:bg-white/10">
                <UserIcon size={15} /> <span className="hidden sm:inline max-w-24 truncate">{user.name.split(' ')[0]}</span>
              </button>
              {showMenu && (
                <div className="panel absolute right-0 top-full mt-2 w-52 py-2" onClick={() => setShowMenu(false)}>
                  <Link to="/orders" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/10"><Package size={14} /> My orders</Link>
                  <Link to="/profile" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/10"><UserIcon size={14} /> Profile & security</Link>
                  {(user.role === 'seller' || user.role === 'admin') && (
                    <Link to="/seller" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/10"><Store size={14} /> Seller dashboard</Link>
                  )}
                  {user.role === 'customer' && (
                    <Link to="/become-seller" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/10"><Store size={14} /> Become a seller</Link>
                  )}
                  {user.role === 'admin' && (
                    <Link to="/admin" className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-white/10"><Shield size={14} /> Admin</Link>
                  )}
                  <button onClick={logout} className="flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-gray-300 hover:bg-white/10"><LogOut size={14} /> Sign out</button>
                </div>
              )}
            </div>
          ) : (
            <Link to="/login" className="btn-primary !py-1.5">Sign in</Link>
          )}
        </div>
      </nav>
    </header>
  );
}

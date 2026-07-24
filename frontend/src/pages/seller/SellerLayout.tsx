import { NavLink, Outlet } from 'react-router-dom';

const tabs = [
  { to: '/seller', label: 'Dashboard', end: true },
  { to: '/seller/products', label: 'Products' },
  { to: '/seller/orders', label: 'Orders' },
];

export default function SellerLayout() {
  return (
    <div className="mx-auto max-w-7xl px-6 pt-8">
      <h1 className="text-xl font-medium">Seller studio</h1>
      <div className="mt-4 flex gap-2 border-b border-white/10 pb-3">
        {tabs.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end}
            className={({ isActive }) => `rounded-full px-4 py-1.5 text-sm ${isActive ? 'bg-white text-black' : 'text-gray-400 hover:text-white'}`}>
            {t.label}
          </NavLink>
        ))}
      </div>
      <div className="pt-6"><Outlet /></div>
    </div>
  );
}

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-white/10">
      <div className="mx-auto max-w-7xl px-6 py-10 flex flex-col md:flex-row items-center justify-between gap-4">
        <p className="text-sm text-gray-500">© {new Date().getFullYear()} VEX Marketplace. Built as a full-stack portfolio project.</p>
        <div className="flex gap-6 text-sm text-gray-400">
          <a href="/api/docs" target="_blank" rel="noreferrer" className="hover:text-white transition-colors">API Docs</a>
          <span>Shop</span><span>Sellers</span><span>Support</span>
        </div>
      </div>
    </footer>
  );
}

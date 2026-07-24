const fmt = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });
const fmtDec = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 });

export const inr = (v: number) => (Number.isInteger(v) ? fmt.format(v) : fmtDec.format(v));
export const dateShort = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
export const dateTime = (iso: string | Date) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export const statusLabel = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
/** Deterministic placeholder used when a product image fails to load. */
export const fallbackImage = (seed: string) => `https://picsum.photos/seed/${encodeURIComponent(seed)}/800/800`;

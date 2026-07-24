import { statusLabel } from '../lib/format';

const COLORS: Record<string, string> = {
  pending: 'bg-yellow-500/15 text-yellow-300 border-yellow-500/30',
  confirmed: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  packed: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  shipped: 'bg-purple-500/15 text-purple-300 border-purple-500/30',
  out_for_delivery: 'bg-orange-500/15 text-orange-300 border-orange-500/30',
  delivered: 'bg-green-500/15 text-green-300 border-green-500/30',
  cancelled: 'bg-red-500/15 text-red-300 border-red-500/30',
  returned: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  refunded: 'bg-teal-500/15 text-teal-300 border-teal-500/30',
  paid: 'bg-green-500/15 text-green-300 border-green-500/30',
};

export default function StatusBadge({ status }: { status: string }) {
  return (
    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-xs ${COLORS[status] || 'bg-white/10 text-gray-300 border-white/20'}`}>
      {statusLabel(status)}
    </span>
  );
}

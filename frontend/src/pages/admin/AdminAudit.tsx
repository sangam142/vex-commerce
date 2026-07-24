import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { dateTime } from '../../lib/format';
import Spinner from '../../components/Spinner';

interface AuditRow {
  _id: string; action: string; entity: string; entityId?: string;
  actor?: { name: string; email: string; role: string }; ip?: string; createdAt: string;
  meta?: Record<string, unknown>;
}

export default function AdminAudit() {
  const { data, isLoading } = useQuery({
    queryKey: ['audit'],
    queryFn: async () => (await api.get('/admin/audit-logs')).data.data.items as AuditRow[],
  });
  if (isLoading) return <Spinner />;
  return (
    <div>
      <h2 className="text-lg font-medium">Audit log</h2>
      <div className="card mt-4 divide-y divide-white/5">
        {(data ?? []).map((row) => (
          <div key={row._id} className="flex flex-wrap items-center gap-3 p-4 text-sm">
            <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-xs">{row.action}</span>
            <span className="text-gray-300">{row.entity}{row.entityId ? ` · ${row.entityId.slice(-6)}` : ''}</span>
            <span className="text-gray-500">{row.actor ? `${row.actor.name} (${row.actor.role})` : 'system'}</span>
            {row.meta && Object.keys(row.meta).length > 0 && <span className="text-xs text-gray-600">{JSON.stringify(row.meta)}</span>}
            <span className="ml-auto text-xs text-gray-500">{dateTime(row.createdAt)}</span>
          </div>
        ))}
        {(data ?? []).length === 0 && <p className="p-8 text-center text-sm text-gray-500">No activity recorded yet.</p>}
      </div>
    </div>
  );
}

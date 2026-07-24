import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { api, apiError } from '../../lib/api';
import type { User, Meta } from '../../types';
import { dateShort } from '../../lib/format';
import Spinner from '../../components/Spinner';
import { useToast } from '../../components/Toast';

const ROLES = ['customer', 'seller', 'admin', 'delivery', 'support'];

export default function AdminUsers() {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [q, setQ] = useState('');

  const { data, isLoading } = useQuery({
    queryKey: ['admin-users', q],
    queryFn: async () => (await api.get('/admin/users', { params: { q, limit: 30 } })).data.data as { items: User[]; meta: Meta },
  });

  const setRole = useMutation({
    mutationFn: ({ id, role }: { id: string; role: string }) => api.patch(`/admin/users/${id}/role`, { role }),
    onSuccess: () => { toast('Role updated'); queryClient.invalidateQueries({ queryKey: ['admin-users'] }); },
    onError: (e) => toast(apiError(e), 'err'),
  });
  const toggle = useMutation({
    mutationFn: (id: string) => api.patch(`/admin/users/${id}/toggle-active`),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-users'] }),
  });

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-lg font-medium">Users ({data?.meta.total ?? '…'})</h2>
        <input className="input !w-64" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      {isLoading ? <Spinner /> : (
        <div className="card mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-white/10 text-left text-xs uppercase tracking-wider text-gray-500">
                <th className="p-4">User</th><th className="p-4">Role</th><th className="p-4">Joined</th><th className="p-4">Status</th><th className="p-4"></th>
              </tr>
            </thead>
            <tbody>
              {(data?.items ?? []).map((u) => (
                <tr key={u._id} className="border-b border-white/5">
                  <td className="p-4">{u.name}<br /><span className="text-xs text-gray-500">{u.email}</span></td>
                  <td className="p-4">
                    <select value={u.role} onChange={(e) => setRole.mutate({ id: u._id, role: e.target.value })} className="input !w-32 bg-black">
                      {ROLES.map((r) => <option key={r} value={r} className="bg-black">{r}</option>)}
                    </select>
                  </td>
                  <td className="p-4 text-gray-400">{dateShort(u.createdAt)}</td>
                  <td className="p-4">{u.isActive ? <span className="text-green-400">Active</span> : <span className="text-red-400">Deactivated</span>}</td>
                  <td className="p-4 text-right">
                    <button className="btn-ghost !px-3 !py-1.5 text-xs" onClick={() => toggle.mutate(u._id)}>{u.isActive ? 'Deactivate' : 'Reactivate'}</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

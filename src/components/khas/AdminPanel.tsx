'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Users,
  UserPlus,
  Trash2,
  KeyRound,
  Loader2,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import type { UserRole } from '@/lib/khas-scoring';

interface AdminUserRow {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  is_active?: boolean;
  created_at?: string;
}

export function AdminPanel({ currentUserId }: { currentUserId: string }) {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    role: 'asesor' as UserRole,
  });

  const showMsg = (type: 'ok' | 'err', text: string) => {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 4000);
  };

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/users');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal memuat daftar akun');
      setUsers(data.users || []);
    } catch (e) {
      showMsg('err', e instanceof Error ? e.message : 'Gagal memuat akun');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchUsers();
  }, [fetchUsers]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.full_name.trim() || !form.email.trim() || form.password.length < 6) {
      showMsg('err', 'Isi nama, email, dan password minimal 6 karakter.');
      return;
    }
    setBusyId('create');
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menambah akun');
      showMsg('ok', `Akun ${form.email} berhasil dibuat.`);
      setForm({ full_name: '', email: '', password: '', role: 'asesor' });
      await fetchUsers();
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Gagal menambah akun');
    } finally {
      setBusyId(null);
    }
  };

  const handleRoleChange = async (id: string, role: UserRole) => {
    setBusyId(id);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, role }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal mengubah role');
      showMsg('ok', 'Role akun berhasil diperbarui.');
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role } : u)));
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Gagal mengubah role');
    } finally {
      setBusyId(null);
    }
  };

  const handleResetPassword = async (u: AdminUserRow) => {
    const pw = window.prompt(`Masukkan password baru untuk ${u.email} (min. 6 karakter):`);
    if (!pw) return;
    if (pw.length < 6) {
      showMsg('err', 'Password baru minimal 6 karakter.');
      return;
    }
    setBusyId(u.id);
    try {
      const res = await fetch('/api/admin/users', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: u.id, password: pw }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal reset password');
      showMsg('ok', `Password ${u.email} berhasil diubah.`);
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Gagal reset password');
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (u: AdminUserRow) => {
    if (!window.confirm(`Hapus permanen akun ${u.email}?`)) return;
    setBusyId(u.id);
    try {
      const res = await fetch(`/api/admin/users?id=${encodeURIComponent(u.id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Gagal menghapus akun');
      showMsg('ok', `Akun ${u.email} berhasil dihapus.`);
      setUsers((prev) => prev.filter((item) => item.id !== u.id));
    } catch (err) {
      showMsg('err', err instanceof Error ? err.message : 'Gagal menghapus akun');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-5 sm:p-6 space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Kelola Akun &amp; Role</h3>
            <p className="text-xs text-slate-500">
              Tambah akun baru, ubah role, reset password, atau hapus akun.
            </p>
          </div>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          {users.length} akun
        </span>
      </div>

      {msg && (
        <div
          className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-medium border ${
            msg.type === 'ok'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : 'bg-rose-50 text-rose-700 border-rose-200'
          }`}
        >
          {msg.type === 'ok' ? (
            <CheckCircle2 className="w-4 h-4 shrink-0" />
          ) : (
            <AlertCircle className="w-4 h-4 shrink-0" />
          )}
          <span>{msg.text}</span>
        </div>
      )}

      <form
        onSubmit={handleCreate}
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200"
      >
        <input
          value={form.full_name}
          onChange={(e) => setForm({ ...form, full_name: e.target.value })}
          placeholder="Nama Lengkap"
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
        />
        <input
          type="email"
          value={form.email}
          onChange={(e) => setForm({ ...form, email: e.target.value })}
          placeholder="Email"
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
        />
        <input
          type="password"
          value={form.password}
          onChange={(e) => setForm({ ...form, password: e.target.value })}
          placeholder="Password (min. 6)"
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
        />
        <select
          value={form.role}
          onChange={(e) => setForm({ ...form, role: e.target.value as UserRole })}
          className="px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold focus:ring-2 focus:ring-teal-500 focus:outline-none"
        >
          <option value="asesor">Asesor</option>
          <option value="verifikator">Verifikator</option>
          <option value="super_admin">Super Admin</option>
        </select>
        <button
          type="submit"
          disabled={busyId === 'create'}
          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white text-xs font-semibold transition"
        >
          {busyId === 'create' ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <UserPlus className="w-3.5 h-3.5" />
          )}
          Tambah Akun
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold">Nama</th>
              <th className="px-4 py-3 font-semibold">Email</th>
              <th className="px-4 py-3 font-semibold">Role</th>
              <th className="px-4 py-3 font-semibold text-right">Aksi</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  Memuat daftar akun...
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-slate-500">
                  Belum ada data akun.
                </td>
              </tr>
            ) : (
              users.map((u) => {
                const isSelf = u.id === currentUserId;
                return (
                  <tr key={u.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-semibold text-slate-900">
                      {u.full_name}
                      {isSelf && (
                        <span className="ml-2 px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 text-[10px] font-bold">
                          Anda
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-600">{u.email}</td>
                    <td className="px-4 py-3">
                      <select
                        value={u.role}
                        disabled={busyId === u.id || isSelf}
                        onChange={(e) =>
                          void handleRoleChange(u.id, e.target.value as UserRole)
                        }
                        className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-[11px] font-semibold disabled:opacity-60"
                      >
                        <option value="asesor">asesor</option>
                        <option value="verifikator">verifikator</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busyId === u.id}
                          onClick={() => void handleResetPassword(u)}
                          title="Reset Password"
                          className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                        >
                          <KeyRound className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={busyId === u.id || isSelf}
                          onClick={() => void handleDelete(u)}
                          title="Hapus Akun"
                          className="p-1.5 rounded-lg border border-rose-200 bg-white text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

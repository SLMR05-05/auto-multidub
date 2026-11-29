'use client';

import React, { useEffect, useState } from 'react';
import { Users, Shield, History, Plus, Lock, CheckCircle, Ban } from 'lucide-react';
import { AppUser } from '@/types';
import { listCmsUsers, createCmsUser, setCmsUserActive, resetCmsUserPassword } from '@/services/cmsUsers';
import { listCmsAuditLogs, type AuditLogEntry } from '@/services/cmsAudit';

export default function CmsUsersAuditPage() {
  const [users, setUsers] = useState<AppUser[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [newEmail, setNewEmail] = useState('');
  const [newName, setNewName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AppUser['role']>('EDITOR');
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [createError, setCreateError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      const [u, a] = await Promise.all([
        listCmsUsers({ search: search || undefined }),
        listCmsAuditLogs({ page: 0, size: 30 }),
      ]);
      setUsers(u);
      setAuditLogs(a.content);
    } catch {
      setError('Không tải được dữ liệu từ Backend.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [search]);

  return (
    <div className="space-y-6 max-w-5xl">
      {/* Header */}
      <div>
        <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <Users className="w-5 h-5 text-emerald-600" />
          Quản trị Tài khoản Nhân sự & Nhật ký Kiểm toán (FR-CMS-02, FR-CMS-20)
        </h1>
        <p className="text-xs text-slate-500 mt-0.5">
          Phân quyền RBAC (Admin, Editor, Analyst) và theo dõi nhật ký bất biến Audit Log
        </p>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {notice && <p role="status" className="text-sm text-emerald-700">{notice}</p>}
      {loading && <p role="status">Đang tải người dùng…</p>}

      {/* Grid: Left = Users list, Right = Immutable Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* User RBAC Management */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 gap-2 flex-wrap">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              Danh sách người dùng ({users.length})
            </h2>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm email/tên..."
              className="rounded border px-2 py-1 text-xs" />
            <button
              onClick={() => setShowCreate(true)}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 text-white font-semibold text-xs hover:bg-emerald-700"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm User
            </button>
          </div>

          <div className="space-y-2.5">
            {users.map((u) => (
              <div
                key={u.id}
                className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-100"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-bold text-xs text-slate-900">{u.fullName}</p>
                    <span
                      className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                        u.role === 'ADMIN'
                          ? 'bg-purple-100 text-purple-700'
                          : u.role === 'EDITOR'
                          ? 'bg-blue-100 text-blue-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {u.role}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5">{u.email}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button onClick={async () => { try { setError(''); setNotice(''); await setCmsUserActive(u.id, !u.isActive); await load(); } catch (e) { setError(e instanceof Error ? e.message : 'Lỗi'); } }}
                    className="text-[11px] px-2 py-1 rounded border">
                    {u.isActive ? 'Khóa' : 'Mở khóa'}
                  </button>
                  <button onClick={async () => {
                    const pw = prompt('Mật khẩu mới:'); if (!pw) return;
                    try { setError(''); await resetCmsUserPassword(u.id, pw); setNotice(`Đã reset mật khẩu cho ${u.email}`); } catch (e) { setError(e instanceof Error ? e.message : 'Lỗi'); }
                  }} className="text-[11px] px-2 py-1 rounded border">Reset MK</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Immutable Audit Log */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
              <History className="w-4 h-4 text-emerald-600" />
              Nhật ký kiểm toán (Audit Log)
            </h2>
            <span className="text-[10px] text-red-600 bg-red-50 border border-red-200 font-bold px-2 py-0.5 rounded-full">
              Bất biến (Cấm sửa / xóa)
            </span>
          </div>

          <div className="space-y-2.5">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-800">{log.actor ?? 'system'}</span>
                  <span className="text-[10px] text-slate-400">{new Date(log.createdAt).toLocaleString()}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="font-mono font-bold text-[10px] text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                    {log.action}
                  </span>
                  <span className="text-slate-600">{log.entityType}#{log.entityId}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {showCreate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            try {
              await createCmsUser({ email: newEmail, password: newPassword, fullName: newName, role: newRole });
              setShowCreate(false);
              setNewEmail(''); setNewName(''); setNewPassword('');
              setCreateError('');
              await load();
            } catch (err) {
              setCreateError(err instanceof Error ? err.message : 'Tạo thất bại');
            } finally {
              setSaving(false);
            }
          }} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6">
            <h3 className="font-bold text-slate-900">Thêm người dùng</h3>
            <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Họ tên" className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} placeholder="Email" className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required type="password" minLength={8} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="Mật khẩu" className="w-full rounded-xl border px-3 py-2 text-sm" />
            <select value={newRole} onChange={(e) => setNewRole(e.target.value as any)} className="w-full rounded-xl border px-3 py-2 text-sm">
              <option value="ADMIN">ADMIN</option>
              <option value="EDITOR">EDITOR</option>
              <option value="ANALYST">ANALYST</option>
              <option value="USER">USER (du khách)</option>
            </select>
            {createError && <p role="alert" className="text-xs text-red-700">{createError}</p>}
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowCreate(false)} className="flex-1 rounded-xl border py-2 text-sm">Hủy</button>
              <button disabled={saving} className="flex-1 rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white">
                {saving ? 'Đang lưu…' : 'Tạo'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useState } from 'react';
import { Globe, Plus, Check, X, ShieldAlert, Sparkles } from 'lucide-react';
import type { Language } from '@/types';
import {
  listCmsLanguages, createCmsLanguage, toggleCmsLanguage, deleteCmsLanguage, reorderCmsLanguages,
} from '@/services/cmsLanguages';

export default function CmsLanguagesPage() {
  const [languages, setLanguages] = useState<Language[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showAddModal, setShowAddModal] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newNativeName, setNewNativeName] = useState('');
  const [newLocaleTts, setNewLocaleTts] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  async function load() {
    setLoading(true);
    setError('');
    try {
      setLanguages(await listCmsLanguages());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Không tải được ngôn ngữ.');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, []);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    if (!newCode || !newName) return;
    setSaving(true);
    try {
      await createCmsLanguage({
        code: newCode.trim(),
        name: newName.trim(),
        nativeName: newNativeName.trim() || newName.trim(),
        localeTts: newLocaleTts.trim() || `${newCode.trim()}-US`,
      });
      setNewCode(''); setNewName(''); setNewNativeName(''); setNewLocaleTts('');
      setShowAddModal(false);
      setFormError('');
      await load();
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Tạo ngôn ngữ thất bại');
    } finally {
      setSaving(false);
    }
  }

  async function handleToggle(lang: Language) {
    if (lang.isDefault) return;
    try {
      await toggleCmsLanguage(lang.id, !lang.isActive);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Cập nhật trạng thái thất bại');
    }
  }

  async function handleDelete(lang: Language) {
    if (lang.isDefault) return;
    if (!confirm(`Xóa ngôn ngữ ${lang.code}?`)) return;
    try {
      await deleteCmsLanguage(lang.id);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Xóa thất bại');
    }
  }

  async function move(lang: Language, direction: -1 | 1) {
    const idx = languages.findIndex((l) => l.id === lang.id);
    const targetIdx = idx + direction;
    if (targetIdx < 0 || targetIdx >= languages.length) return;
    const next = [...languages];
    [next[idx], next[targetIdx]] = [next[targetIdx], next[idx]];
    setLanguages(next);
    try {
      await reorderCmsLanguages(next.map((l) => l.id));
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Sắp xếp thất bại');
      await load();
    }
  }

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Globe className="w-5 h-5 text-emerald-600" />
            Quản lý Danh mục Ngôn ngữ Hệ thống
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Thay đổi được lưu vào backend và áp dụng cho sync/publish.
          </p>
        </div>
        <button onClick={() => { setFormError(''); setShowAddModal(true); }}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs shadow-sm active:scale-95 transition-all self-start">
          <Plus className="w-4 h-4" />
          Thêm ngôn ngữ mới
        </button>
      </div>

      <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-start gap-3 text-xs text-emerald-900">
        <Sparkles className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Cơ chế quản lý động:</span> Admin có thể Bật hoặc Tắt một ngôn ngữ. Khi Tắt, ngôn ngữ đó sẽ tự động ẩn khỏi giao diện chọn của du khách. <strong>Tiếng Việt (vi)</strong> là ngôn ngữ gốc bắt buộc và không thể bị tắt.
        </div>
      </div>

      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {loading && <p role="status">Đang tải ngôn ngữ…</p>}

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase font-semibold border-b border-slate-200">
            <tr>
              <th className="py-3 px-4">Thứ tự</th>
              <th className="py-3 px-4">Mã ISO</th>
              <th className="py-3 px-4">Tên bản địa</th>
              <th className="py-3 px-4">Tên tiếng Anh</th>
              <th className="py-3 px-4">Mã Locale TTS</th>
              <th className="py-3 px-4">Trạng thái Bật/Tắt</th>
              <th className="py-3 px-4">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {languages.map((lang, idx) => (
              <tr key={lang.id} className="hover:bg-slate-50/70 transition-colors">
                <td className="py-3.5 px-4 font-mono text-slate-400">#{idx + 1}</td>
                <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{lang.code}</td>
                <td className="py-3.5 px-4 font-bold text-emerald-800">{lang.nativeName}</td>
                <td className="py-3.5 px-4 text-slate-600">{lang.name}</td>
                <td className="py-3.5 px-4 font-mono text-slate-500">{lang.localeTts}</td>
                <td className="py-3.5 px-4">
                  <button onClick={() => void handleToggle(lang)} disabled={lang.isDefault}
                    role="switch" aria-checked={lang.isActive} aria-label={`Bật ngôn ngữ ${lang.nativeName}`}
                    className={`w-10 h-6 flex items-center rounded-full p-1 transition-colors ${lang.isActive ? 'bg-emerald-600 justify-end' : 'bg-slate-300 justify-start'} ${lang.isDefault ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}>
                    <div className="w-4 h-4 rounded-full bg-white shadow-md"></div>
                  </button>
                  <span className={`ml-2 text-[11px] font-semibold ${lang.isActive ? 'text-emerald-700' : 'text-slate-400'}`}>
                    {lang.isActive ? 'Đang hoạt động' : 'Tạm ẩn'}
                  </span>
                </td>
                <td className="py-3.5 px-4 flex gap-1">
                  <button onClick={() => void move(lang, -1)} className="px-2 py-1 rounded border text-xs" aria-label="Lên">↑</button>
                  <button onClick={() => void move(lang, 1)} className="px-2 py-1 rounded border text-xs" aria-label="Xuống">↓</button>
                  {!lang.isDefault && (
                    <button onClick={() => void handleDelete(lang)} className="px-2 py-1 rounded border text-xs text-rose-600">Xóa</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <form onSubmit={handleCreate} className="w-full max-w-md space-y-3 rounded-2xl bg-white p-6">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Thêm ngôn ngữ</h3>
              <button type="button" onClick={() => setShowAddModal(false)}><X className="w-4 h-4" /></button>
            </div>
            <input required value={newCode} onChange={(e) => setNewCode(e.target.value)} placeholder="Mã (vi, en, fr...)" className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input required value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Tên tiếng Anh" className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input value={newNativeName} onChange={(e) => setNewNativeName(e.target.value)} placeholder="Tên bản địa" className="w-full rounded-xl border px-3 py-2 text-sm" />
            <input value={newLocaleTts} onChange={(e) => setNewLocaleTts(e.target.value)} placeholder="Locale TTS (vi-VN)" className="w-full rounded-xl border px-3 py-2 text-sm" />
            {formError && <p role="alert" className="text-xs text-red-700">{formError}</p>}
            <button disabled={saving} className="w-full rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white">
              {saving ? 'Đang lưu…' : 'Tạo'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
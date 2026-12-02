'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

export default function RegisterPage() {
  const router = useRouter();
  const { register, status } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await register(email, password, fullName);
      router.replace('/');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng ký thất bại');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
      <h2 className="text-lg font-bold text-slate-900">Đăng ký</h2>
      <p className="-mt-2 text-xs text-slate-500">Tạo tài khoản để lưu lịch sử nghe và địa điểm yêu thích.</p>
      {error && <p role="alert" aria-live="polite" className="text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        <label htmlFor="register-full-name" className="text-sm font-medium text-slate-700">Họ và tên</label>
        <input id="register-full-name" name="fullName" autoComplete="name" required value={fullName}
          onChange={(e) => setFullName(e.target.value)} placeholder="Họ và tên"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
      </div>
      <div className="space-y-2">
        <label htmlFor="register-email" className="text-sm font-medium text-slate-700">Email</label>
        <input id="register-email" type="email" name="email" autoComplete="email" spellCheck={false} required value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="Email"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
      </div>
      <div className="space-y-2">
        <label htmlFor="register-password" className="text-sm font-medium text-slate-700">Mật khẩu</label>
        <input id="register-password" type="password" name="password" autoComplete="new-password" required minLength={8} value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder="Mật khẩu (≥8 ký tự)"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
      </div>
      <button disabled={status === 'loading'} className="min-h-[44px] w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60">
        {status === 'loading' ? 'Đang xử lý…' : 'Tạo tài khoản'}
      </button>
      <p className="mt-4 text-center text-xs text-slate-500">
        Đã có tài khoản? <a href="/login" className="font-semibold text-emerald-700 underline underline-offset-2">Đăng nhập</a>
      </p>
    </form>
  );
}
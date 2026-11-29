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
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm border">
      <h2 className="text-lg font-bold text-slate-900">Đăng ký</h2>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <input required value={fullName} onChange={(e) => setFullName(e.target.value)}
        placeholder="Họ và tên" className="w-full rounded-xl border px-3 py-2 text-sm" />
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
        placeholder="Email" className="w-full rounded-xl border px-3 py-2 text-sm" />
      <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
        placeholder="Mật khẩu (≥8 ký tự)" className="w-full rounded-xl border px-3 py-2 text-sm" />
      <button disabled={status === 'loading'} className="w-full rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white">
        {status === 'loading' ? 'Đang xử lý…' : 'Tạo tài khoản'}
      </button>
      <p className="text-xs text-slate-500 text-center">
        Đã có tài khoản? <a href="/login" className="text-emerald-600 underline">Đăng nhập</a>
      </p>
    </form>
  );
}
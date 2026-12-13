'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

export default function RegisterPage() {
  const t = useVisitorTranslation();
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
    } catch {
      setError("Đăng ký thất bại");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm border">
      <h2 className="text-lg font-bold text-slate-900">{t("Đăng ký")}</h2>
      {error && <p className="text-sm text-red-600">{t.known(error)}</p>}
      <input required value={fullName} onChange={(e) => setFullName(e.target.value)}
        placeholder={t("Họ và tên")} className="w-full rounded-xl border px-3 py-2 text-sm" />
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
        placeholder={t("Email")} className="w-full rounded-xl border px-3 py-2 text-sm" />
      <input type="password" required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)}
        placeholder={t("Mật khẩu (≥8 ký tự)")} className="w-full rounded-xl border px-3 py-2 text-sm" />
      <button disabled={status === 'loading'} className="w-full rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white">
        {status === 'loading' ? t("Đang xử lý…") : t("Tạo tài khoản")}
      </button>
      <p className="text-xs text-slate-500 text-center">
        {t("Đã có tài khoản?")} <a href="/login" className="text-emerald-600 underline">{t("Đăng nhập")}</a>
      </p>
    </form>
  );
}
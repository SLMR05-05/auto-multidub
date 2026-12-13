'use client';

import { useVisitorTranslation } from '@/hooks/useVisitorTranslation';
import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

function LoginForm() {
  const t = useVisitorTranslation();
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get('callbackUrl') || '/';
  const { login, status } = useAuthStore();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    try {
      await login(email, password);
      router.replace(callbackUrl);
    } catch {
      setError("Đăng nhập thất bại");
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-2xl bg-white p-6 shadow-sm border">
      <h2 className="text-lg font-bold text-slate-900">{t("Đăng nhập")}</h2>
      {error && <p className="text-sm text-red-600">{t.known(error)}</p>}
      <input type="email" required value={email} onChange={(e) => setEmail(e.target.value)}
        placeholder={t("Email")} className="w-full rounded-xl border px-3 py-2 text-sm" />
      <input type="password" required value={password} onChange={(e) => setPassword(e.target.value)}
        placeholder={t("Mật khẩu")} className="w-full rounded-xl border px-3 py-2 text-sm" />
      <button disabled={status === 'loading'} className="w-full rounded-xl bg-emerald-600 py-2 text-sm font-semibold text-white">
        {status === 'loading' ? t("Đang xử lý…") : t("Đăng nhập")}
      </button>
      <div className="flex gap-2">
        <button type="button" onClick={async () => {
          const token = prompt(t('Mã đăng nhập {0}', 'Google')); if (token) { try { await useAuthStore.getState().loginWithGoogle(token); router.replace(callbackUrl); } catch { setError("Lỗi"); } }
        }} className="flex-1 rounded-xl border py-2 text-xs font-semibold">Google</button>
        <button type="button" onClick={async () => {
          const token = prompt(t('Mã đăng nhập {0}', 'Apple')); if (token) { try { await useAuthStore.getState().loginWithApple(token); router.replace(callbackUrl); } catch { setError("Lỗi"); } }
        }} className="flex-1 rounded-xl border py-2 text-xs font-semibold">Apple</button>
        <button type="button" onClick={async () => {
          const token = prompt(t('Mã đăng nhập {0}', 'Facebook')); if (token) { try { await useAuthStore.getState().loginWithFacebook(token); router.replace(callbackUrl); } catch { setError("Lỗi"); } }
        }} className="flex-1 rounded-xl border py-2 text-xs font-semibold">Facebook</button>
      </div>
      <p className="text-xs text-slate-500 text-center">
        {t("Chưa có tài khoản?")} <a href="/register" className="text-emerald-600 underline">{t("Đăng ký")}</a>
      </p>
    </form>
  );
}

export default function LoginPage() {
  const t = useVisitorTranslation();
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">{t("Đang tải…")}</p>}>
      <LoginForm />
    </Suspense>
  );
}
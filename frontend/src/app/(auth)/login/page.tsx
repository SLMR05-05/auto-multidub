'use client';

import { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';

function LoginForm() {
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
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Đăng nhập thất bại');
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
      <h2 className="text-lg font-bold text-slate-900">Đăng nhập</h2>
      <p className="-mt-2 text-xs text-slate-500">Tiếp tục hành trình khám phá Quận 4.</p>
      {error && <p role="alert" aria-live="polite" className="text-sm text-red-600">{error}</p>}
      <div className="space-y-2">
        <label htmlFor="login-email" className="text-sm font-medium text-slate-700">Email</label>
        <input id="login-email" type="email" name="email" autoComplete="email" required value={email}
          onChange={(e) => setEmail(e.target.value)} placeholder="Email"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
      </div>
      <div className="space-y-2">
        <label htmlFor="login-password" className="text-sm font-medium text-slate-700">Mật khẩu</label>
        <input id="login-password" type="password" name="password" autoComplete="current-password" required value={password}
          onChange={(e) => setPassword(e.target.value)} placeholder="Mật khẩu"
          className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm transition-colors placeholder:text-slate-400 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20" />
      </div>
      <button disabled={status === 'loading'} className="min-h-[44px] w-full rounded-xl bg-emerald-700 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-800 disabled:opacity-60">
        {status === 'loading' ? 'Đang xử lý…' : 'Đăng nhập'}
      </button>
      <button type="button" aria-label="Đăng nhập bằng Google" onClick={async () => {
        const t = prompt('Google ID token:'); if (t) { try { await useAuthStore.getState().loginWithGoogle(t); router.replace(callbackUrl); } catch (e) { setError(e instanceof Error ? e.message : 'Lỗi'); } }
      }} className="mt-3 min-h-[44px] w-full rounded-xl border border-slate-300 py-2.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50">Google</button>
      <p className="mt-4 text-center text-xs text-slate-500">
        Chưa có tài khoản? <a href="/register" className="font-semibold text-emerald-700 underline underline-offset-2">Đăng ký</a>
      </p>
    </form>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<p className="text-sm text-slate-500">Đang tải…</p>}>
      <LoginForm />
    </Suspense>
  );
}
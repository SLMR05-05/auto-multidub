'use client';

import { useState, Suspense } from 'react';
import Link from 'next/link';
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
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900">Đăng nhập</h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Tùy chọn — dùng để đồng bộ lịch sử nghe và địa điểm yêu thích.
        </p>
      </div>

      {error && (
        <p role="alert" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="login-email" className="field-label">Email</label>
        <input
          id="login-email"
          type="email"
          name="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ban@example.com"
          className="field"
        />
      </div>

      <div>
        <label htmlFor="login-password" className="field-label">Mật khẩu</label>
        <input
          id="login-password"
          type="password"
          name="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Mật khẩu"
          className="field"
        />
      </div>

      <button disabled={status === 'loading'} className="btn-primary w-full">
        {status === 'loading' ? 'Đang xử lý…' : 'Đăng nhập'}
      </button>

      <p className="pt-1 text-center text-xs text-slate-500">
        Chưa có tài khoản?{' '}
        <Link href="/register" className="font-semibold text-emerald-800 underline underline-offset-2">
          Đăng ký
        </Link>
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

'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useAuthStore } from '@/stores/authStore';
import { useVisitorI18n } from '@/hooks/useVisitorI18n';

export default function RegisterPage() {
  const router = useRouter();
  const { t } = useVisitorI18n();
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
      setError(err instanceof Error ? err.message : t('authRegisterFail'));
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4" autoComplete="on">
      <div>
        <h1 className="font-display text-2xl font-semibold text-slate-900">{t('authRegisterTitle')}</h1>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          {t('authRegisterDesc')}
        </p>
      </div>

      {error && (
        <p role="alert" aria-live="polite" className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-700">
          {error}
        </p>
      )}

      <div>
        <label htmlFor="register-full-name" className="field-label">{t('authFullName')}</label>
        <input
          id="register-full-name"
          name="fullName"
          autoComplete="name"
          required
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder={t('authNamePlaceholder')}
          className="field"
        />
      </div>

      <div>
        <label htmlFor="register-email" className="field-label">{t('authEmail')}</label>
        <input
          id="register-email"
          type="email"
          name="email"
          autoComplete="email"
          spellCheck={false}
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ban@example.com"
          className="field"
        />
      </div>

      <div>
        <label htmlFor="register-password" className="field-label">{t('authPassword')}</label>
        <input
          id="register-password"
          type="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder={t('authPasswordPlaceholder')}
          className="field"
        />
      </div>

      <button disabled={status === 'loading'} className="btn-primary w-full">
        {status === 'loading' ? t('authProcessing') : t('authRegisterTitle')}
      </button>

      <p className="pt-1 text-center text-xs text-slate-500">
        {t('authHasAccount')}{' '}
        <Link href="/login" className="font-semibold text-emerald-800 underline underline-offset-2">
          {t('authLogin')}
        </Link>
      </p>
    </form>
  );
}

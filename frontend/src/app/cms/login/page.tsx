'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ApiError } from '@/services/api';
import { clearCmsSession, loginCms } from '@/services/cms';
import { Lock, Mail, ShieldAlert, ArrowRight, Compass, ShieldCheck, ArrowLeft } from 'lucide-react';

export default function CmsLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [pending, setPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleLogin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setErrorMsg('');
    try {
      clearCmsSession();
      const role = await loginCms(email, password);
      if (role) {
        router.replace(role === 'EDITOR' ? '/cms/poi' : '/cms/dashboard');
      } else {
        setErrorMsg('Tài khoản này không có quyền truy cập CMS.');
      }
    } catch (error) {
      const status = error instanceof ApiError ? error.status : undefined;
      if (status === 423) setErrorMsg('Tài khoản đang bị khóa tạm thời.');
      else if (status === 401 || status === 403) setErrorMsg('Không thể đăng nhập bằng thông tin đã nhập.');
      else setErrorMsg('Không kết nối được dịch vụ đăng nhập. Vui lòng thử lại.');
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="grid min-h-screen bg-[#f7f4ec] lg:grid-cols-[1.05fr_1fr]">
      <aside className="visitor-hero relative hidden overflow-hidden p-10 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-28 -top-24 h-80 w-80 rounded-full border border-white/10" aria-hidden="true" />
        <div className="absolute -bottom-28 -left-20 h-96 w-96 rounded-full border border-white/10" aria-hidden="true" />
        <Link href="/" className="relative flex items-center gap-2.5">
          <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-500 text-[#0d1f1a]">
            <Compass className="h-5 w-5" aria-hidden="true" />
          </span>
          <span>
            <span className="block text-base font-extrabold tracking-tight">Auto-Narration</span>
            <span className="block text-[11px] uppercase tracking-[0.16em] text-emerald-300">CMS Portal · Quận 4</span>
          </span>
        </Link>

        <div className="relative max-w-md">
          <p className="text-[12px] font-bold uppercase tracking-[0.18em] text-emerald-300">Khu vực quản trị</p>
          <h1 className="mt-3 font-display text-[2.5rem] font-semibold leading-[1.1]">
            Biên tập nội dung, xuất bản và vận hành cẩm nang số.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/60">
            Quản lý POI, bản dịch, audio, tour và mã QR hiện trường trong một không gian làm việc thống nhất.
          </p>
        </div>

        <p className="relative flex items-center gap-2 text-xs text-white/55">
          <ShieldCheck className="h-4 w-4 text-emerald-300" aria-hidden="true" />
          Phiên đăng nhập CMS dùng JWT, phân quyền theo vai trò và tự hết hạn.
        </p>
      </aside>

      <main className="flex items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          <Link href="/" className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition-colors hover:text-emerald-800 lg:hidden">
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Về trang du khách
          </Link>

          <div className="mb-6">
            <p className="eyebrow">Đăng nhập quản trị</p>
            <h2 className="mt-2 font-display text-3xl font-semibold text-slate-900">Chào mừng trở lại</h2>
            <p className="mt-1.5 text-sm text-slate-500">Hệ thống thuyết minh tự động &amp; trợ lý du lịch Voice AI.</p>
          </div>

          {errorMsg && (
            <div className="mb-5 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-700" role="alert">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleLogin} className="surface-card space-y-4 p-6 md:p-7">
            <div>
              <label htmlFor="cms-email" className="field-label">Email quản trị viên</label>
              <div className="relative">
                <Mail aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="cms-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="field pl-9"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cms-password" className="field-label">Mật khẩu</label>
              <div className="relative">
                <Lock aria-hidden="true" className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="cms-password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="field pl-9"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="btn-primary mt-2 w-full"
            >
              {pending ? 'Đang đăng nhập…' : 'Đăng nhập hệ thống'}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>

            <p className="flex items-center justify-center gap-1.5 text-[12px] text-slate-500">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" aria-hidden="true" />
              Bảo mật BCrypt/JWT · phân quyền RBAC
            </p>
          </form>
        </div>
      </main>
    </div>
  );
}

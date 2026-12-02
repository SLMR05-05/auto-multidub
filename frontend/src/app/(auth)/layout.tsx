import type { ReactNode } from 'react';
import { Compass } from 'lucide-react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-[100dvh] flex-col overflow-hidden bg-slate-50">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-gradient-to-b from-emerald-100/80 via-slate-50 to-transparent"
      />
      <main className="relative flex flex-1 items-center justify-center px-4 py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 text-center">
            <div className="mx-auto mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-600/25">
              <Compass className="h-7 w-7" aria-hidden="true" />
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">Auto-Narration</h1>
            <p className="mt-1 text-sm text-slate-500">Hướng dẫn viên cá nhân bỏ túi</p>
            <p className="mt-2 text-xs text-slate-500">Quận 4 · Thuyết minh đa ngôn ngữ theo GPS và QR</p>
          </div>
          <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:p-7">
            {children}
          </section>
        </div>
      </main>
    </div>
  );
}

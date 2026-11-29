import type { ReactNode } from 'react';

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-extrabold text-slate-900">Auto-Narration</h1>
          <p className="text-sm text-slate-500">Hướng dẫn viên cá nhân bỏ túi</p>
        </div>
        {children}
      </div>
    </div>
  );
}
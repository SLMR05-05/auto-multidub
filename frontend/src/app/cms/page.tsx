'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { CMS_HOME, readCmsSession } from '@/services/cms';

export default function CmsIndexPage() {
  const router = useRouter();

  useEffect(() => {
    const session = readCmsSession();
    router.replace(session ? CMS_HOME[session.role] : '/cms/login');
  }, [router]);

  return <p role="status" className="p-6">Đang chuyển hướng…</p>;
}

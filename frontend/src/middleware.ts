import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const PUBLIC_PATHS = [
  '/login',
  '/register',
  '/cms/login',
  '/forgot-password',
  '/reset-password',
  '/q',
  '/api',
  '/_next',
  '/favicon.ico',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
  if (isPublic) return NextResponse.next();

  const hasSession = request.cookies.has('refresh_token');
  if (hasSession) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = pathname.startsWith('/cms') ? '/cms/login' : '/login';
  url.searchParams.set('callbackUrl', pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
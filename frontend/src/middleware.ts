import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

const VISITOR_AUTH_PATHS = ['/login', '/register', '/forgot-password', '/reset-password'];

// Guests may browse every visitor page. Only the profile area is gated,
// because it stores account-bound data (profile info, linked accounts,
// synced favorites and listening/tour history) that requires a login.
const LOGIN_REQUIRED_PREFIXES = ['/profile'];

function isPathUnder(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

function safeCallbackUrl(value: string | null) {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : '/';
}

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const hasSession = request.cookies.has('refresh_token');

  // CMS: everything except the CMS login page requires a session cookie.
  if (pathname.startsWith('/cms')) {
    if (pathname === '/cms/login' || hasSession) return NextResponse.next();

    const url = request.nextUrl.clone();
    url.pathname = '/cms/login';
    url.search = '';
    url.searchParams.set('callbackUrl', pathname);
    return NextResponse.redirect(url);
  }

  // Visitor auth pages are public; signed-in visitors bounce to their destination.
  if (VISITOR_AUTH_PATHS.some((path) => isPathUnder(pathname, path))) {
    if (!hasSession) return NextResponse.next();

    const url = request.nextUrl.clone();
    const callback = safeCallbackUrl(request.nextUrl.searchParams.get('callbackUrl'));
    url.pathname = callback;
    url.search = '';
    return NextResponse.redirect(url);
  }

  // Guest browsing: allowed everywhere except account-bound pages.
  if (hasSession || !LOGIN_REQUIRED_PREFIXES.some((path) => isPathUnder(pathname, path))) {
    return NextResponse.next();
  }

  const url = request.nextUrl.clone();
  url.pathname = '/login';
  url.search = '';
  url.searchParams.set('callbackUrl', `${pathname}${request.nextUrl.search}`);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: [
    '/((?!api/|_next/static|_next/image|favicon.ico|manifest.json|sw.js|robots.txt|sitemap.xml|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|mp3|wav|m4a|woff2?)$).*)',
  ],
};

import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Visitors browse the guide anonymously. Only the CMS is gated.
 */
export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!pathname.startsWith('/cms') || pathname === '/cms/login') {
    return NextResponse.next();
  }

  if (request.cookies.has('refresh_token')) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = '/cms/login';
  url.searchParams.set('callbackUrl', pathname);
  return NextResponse.redirect(url);
}

export const config = {
  matcher: ['/cms/:path*'],
};

import { getToken } from 'next-auth/jwt';
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { legacyRedirect } from '@/lib/legacy-routes';

export async function middleware(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const legacy = legacyRedirect(pathname, searchParams);
  if (legacy) return NextResponse.redirect(new URL(legacy, request.url), 308);

  const isSeller = pathname === '/seller' || pathname.startsWith('/seller/');
  if (!isSeller && !pathname.startsWith('/admin')) {
    return NextResponse.next();
  }
  if (process.env.NEXT_PUBLIC_SALES_MANAGEMENT_DATA_SOURCE !== 'api'
    && /^\/seller\/staff\/invite\/[^/]+\/?$/.test(pathname)) {
    return NextResponse.next();
  }

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (!token || (isSeller && (typeof token.id !== 'string' || !token.id.trim()))) {
    const loginUrl = new URL('/login', request.url);
    if (isSeller) {
      loginUrl.searchParams.set('callbackUrl', `${pathname}${request.nextUrl.search}`);
    }
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*', '/seller/:path*', '/sales-management/:path*', '/QRshop/:path*'],
};

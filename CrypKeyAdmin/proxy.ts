import type { NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Check for admin_authenticated cookie
  const cookie = request.cookies.get('admin_authenticated');
  const isAuthenticated = cookie?.value === 'true';

  // Protect /dashboard and /api/admin/* (except /api/admin/login)
  const isDashboardPath = pathname.startsWith('/dashboard');
  const isAdminApiPath = pathname.startsWith('/api/admin');
  const isLoginPath = pathname === '/api/admin/login';

  if ((isDashboardPath || (isAdminApiPath && !isLoginPath)) && !isAuthenticated) {
    // If it's an API request, return 401 Unauthorized
    if (isAdminApiPath) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // If it's a page request, redirect to /login
    const url = request.nextUrl.clone();
    url.pathname = '/login';
    return NextResponse.redirect(url);
  }

  // redirect logged-in users away from /login
  if (pathname === '/login' && isAuthenticated) {
    const url = request.nextUrl.clone();
    url.pathname = '/dashboard';
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

// Keep matcher to limit which routes run this proxy
export const config = {
  matcher: ['/dashboard/:path*', '/api/admin/:path*', '/login'],
};

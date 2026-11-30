import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { verifyAdminJwt } from '@/lib/admin-jwt';

const USER_PATHS = ['/dashboard', '/topup-auto', '/topup-manual', '/mutasi-auto', '/mutasi-manual', '/ewallet', '/pulsa', '/data', '/listrik', '/game'];

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // ---- Admin: sesi JWT terpisah dari sesi user ----
  if (pathname.startsWith('/admin')) {
    if (pathname.startsWith('/admin/login')) return NextResponse.next();
    const tok = req.cookies.get('admin_session')?.value;
    const claims = tok ? await verifyAdminJwt(tok) : null;
    if (!claims || claims.stage !== 'admin') return NextResponse.redirect(new URL('/admin/login', req.url));
    return NextResponse.next();
  }

  // ---- User: refresh sesi Supabase + guard ----
  let res = NextResponse.next({ request: req });
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    cookies: {
      getAll: () => req.cookies.getAll(),
      setAll(list: { name: string; value: string; options?: any }[]) {
        list.forEach(({ name, value }) => req.cookies.set(name, value));
        res = NextResponse.next({ request: req });
        list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
      },
    },
  });
  const { data: { user } } = await supabase.auth.getUser();

  const isUserPath = USER_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'));
  if (isUserPath && !user) return NextResponse.redirect(new URL('/login', req.url));
  if ((pathname === '/login' || pathname === '/register') && user) return NextResponse.redirect(new URL('/dashboard', req.url));
  return res;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|api/).*)'],
};

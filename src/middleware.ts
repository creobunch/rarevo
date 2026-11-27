import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient, type CookieOptions } from '@supabase/ssr'
import { securityHeaders } from '@/lib/security/headers'

const ADMIN_ROLES = ['admin', 'super_admin']

/** Baseline hardening headers applied to every response. */
function applySecurityHeaders(response: NextResponse, isApi = false): NextResponse {
  for (const [name, value] of Object.entries(securityHeaders({ isApi }))) {
    response.headers.set(name, value)
  }
  return response
}

function isProtectedApi(pathname: string): boolean {
  return pathname.startsWith('/api/admin')
}

/** Routes that require any signed-in customer (not necessarily an admin). */
function isCustomerApi(pathname: string): boolean {
  return pathname.startsWith('/api/account')
}

function isProtectedAdminPage(pathname: string): boolean {
  return pathname.startsWith('/admin')
}

interface SessionIdentity {
  id: string
  /** Loaded lazily: only admin routes need the role. */
  role: () => Promise<string | null>
}

/**
 * The signed-in user for this request, from whichever backend holds accounts
 * (DB_PROVIDER). Supabase may also refresh its session cookies, which is why
 * it can replace the pass-through response.
 */
async function resolveIdentity(
  request: NextRequest,
  setResponse: (response: NextResponse) => void
): Promise<SessionIdentity | null> {
  if ((process.env.DB_PROVIDER || 'supabase').trim().toLowerCase() === 'mysql') {
    // Imported here so Supabase deployments never load the MySQL driver.
    const { SESSION_COOKIE, userIdForSessionToken } = await import('@/lib/auth/mysql-auth.provider')
    const { queryOne } = await import('@/lib/db/mysql')
    const id = await userIdForSessionToken(request.cookies.get(SESSION_COOKIE)?.value)
    if (!id) return null
    return {
      id,
      role: async () => (await queryOne<{ role: string }>('SELECT role FROM users WHERE id = ?', [id]))?.role ?? null,
    }
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
          const response = NextResponse.next({ request })
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options))
          setResponse(response)
        },
      },
    }
  )
  // Refreshes the session if expired - required for Server Components.
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return null
  return {
    id: user.id,
    role: async () => {
      const { data } = await supabase.from('users').select('role').eq('id', user.id).single()
      return data?.role ?? null
    },
  }
}

export async function middleware(request: NextRequest) {
  let passThrough = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const { pathname } = request.nextUrl
  const isApiRoute = pathname.startsWith('/api')

  try {
    const user = await resolveIdentity(request, (response) => { passThrough = response })

    // Admin route protection
    if (isProtectedAdminPage(pathname) || isProtectedApi(pathname)) {
      if (!user) {
        if (isProtectedApi(pathname)) {
          return applySecurityHeaders(
            NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
            true
          )
        }
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('redirectTo', pathname)
        return applySecurityHeaders(NextResponse.redirect(loginUrl))
      }

      // Server-side role authorization
      const role = await user.role()
      if (!role || !ADMIN_ROLES.includes(role)) {
        if (isProtectedApi(pathname)) {
          return applySecurityHeaders(
            NextResponse.json({ error: 'Forbidden' }, { status: 403 }),
            true
          )
        }
        return applySecurityHeaders(NextResponse.redirect(new URL('/', request.url)))
      }
    }

    // Customer API protection. The route handlers guard themselves with
    // requireUser(); this simply avoids paying for the handler at all.
    if (isCustomerApi(pathname) && !user) {
      return applySecurityHeaders(
        NextResponse.json({ error: 'Unauthorized' }, { status: 401 }),
        true
      )
    }

    // Account route protection
    if (pathname.startsWith('/account')) {
      if (!user) {
        const loginUrl = new URL('/login', request.url)
        loginUrl.searchParams.set('redirectTo', pathname)
        return applySecurityHeaders(NextResponse.redirect(loginUrl))
      }
    }

    // A signed-in customer landing on sign-in or sign-up belongs in their
    // account, not on a form they no longer need.
    if (user && (pathname === '/login' || pathname === '/register')) {
      return applySecurityHeaders(NextResponse.redirect(new URL('/account', request.url)))
    }
  } catch (error) {
    // Never leak internal error detail (message/stack) to the client, and never
    // fail open on a protected route.
    console.error('[Middleware Error]', error)

    if (isProtectedApi(pathname) || isCustomerApi(pathname)) {
      return applySecurityHeaders(
        NextResponse.json({ error: 'Service unavailable' }, { status: 503 }),
        true
      )
    }
    if (isProtectedAdminPage(pathname) || pathname.startsWith('/account')) {
      return applySecurityHeaders(NextResponse.redirect(new URL('/login', request.url)))
    }
    // Public pages stay reachable if the auth service is briefly unavailable.
  }

  return applySecurityHeaders(passThrough, isApiRoute)
}

export const config = {
  // Node.js runtime: MySQL sessions need a database connection, which the Edge
  // runtime can't open.
  runtime: 'nodejs',
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     *
     * Feed and sitemap routes are excluded too: they are public, cached, and
     * gain nothing from a session lookup on every crawler request.
     */
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|feeds/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

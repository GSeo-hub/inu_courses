import { NextResponse, type NextRequest } from 'next/server'
import { createServerClient } from '@supabase/ssr'
import { jwtVerify } from 'jose'

const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || 'default-admin-session-secret-key-at-least-32-chars!'
const secretKey = new TextEncoder().encode(ADMIN_SESSION_SECRET)

export async function middleware(request: NextRequest) {
  let response = NextResponse.next({
    request: {
      headers: request.headers,
    },
  })

  const { pathname } = request.nextUrl

  // 1. 관리자 보호 대상 경로 검사
  // /admin, /api/admin/* (단, /api/admin/login 은 제외)
  const isAdminPage = pathname === '/admin' || pathname.startsWith('/admin/')
  const isAdminApi =
    pathname.startsWith('/api/admin/') && pathname !== '/api/admin/login'

  if (isAdminPage || isAdminApi) {
    const adminSessionToken = request.cookies.get('admin_session')?.value
    let isValidAdmin = false

    if (adminSessionToken) {
      try {
        const { payload } = await jwtVerify(adminSessionToken, secretKey, {
          algorithms: ['HS256'],
        })
        if (payload.role === 'admin') {
          isValidAdmin = true
        }
      } catch (err) {
        isValidAdmin = false
      }
    }

    if (!isValidAdmin) {
      // API 요청은 401 JSON 반환
      if (isAdminApi) {
        return NextResponse.json(
          { error: '관리자 권한이 필요합니다.' },
          { status: 401 }
        )
      }
      // 관리자 페이지 요청은 메인(/)으로 리다이렉트
      const redirectUrl = request.nextUrl.clone()
      redirectUrl.pathname = '/'
      redirectUrl.search = ''
      return NextResponse.redirect(redirectUrl)
    }
  }

  // 2. Supabase 세션 갱신 미들웨어 로직
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY

  if (supabaseUrl && supabaseKey) {
    const supabase = createServerClient(supabaseUrl, supabaseKey, {
      cookies: {
        getAll() {
          return request.cookies.getAll()
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          )
          response = NextResponse.next({
            request,
          })
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          )
        },
      },
    })

    // auth.getUser()를 호출하여 토큰 갱신
    await supabase.auth.getUser()
  }

  return response
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - public asset images (.svg, .png, .jpg, etc)
     */
    '/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}

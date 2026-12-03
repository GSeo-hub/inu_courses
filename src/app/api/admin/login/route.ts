import { NextResponse } from 'next/server'
import crypto from 'crypto'
import { createAdminSessionToken, ADMIN_COOKIE_NAME, ADMIN_SESSION_DURATION } from '@/lib/admin/session'

// IP별 실패 시도 관리 (메모리 기반)
interface LoginAttempt {
  count: number
  blockedUntil: number
}

const loginAttempts = new Map<string, LoginAttempt>()
const MAX_ATTEMPTS = 5
const BLOCK_DURATION_MS = 10 * 60 * 1000 // 10분

function getClientIp(request: Request): string {
  const forwardedFor = request.headers.get('x-forwarded-for')
  if (forwardedFor) {
    return forwardedFor.split(',')[0].trim()
  }
  const realIp = request.headers.get('x-real-ip')
  if (realIp) {
    return realIp.trim()
  }
  return '127.0.0.1'
}

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request)
    const now = Date.now()

    // 1. 같은 IP에서 5회 연속 실패 시 10분간 차단 및 남은 시간 안내
    const attempt = loginAttempts.get(ip)
    if (attempt && attempt.blockedUntil > now) {
      const remainingMs = attempt.blockedUntil - now
      const remainingMinutes = Math.floor(remainingMs / (60 * 1000))
      const remainingSeconds = Math.ceil((remainingMs % (60 * 1000)) / 1000)
      const timeStr =
        remainingMinutes > 0
          ? `${remainingMinutes}분 ${remainingSeconds}초`
          : `${remainingSeconds}초`

      return NextResponse.json(
        {
          error: `연속된 로그인 실패로 차단되었습니다. 남은 시간: ${timeStr} 후에 다시 시도해주세요.`,
        },
        { status: 429 }
      )
    }

    const body = await request.json()
    const { password } = body

    if (!password || typeof password !== 'string') {
      return NextResponse.json(
        { error: '비밀번호를 입력해주세요.' },
        { status: 400 }
      )
    }

    const adminPassword = process.env.ADMIN_PASSWORD
    if (!adminPassword) {
      console.error('ADMIN_PASSWORD is not set in environment variables.')
      return NextResponse.json(
        { error: '서버 관리자 설정이 올바르지 않습니다.' },
        { status: 500 }
      )
    }

    // 2. crypto.timingSafeEqual을 이용한 타이밍 공격 방지 비교
    // 길이가 다르면 바로 false를 내지 않고 sha256 해시 버퍼로 맞춰 비교
    const passwordHash = crypto.createHash('sha256').update(password).digest()
    const adminPasswordHash = crypto.createHash('sha256').update(adminPassword).digest()

    const isMatch = crypto.timingSafeEqual(passwordHash, adminPasswordHash)

    if (!isMatch) {
      const currentAttempts = (attempt && attempt.blockedUntil <= now ? 0 : attempt?.count || 0) + 1
      const isBlocked = currentAttempts >= MAX_ATTEMPTS
      const blockedUntil = isBlocked ? now + BLOCK_DURATION_MS : 0

      loginAttempts.set(ip, {
        count: currentAttempts,
        blockedUntil,
      })

      if (isBlocked) {
        return NextResponse.json(
          {
            error: '비밀번호 5회 연속 실패로 10분간 로그인이 차단됩니다.',
          },
          { status: 429 }
        )
      }

      return NextResponse.json(
        {
          error: '비밀번호가 올바르지 않습니다.',
          remainingAttempts: MAX_ATTEMPTS - currentAttempts,
        },
        { status: 401 }
      )
    }

    // 3. 일치 시 차단 기록 초기화
    loginAttempts.delete(ip)

    // 4. ADMIN_SESSION_SECRET으로 서명한 토큰(jose) 생성
    const token = await createAdminSessionToken()

    const isProduction = process.env.NODE_ENV === 'production'

    const response = NextResponse.json({
      success: true,
      message: '관리자 인증에 성공하였습니다.',
    })

    // 5. 쿠키 발급 (httpOnly, sameSite=lax, path=/, 운영 환경 secure, 유효시간 2시간)
    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: token,
      httpOnly: true,
      secure: isProduction,
      sameSite: 'lax',
      path: '/',
      maxAge: ADMIN_SESSION_DURATION, // 7200초 (2시간)
    })

    return response
  } catch (error: any) {
    console.error('Admin login API error:', error)
    return NextResponse.json(
      { error: '로그인 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

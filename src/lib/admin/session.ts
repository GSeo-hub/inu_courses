import 'server-only'
import { cookies } from 'next/headers'
import { SignJWT, jwtVerify } from 'jose'

const ADMIN_SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET || 'default-admin-session-secret-key-at-least-32-chars!'
const secretKey = new TextEncoder().encode(ADMIN_SESSION_SECRET)

export const ADMIN_COOKIE_NAME = 'admin_session'
export const ADMIN_SESSION_DURATION = 2 * 60 * 60 // 2시간 (초 단위)

export interface AdminSessionPayload {
  role: 'admin'
  createdAt: number
  [key: string]: any
}

/**
 * jose를 사용한 관리자 세션 JWT 토큰 생성
 */
export async function createAdminSessionToken(): Promise<string> {
  return await new SignJWT({ role: 'admin', createdAt: Date.now() })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('2h')
    .sign(secretKey)
}

/**
 * 관리자 세션 토큰 검증
 */
export async function verifyAdminSessionToken(
  token: string
): Promise<AdminSessionPayload | null> {
  try {
    if (!token) return null
    const { payload } = await jwtVerify(token, secretKey, {
      algorithms: ['HS256'],
    })
    if (payload.role === 'admin') {
      return payload as unknown as AdminSessionPayload
    }
    return null
  } catch (error) {
    return null
  }
}

/**
 * 서버 컴포넌트 또는 서버 액션/API Route에서 관리자 권한 확인
 * 인증되지 않은 경우 null 반환 (또는 필요시 호출부에서 리다이렉트/예외 처리)
 */
export async function requireAdmin(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value

  if (!token) {
    return null
  }

  return await verifyAdminSessionToken(token)
}

import { NextResponse } from 'next/server'
import { ADMIN_COOKIE_NAME, requireAdmin } from '@/lib/admin/session'

export async function POST() {
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json(
      { error: '관리자 권한이 필요합니다.' },
      { status: 401 }
    )
  }

  const response = NextResponse.json({
    success: true,
    message: '관리자 로그아웃 되었습니다.',
  })

  // admin_session 쿠키 삭제
  response.cookies.delete(ADMIN_COOKIE_NAME)

  return response
}

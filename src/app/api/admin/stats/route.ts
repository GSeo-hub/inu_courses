import { NextResponse } from 'next/server'
import { requireAdmin } from '@/lib/admin/session'
import { createAdminClient } from '@/lib/supabase/admin'

export interface AdminStatsResponse {
  kpi: {
    total_users: number
    dau: number
    wau_7d: number
    today_cart_adds: number
    today_payment_count: number
    today_payment_amount: number
    blocked_users: number
  }
  daily_trend: Array<{
    date: string
    label: string
    active_users: number
    payment_count: number
  }>
  action_counts: Array<{
    action: string
    count: number
  }>
  hourly_activity: Array<{
    hour: number
    label: string
    count: number
  }>
  top_courses: Array<{
    course_id: number
    course_name: string
    professor: string
    category: string
    cart_add_count: number
    paid_count: number
    conversion_rate: number
  }>
  recent_activities: Array<{
    id: string
    user_id: string
    user_name: string
    user_email: string
    action: string
    target: string
    created_at: string
  }>
  kst_today?: string
}

export async function GET() {
  // 1. 관리자 세션 검증 (Next.js 프리렌더 시 cookies() bailout이 try/catch에 잡히지 않도록 분리)
  const admin = await requireAdmin()
  if (!admin) {
    return NextResponse.json(
      { error: '관리자 권한이 필요합니다.' },
      { status: 401 }
    )
  }

  try {
    // 2. Service Role 관리자 클라이언트로 RPC 실행
    const adminSupabase = createAdminClient()
    const { data, error } = await adminSupabase.rpc('get_admin_dashboard_stats')

    if (error) {
      console.error('Failed to fetch admin dashboard stats via RPC:', error)
      return NextResponse.json(
        { error: '대시보드 통계를 불러오는 중 오류가 발생했습니다.', details: error.message },
        { status: 500 }
      )
    }

    return NextResponse.json(
      {
        stats: data as AdminStatsResponse,
        fetchedAt: new Date().toISOString(),
      },
      {
        headers: {
          'Cache-Control': 'no-store, max-age=0',
        },
      }
    )
  } catch (error: any) {
    console.error('Unexpected error in /api/admin/stats:', error)
    return NextResponse.json(
      { error: error?.message || '통계 조회 중 예기치 못한 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

import 'server-only'
import { createAdminClient } from '@/lib/supabase/admin'
import type { ActivityAction } from '@/lib/activity'

/**
 * 서버 API Route 전용 헬퍼 (service role 사용)
 * 오류가 발생해도 원래 기능 흐름을 방해하지 않도록 예외를 흡수합니다.
 */
export async function logServerActivity(
  action: ActivityAction,
  userId: string,
  params: {
    courseId?: number | null
    orderId?: string | null
    metadata?: Record<string, any>
  } = {}
): Promise<void> {
  try {
    if (!userId) {
      console.warn(`[logServerActivity] userId가 필요합니다: ${action}`)
      return
    }

    const adminSupabase = createAdminClient()
    const { error } = await adminSupabase.from('activity_logs').insert({
      user_id: userId,
      action,
      course_id: params.courseId ?? null,
      order_id: params.orderId ?? null,
      metadata: params.metadata || {},
    })

    if (error) {
      console.error(`[logServerActivity Error] ${action}:`, error)
    }
  } catch (err) {
    console.error(`[logServerActivity Exception] ${action}:`, err)
  }
}

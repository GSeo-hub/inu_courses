import { createClient } from '@/lib/supabase/client'

export type ActivityAction =
  | 'login'
  | 'logout'
  | 'cart_add'
  | 'cart_remove'
  | 'cart_clear'
  | 'order_create'
  | 'payment_success'
  | 'payment_fail'
  | 'order_cancel'
  | 'order_delete'
  | 'admin_block'
  | 'admin_unblock'
  | 'admin_cart_reset'

export interface LogActivityParams {
  courseId?: number | null
  orderId?: string | null
  metadata?: Record<string, any>
  userId?: string
}

/**
 * 클라이언트 환경에서 사용자 활동을 안전하게 기록합니다.
 * 오류가 발생해도 원래 기능 흐름을 방해하지 않도록 예외를 흡수합니다.
 */
export async function logActivity(
  action: ActivityAction,
  params: LogActivityParams = {}
): Promise<void> {
  try {
    if (typeof window === 'undefined') {
      return
    }

    const { courseId, orderId, metadata = {}, userId: targetUserId } = params
    const supabase = createClient()
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser()

    const finalUserId = targetUserId || user?.id

    if (authErr || !finalUserId) {
      return
    }

    const { error } = await supabase.from('activity_logs').insert({
      user_id: finalUserId,
      action,
      course_id: courseId ?? null,
      order_id: orderId ?? null,
      metadata,
    })

    if (error) {
      console.error(`[logActivity Client Error] ${action}:`, error)
    }
  } catch (err) {
    // 본래 기능의 실행을 방해하지 않음
    console.error(`[logActivity Exception] ${action}:`, err)
  }
}

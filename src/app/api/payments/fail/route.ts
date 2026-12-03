import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { logServerActivity } from '@/lib/activity-server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { orderId, code, message } = body

    if (!orderId) {
      return NextResponse.json(
        { error: 'orderId가 전달되지 않았습니다.' },
        { status: 400 }
      )
    }

    // 1. 로그인 사용자 확인
    const serverSupabase = await createClient()
    const {
      data: { user },
      error: authError,
    } = await serverSupabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { error: '로그인이 필요합니다.' },
        { status: 401 }
      )
    }

    const adminSupabase = createAdminClient()

    // 2. 해당 orderId 조회
    const { data: order, error: orderError } = await adminSupabase
      .from('orders')
      .select('id, user_id, status')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { error: '주문 정보를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 본인 주문 검증
    if (order.user_id !== user.id) {
      return NextResponse.json(
        { error: '본인의 주문만 상태를 변경할 수 있습니다.' },
        { status: 403 }
      )
    }

    // 이미 completed 상태인 주문은 실패로 바꾸지 않음
    if (order.status === 'completed') {
      return NextResponse.json(
        { message: '이미 완료된 주문입니다.' },
        { status: 200 }
      )
    }

    // 3. 주문을 'failed' 상태로 변경하고 실패 사유 기록
    const failReason = message || (code ? `결제 실패 (코드: ${code})` : '결제 실패')

    await adminSupabase
      .from('orders')
      .update({
        status: 'failed',
        fail_reason: failReason,
      })
      .eq('id', orderId)

    // 활동 로그 기록 (payment_fail)
    await logServerActivity('payment_fail', user.id, {
      orderId,
      metadata: {
        code: code || 'UNKNOWN_ERROR',
        fail_reason: failReason,
      },
    })

    return NextResponse.json({
      success: true,
      orderId,
      status: 'failed',
      failReason,
    })
  } catch (error: any) {
    console.error('Unexpected error in /api/payments/fail:', error)
    return NextResponse.json(
      { error: error?.message || '결제 실패 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

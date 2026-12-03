import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { logServerActivity } from '@/lib/activity-server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { orderId, cancelReason = '사용자 요청' } = body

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

    // 2. 해당 orderId 조회 및 본인 주문 / completed 상태 확인
    const { data: order, error: orderError } = await adminSupabase
      .from('orders')
      .select('id, user_id, order_no, status, payment_key, total_price')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { error: '주문 정보를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    if (order.user_id !== user.id) {
      return NextResponse.json(
        { error: '본인의 주문만 결제 취소할 수 있습니다.' },
        { status: 403 }
      )
    }

    if (order.status !== 'completed') {
      return NextResponse.json(
        { error: `결제완료 상태의 주문만 취소할 수 있습니다. (현재: ${order.status})` },
        { status: 400 }
      )
    }

    if (!order.payment_key) {
      return NextResponse.json(
        { error: '결제 키(paymentKey) 정보가 없어 결제를 취소할 수 없습니다.' },
        { status: 400 }
      )
    }

    // 3. 토스페이먼츠 결제 취소 API 호출
    const tossSecretKey = process.env.TOSS_SECRET_KEY
    if (!tossSecretKey) {
      console.error('TOSS_SECRET_KEY is not configured')
      return NextResponse.json(
        { error: '서버 결제 시크릿 키가 설정되지 않았습니다.' },
        { status: 500 }
      )
    }

    const encryptedSecretKey = Buffer.from(`${tossSecretKey}:`).toString('base64')

    const tossResponse = await fetch(
      `https://api.tosspayments.com/v1/payments/${encodeURIComponent(order.payment_key)}/cancel`,
      {
        method: 'POST',
        headers: {
          Authorization: `Basic ${encryptedSecretKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cancelReason,
        }),
      }
    )

    const tossData = await tossResponse.json()

    if (!tossResponse.ok) {
      console.error('Toss payment cancel failed:', tossData)
      return NextResponse.json(
        {
          error: tossData.message || '토스 결제 취소에 실패했습니다.',
          code: tossData.code,
        },
        { status: tossResponse.status || 400 }
      )
    }

    // 4. 성공 시 orders 테이블의 status를 'cancelled', cancelled_at을 현재 시각으로 변경
    const { error: updateError } = await adminSupabase
      .from('orders')
      .update({
        status: 'cancelled',
        cancelled_at: new Date().toISOString(),
      })
      .eq('id', orderId)

    if (updateError) {
      console.error('Failed to update order status to cancelled:', updateError)
    }

    // 활동 로그 기록 (order_cancel)
    await logServerActivity('order_cancel', user.id, {
      orderId,
      metadata: {
        order_no: order.order_no,
        cancelReason,
        total_price: order.total_price,
      },
    })

    return NextResponse.json({
      success: true,
      orderId,
      orderNo: order.order_no,
      status: 'cancelled',
      cancels: tossData.cancels,
    })
  } catch (error: any) {
    console.error('Unexpected error in /api/payments/cancel:', error)
    return NextResponse.json(
      { error: error?.message || '결제 취소 처리 중 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

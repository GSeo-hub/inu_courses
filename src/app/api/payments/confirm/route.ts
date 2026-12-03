import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { logServerActivity } from '@/lib/activity-server'

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { paymentKey, orderId, amount } = body

    if (!paymentKey || !orderId || amount === undefined) {
      return NextResponse.json(
        { error: '필수 결제 승인 파라미터가 누락되었습니다.' },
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

    // 2. orders 테이블에서 해당 orderId 조회 (관리자 클라이언트 사용)
    const adminSupabase = createAdminClient()

    const { data: order, error: orderError } = await adminSupabase
      .from('orders')
      .select('id, user_id, status, total_price, order_no, payment_key')
      .eq('id', orderId)
      .single()

    if (orderError || !order) {
      return NextResponse.json(
        { error: '주문 정보를 찾을 수 없습니다.' },
        { status: 404 }
      )
    }

    // 본인 주문인지 확인
    if (order.user_id !== user.id) {
      return NextResponse.json(
        { error: '본인의 주문만 결제 승인할 수 있습니다.' },
        { status: 403 }
      )
    }

    // 중복 승인 방지 및 멱등성: 이미 completed 상태인 경우 성공 응답 반환 (새로고침 대비)
    if (order.status === 'completed') {
      return NextResponse.json({
        success: true,
        message: '이미 승인 완료된 주문입니다.',
        orderId: order.id,
        orderNo: order.order_no,
      })
    }

    // status가 'pending'이 아닌 경우 오류 반환
    if (order.status !== 'pending') {
      return NextResponse.json(
        { error: `결제 승인을 진행할 수 없는 주문 상태입니다. (현재: ${order.status})` },
        { status: 400 }
      )
    }

    // 금액 위변조 검증: orders.total_price와 클라이언트 전달 amount 불일치 시
    if (Number(order.total_price) !== Number(amount)) {
      await adminSupabase
        .from('orders')
        .update({
          status: 'failed',
          fail_reason: `결제 금액 위변조 감지: 주문 금액(${order.total_price}원) !== 요청 금액(${amount}원)`,
        })
        .eq('id', orderId)

      return NextResponse.json(
        { error: '주문 금액과 결제 요청 금액이 일치하지 않습니다.' },
        { status: 400 }
      )
    }

    // 3. 토스 결제 승인 API 호출
    const tossSecretKey = process.env.TOSS_SECRET_KEY
    if (!tossSecretKey) {
      console.error('TOSS_SECRET_KEY is not configured')
      return NextResponse.json(
        { error: '서버 결제 시크릿 키가 설정되지 않았습니다.' },
        { status: 500 }
      )
    }

    const encryptedSecretKey = Buffer.from(`${tossSecretKey}:`).toString('base64')

    const tossResponse = await fetch('https://api.tosspayments.com/v1/payments/confirm', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${encryptedSecretKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        paymentKey,
        orderId,
        amount,
      }),
    })

    const tossData = await tossResponse.json()

    // 승인 실패 처리
    if (!tossResponse.ok) {
      console.error('Toss payment confirm failed:', tossData)
      const failReason = tossData.message || '토스 결제 승인에 실패했습니다.'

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
          fail_reason: failReason,
          code: tossData.code,
          amount,
        },
      })

      return NextResponse.json(
        {
          error: failReason,
          code: tossData.code,
        },
        { status: tossResponse.status || 400 }
      )
    }

    // 4. 승인 성공: orders 테이블 업데이트
    const approvedAt = tossData.approvedAt || new Date().toISOString()
    const paymentMethod = tossData.method || null

    const { error: updateError } = await adminSupabase
      .from('orders')
      .update({
        status: 'completed',
        payment_key: paymentKey,
        payment_method: paymentMethod,
        approved_at: approvedAt,
        fail_reason: null,
      })
      .eq('id', orderId)

    if (updateError) {
      console.error('Failed to update order to completed:', updateError)
    }

    // 5. 해당 사용자의 cart_items 전체 삭제 (결제 승인 완료 시점)
    const { error: clearCartError } = await adminSupabase
      .from('cart_items')
      .delete()
      .eq('user_id', user.id)

    if (clearCartError) {
      console.error('Failed to clear cart after payment approval:', clearCartError)
    }

    // 활동 로그 기록 (payment_success)
    await logServerActivity('payment_success', user.id, {
      orderId: order.id,
      metadata: {
        order_no: order.order_no,
        amount,
        payment_method: paymentMethod,
        approved_at: approvedAt,
      },
    })

    return NextResponse.json({
      success: true,
      orderId: order.id,
      orderNo: order.order_no,
      amount,
      approvedAt,
      paymentMethod,
    })
  } catch (error: any) {
    console.error('Unexpected error in /api/payments/confirm:', error)
    return NextResponse.json(
      { error: error?.message || '결제 승인 처리 중 예기치 못한 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

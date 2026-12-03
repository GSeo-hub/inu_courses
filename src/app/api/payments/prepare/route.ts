import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { findTimeConflict } from '@/lib/utils/timetable'
import { MAX_CART_CREDITS } from '@/constants/cart'
import { logServerActivity } from '@/lib/activity-server'

export async function POST() {
  try {
    // 1. 서버용 supabase 클라이언트로 로그인 사용자 확인 (쿠키 기반 세션 인증)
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

    // 2. 서버 관리자 클라이언트로 해당 사용자의 cart_items와 courses 조인 조회
    const adminSupabase = createAdminClient()

    const { data: cartData, error: cartError } = await adminSupabase
      .from('cart_items')
      .select('id, user_id, course_id, created_at, courses (*)')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })

    if (cartError) {
      console.error('Failed to fetch user cart items:', cartError)
      return NextResponse.json(
        { error: '장바구니 조회 중 오류가 발생했습니다.' },
        { status: 500 }
      )
    }

    // 3. 장바구니가 비어 있으면 400 반환
    if (!cartData || cartData.length === 0) {
      return NextResponse.json(
        { error: '장바구니가 비어 있습니다.' },
        { status: 400 }
      )
    }

    // 4. 클라이언트 금액은 믿지 않고 서버에서 총 학점, 총 수강가격 재계산 & 27단계 규칙 검증
    let totalCredits = 0
    let totalPrice = 0
    const coursesList: any[] = []

    for (const item of cartData) {
      const course = item.courses as any
      if (!course) continue
      coursesList.push(course)
      totalCredits += Number(course.학점) || 0
      totalPrice += Number(course.수강가격) || 0
    }

    if (coursesList.length === 0) {
      return NextResponse.json(
        { error: '장바구니에 유효한 교과목이 없습니다.' },
        { status: 400 }
      )
    }

    // 4-1. 최대 학점 초과 검사
    if (totalCredits > MAX_CART_CREDITS) {
      return NextResponse.json(
        {
          error: `최대 수강 가능 학점(${MAX_CART_CREDITS}학점)을 초과하였습니다. (현재: ${totalCredits}학점)`,
        },
        { status: 400 }
      )
    }

    // 4-2. 동일 교과목 분반 중복 검사
    const seenNames = new Set<string>()
    for (const course of coursesList) {
      const name = (course.교과목명 || '').trim()
      if (name) {
        if (seenNames.has(name)) {
          return NextResponse.json(
            { error: `동일한 교과목('${name}')이 중복되어 결제를 진행할 수 없습니다.` },
            { status: 400 }
          )
        }
        seenNames.add(name)
      }
    }

    // 4-3. 시간표 충돌 검사
    for (let i = 0; i < coursesList.length; i++) {
      const schedA = coursesList[i]['시간표(교시)']
      if (!schedA) continue

      for (let j = i + 1; j < coursesList.length; j++) {
        const schedB = coursesList[j]['시간표(교시)']
        if (!schedB) continue

        const conflict = findTimeConflict(schedA, schedB)
        if (conflict.hasConflict) {
          const nameA = coursesList[i].교과목명 || '과목A'
          const nameB = coursesList[j].교과목명 || '과목B'
          return NextResponse.json(
            {
              error: `시간표 충돌! '${nameA}' 과목과 '${nameB}' 과목의 시간표(${conflict.conflictingSlots.join(
                ', '
              )})가 겹칩니다.`,
            },
            { status: 400 }
          )
        }
      }
    }

    // 5. 주문명(order_name) 생성: '첫 과목명 외 N건' 또는 '단일 과목명'
    const firstCourseName = coursesList[0].교과목명 || '교과목'
    const orderName =
      coursesList.length > 1
        ? `${firstCourseName} 외 ${coursesList.length - 1}건`
        : firstCourseName

    // 주문번호(order_no) 생성 (형식: INU-YYYYMMDD-XXXX)
    const now = new Date()
    const kstOffset = 9 * 60 * 60 * 1000
    const kstDate = new Date(now.getTime() + kstOffset)
    const dateStr = kstDate.toISOString().slice(0, 10).replace(/-/g, '')
    const randomSuffix = Math.floor(1000 + Math.random() * 9000).toString()
    const orderNo = `INU-${dateStr}-${randomSuffix}`

    // 5-1. orders에 status 'pending'으로 레코드 생성
    const { data: newOrder, error: orderInsertError } = await adminSupabase
      .from('orders')
      .insert({
        order_no: orderNo,
        user_id: user.id,
        status: 'pending',
        order_name: orderName,
        total_count: coursesList.length,
        total_credits: totalCredits,
        total_price: totalPrice,
        created_at: new Date().toISOString(),
      })
      .select('id, order_no')
      .single()

    if (orderInsertError || !newOrder) {
      console.error('Failed to create pending order:', orderInsertError)
      return NextResponse.json(
        { error: '주문 생성 중 오류가 발생했습니다.' },
        { status: 500 }
      )
    }

    const createdOrderId = newOrder.id

    // 6. order_items에 스냅샷 저장 (실패 시 생성한 order 삭제 롤백)
    const orderItemsToInsert = coursesList.map((c) => ({
      order_id: createdOrderId,
      course_id: Number(c.순번),
      course_name: c.교과목명 || null,
      professor: c.담당교수 || null,
      category: c.이수구분 || null,
      area: c.이수영역 || null,
      timetable: c['시간표(교시)'] || null,
      credits: c.학점 !== null && c.학점 !== undefined ? Number(c.학점) : null,
      price: c.수강가격 !== null && c.수강가격 !== undefined ? Number(c.수강가격) : null,
    }))

    const { error: itemsInsertError } = await adminSupabase
      .from('order_items')
      .insert(orderItemsToInsert)

    if (itemsInsertError) {
      console.error('Failed to create order items snapshot, rolling back order:', itemsInsertError)
      // 롤백: 방금 생성한 order 삭제
      await adminSupabase.from('orders').delete().eq('id', createdOrderId)
      return NextResponse.json(
        { error: '주문 항목 저장 중 오류가 발생했습니다.' },
        { status: 500 }
      )
    }

    // 7. 반환 데이터 구성 (orderId는 토스 규격에 맞춰 orders.id UUID 사용)
    const metadata = user.user_metadata || {}
    const customerEmail = user.email || ''
    const customerName =
      metadata.full_name || metadata.name || customerEmail.split('@')[0] || '사용자'

    // 활동 로그 기록 (order_create)
    await logServerActivity('order_create', user.id, {
      orderId: createdOrderId,
      metadata: {
        order_name: orderName,
        total_price: totalPrice,
        total_credits: totalCredits,
        total_count: coursesList.length,
      },
    })

    return NextResponse.json({
      orderId: createdOrderId,
      orderName,
      amount: totalPrice,
      customerKey: user.id,
      customerEmail,
      customerName,
    })
  } catch (error: any) {
    console.error('Unexpected error in /api/payments/prepare:', error)
    return NextResponse.json(
      { error: error?.message || '결제 준비 중 예기치 못한 오류가 발생했습니다.' },
      { status: 500 }
    )
  }
}

-- 장바구니를 주문으로 변환하는 트랜잭션 RPC 함수 create_order() 생성
CREATE OR REPLACE FUNCTION public.create_order()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_today_str TEXT;
  v_seq INT;
  v_order_no TEXT;
  v_order_id UUID;
  v_total_count INT4;
  v_total_credits NUMERIC;
  v_total_price INT8;
  v_result JSONB;
BEGIN
  -- 1. 현재 사용자 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 장바구니가 비어있는지 확인 및 집계
  SELECT 
    COUNT(*),
    COALESCE(SUM(COALESCE(c.학점, 0)), 0),
    COALESCE(SUM(COALESCE(c.수강가격, 0)), 0)
  INTO 
    v_total_count,
    v_total_credits,
    v_total_price
  FROM public.cart_items ci
  JOIN public.courses c ON c."순번" = ci.course_id
  WHERE ci.user_id = v_user_id;

  IF v_total_count IS NULL OR v_total_count = 0 THEN
    RAISE EXCEPTION '장바구니가 비어 있습니다.';
  END IF;

  -- 3. 주문번호 생성 (형식: INU-YYYYMMDD-XXXX)
  -- KST(UTC+9) 기준 날짜 문자열
  v_today_str := to_char(timezone('Asia/Seoul', now()), 'YYYYMMDD');

  -- 오늘 날짜의 주문 개수를 기반으로 시퀀스 번호 계산
  SELECT COUNT(*) + 1 INTO v_seq
  FROM public.orders
  WHERE order_no LIKE 'INU-' || v_today_str || '-%';

  v_order_no := 'INU-' || v_today_str || '-' || lpad(v_seq::text, 4, '0');

  -- 주문번호 중복 방지 루프
  WHILE EXISTS (SELECT 1 FROM public.orders WHERE order_no = v_order_no) LOOP
    v_seq := v_seq + 1;
    v_order_no := 'INU-' || v_today_str || '-' || lpad(v_seq::text, 4, '0');
  END LOOP;

  -- 4. orders 테이블에 1건 삽입
  INSERT INTO public.orders (
    order_no,
    user_id,
    status,
    total_count,
    total_credits,
    total_price,
    created_at
  ) VALUES (
    v_order_no,
    v_user_id,
    'completed',
    v_total_count,
    v_total_credits,
    v_total_price,
    now()
  ) RETURNING id INTO v_order_id;

  -- 5. order_items에 스냅샷 데이터 복사 및 생성
  INSERT INTO public.order_items (
    order_id,
    course_id,
    course_name,
    professor,
    category,
    area,
    timetable,
    credits,
    price
  )
  SELECT
    v_order_id,
    ci.course_id,
    c.교과목명,
    c.담당교수,
    c.이수구분,
    c.이수영역,
    c."시간표(교시)",
    c.학점,
    c.수강가격
  FROM public.cart_items ci
  JOIN public.courses c ON c."순번" = ci.course_id
  WHERE ci.user_id = v_user_id;

  -- 6. 해당 사용자의 cart_items 비우기
  DELETE FROM public.cart_items
  WHERE user_id = v_user_id;

  -- 7. 성공 결과 JSON 반환
  v_result := jsonb_build_object(
    'order_id', v_order_id,
    'order_no', v_order_no,
    'total_count', v_total_count,
    'total_credits', v_total_credits,
    'total_price', v_total_price
  );

  RETURN v_result;
END;
$$;

-- 8. authenticated 역할에만 EXECUTE 권한 부여
REVOKE EXECUTE ON FUNCTION public.create_order() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.create_order() TO authenticated;

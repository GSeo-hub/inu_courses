-- 주문 취소용 RPC 함수 cancel_order(p_order_id uuid) 생성
CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id UUID)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_user_id UUID;
  v_order RECORD;
BEGIN
  -- 1. 현재 로그인 사용자 확인
  v_user_id := auth.uid();
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '로그인이 필요합니다.';
  END IF;

  -- 2. 해당 주문 조회 및 소유자/상태 확인
  SELECT id, user_id, status
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '주문 정보를 찾을 수 없습니다.';
  END IF;

  IF v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION '본인의 주문만 취소할 수 있습니다.';
  END IF;

  IF v_order.status <> 'completed' THEN
    RAISE EXCEPTION '이미 취소되었거나 취소할 수 없는 상태의 주문입니다.';
  END IF;

  -- 3. 주문 상태를 cancelled로, cancelled_at을 현재 시각으로 변경
  UPDATE public.orders
  SET 
    status = 'cancelled',
    cancelled_at = now()
  WHERE id = p_order_id;

  -- 4. 성공 결과 반환
  RETURN jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'status', 'cancelled',
    'cancelled_at', now()
  );
END;
$$;

-- 5. authenticated 역할에만 EXECUTE 권한 부여
REVOKE EXECUTE ON FUNCTION public.cancel_order(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.cancel_order(UUID) TO authenticated;

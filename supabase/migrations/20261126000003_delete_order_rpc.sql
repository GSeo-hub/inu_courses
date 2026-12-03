-- 주문 삭제용 RPC 함수 delete_order(p_order_id uuid) 생성
-- 본인의 주문인지 확인 후 orders 테이블에서 삭제 (order_items는 ON DELETE CASCADE로 자동 연쇄 삭제)
CREATE OR REPLACE FUNCTION public.delete_order(p_order_id UUID)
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

  -- 2. 해당 주문 조회 및 소유자 확인
  SELECT id, user_id, order_no
  INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '주문 정보를 찾을 수 없습니다.';
  END IF;

  IF v_order.user_id <> v_user_id THEN
    RAISE EXCEPTION '본인의 주문만 삭제할 수 있습니다.';
  END IF;

  -- 3. orders 테이블에서 삭제 (order_items는 FK CASCADE 제약으로 함께 자동 삭제됨)
  DELETE FROM public.orders
  WHERE id = p_order_id;

  -- 4. 성공 결과 반환
  RETURN jsonb_build_object(
    'success', true,
    'order_id', p_order_id,
    'order_no', v_order.order_no
  );
END;
$$;

-- 5. authenticated 역할에만 EXECUTE 권한 부여
REVOKE EXECUTE ON FUNCTION public.delete_order(UUID) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.delete_order(UUID) TO authenticated;

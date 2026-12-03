-- Migration: 20261203000000_create_admin_dashboard_stats_rpc.sql
-- Description: 관리자 대시보드 통계 집계 RPC 함수 (한국 시간 Asia/Seoul 기준, service_role 전용)

CREATE OR REPLACE FUNCTION public.get_admin_dashboard_stats()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_kst_today DATE := (NOW() AT TIME ZONE 'Asia/Seoul')::date;
  v_total_users INT := 0;
  v_dau INT := 0;
  v_wau_7d INT := 0;
  v_today_cart_adds INT := 0;
  v_today_payment_count INT := 0;
  v_today_payment_amount BIGINT := 0;
  v_blocked_users INT := 0;
  v_daily_trend JSONB := '[]'::jsonb;
  v_action_counts JSONB := '[]'::jsonb;
  v_hourly_activity JSONB := '[]'::jsonb;
  v_top_courses JSONB := '[]'::jsonb;
  v_recent_activities JSONB := '[]'::jsonb;
BEGIN
  -- 1. 전체 회원 수
  SELECT COUNT(*)::int
  INTO v_total_users
  FROM public.users;

  -- 2. 이용정지 회원 수 (추후 is_blocked / blocked_at 컬럼 추가 대비 동적 확인)
  IF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'is_blocked'
  ) THEN
    EXECUTE 'SELECT COUNT(*)::int FROM public.users WHERE is_blocked = true'
    INTO v_blocked_users;
  ELSIF EXISTS (
    SELECT 1
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = 'users'
      AND column_name = 'blocked_at'
  ) THEN
    EXECUTE 'SELECT COUNT(*)::int FROM public.users WHERE blocked_at IS NOT NULL'
    INTO v_blocked_users;
  ELSE
    v_blocked_users := 0;
  END IF;

  -- 3. 오늘 활동 회원 수 (DAU, 한국 시간 기준)
  SELECT COUNT(DISTINCT user_id)::int
  INTO v_dau
  FROM public.activity_logs
  WHERE (created_at AT TIME ZONE 'Asia/Seoul')::date = v_kst_today;

  -- 4. 최근 7일 활동 회원 수 (오늘 포함 최근 7일, 한국 시간 기준)
  SELECT COUNT(DISTINCT user_id)::int
  INTO v_wau_7d
  FROM public.activity_logs
  WHERE (created_at AT TIME ZONE 'Asia/Seoul')::date >= (v_kst_today - 6);

  -- 5. 오늘 장바구니 담기 수 (한국 시간 기준)
  SELECT COUNT(*)::int
  INTO v_today_cart_adds
  FROM public.activity_logs
  WHERE action = 'cart_add'
    AND (created_at AT TIME ZONE 'Asia/Seoul')::date = v_kst_today;

  -- 6. 오늘 결제완료 건수와 금액 (한국 시간 기준)
  SELECT
    COUNT(*)::int,
    COALESCE(SUM(total_price), 0)::bigint
  INTO
    v_today_payment_count,
    v_today_payment_amount
  FROM public.orders
  WHERE status = 'completed'
    AND (COALESCE(approved_at, created_at) AT TIME ZONE 'Asia/Seoul')::date = v_kst_today;

  -- 7. 최근 14일 일별 활동 회원 수 및 결제 건수 (한국 시간 기준)
  WITH date_series AS (
    SELECT generate_series(v_kst_today - 13, v_kst_today, INTERVAL '1 day')::date AS kst_date
  ),
  daily_active AS (
    SELECT
      (created_at AT TIME ZONE 'Asia/Seoul')::date AS kst_date,
      COUNT(DISTINCT user_id)::int AS active_users
    FROM public.activity_logs
    WHERE (created_at AT TIME ZONE 'Asia/Seoul')::date >= (v_kst_today - 13)
    GROUP BY 1
  ),
  daily_payments AS (
    SELECT
      (COALESCE(approved_at, created_at) AT TIME ZONE 'Asia/Seoul')::date AS kst_date,
      COUNT(*)::int AS payment_count
    FROM public.orders
    WHERE status = 'completed'
      AND (COALESCE(approved_at, created_at) AT TIME ZONE 'Asia/Seoul')::date >= (v_kst_today - 13)
    GROUP BY 1
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'date', to_char(ds.kst_date, 'YYYY-MM-DD'),
        'label', to_char(ds.kst_date, 'MM/DD'),
        'active_users', COALESCE(da.active_users, 0),
        'payment_count', COALESCE(dp.payment_count, 0)
      )
      ORDER BY ds.kst_date ASC
    ),
    '[]'::jsonb
  )
  INTO v_daily_trend
  FROM date_series ds
  LEFT JOIN daily_active da ON da.kst_date = ds.kst_date
  LEFT JOIN daily_payments dp ON dp.kst_date = ds.kst_date;

  -- 8. 행동 유형별(action) 건수
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'action', t.action,
        'count', t.cnt
      )
      ORDER BY t.cnt DESC, t.action ASC
    ),
    '[]'::jsonb
  )
  INTO v_action_counts
  FROM (
    SELECT action, COUNT(*)::int AS cnt
    FROM public.activity_logs
    GROUP BY action
  ) t;

  -- 9. 시간대별(0~23시) 활동량 (한국 시간 기준)
  WITH hours AS (
    SELECT generate_series(0, 23) AS hr
  ),
  hourly_counts AS (
    SELECT
      EXTRACT(HOUR FROM (created_at AT TIME ZONE 'Asia/Seoul'))::int AS hr,
      COUNT(*)::int AS cnt
    FROM public.activity_logs
    GROUP BY 1
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'hour', h.hr,
        'label', lpad(h.hr::text, 2, '0') || '시',
        'count', COALESCE(hc.cnt, 0)
      )
      ORDER BY h.hr ASC
    ),
    '[]'::jsonb
  )
  INTO v_hourly_activity
  FROM hours h
  LEFT JOIN hourly_counts hc ON hc.hr = h.hr;

  -- 10. 많이 담긴 교과목 TOP 10 (cart_add 기준)과 담기 대비 결제 전환율
  WITH cart_adds AS (
    SELECT
      course_id,
      COUNT(*)::int AS cart_add_count,
      MAX(metadata->>'course_name') AS meta_course_name,
      MAX(metadata->>'professor') AS meta_professor
    FROM public.activity_logs
    WHERE action = 'cart_add'
      AND course_id IS NOT NULL
    GROUP BY course_id
  ),
  paid_items AS (
    SELECT
      oi.course_id,
      COUNT(*)::int AS paid_count
    FROM public.order_items oi
    INNER JOIN public.orders o ON o.id = oi.order_id
    WHERE o.status = 'completed'
      AND oi.course_id IS NOT NULL
    GROUP BY oi.course_id
  )
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'course_id', row_data.course_id,
        'course_name', row_data.course_name,
        'professor', row_data.professor,
        'category', row_data.category,
        'cart_add_count', row_data.cart_add_count,
        'paid_count', row_data.paid_count,
        'conversion_rate', row_data.conversion_rate
      )
      ORDER BY row_data.cart_add_count DESC, row_data.paid_count DESC
    ),
    '[]'::jsonb
  )
  INTO v_top_courses
  FROM (
    SELECT
      ca.course_id,
      COALESCE(c."교과목명", ca.meta_course_name, '과목 #' || ca.course_id::text) AS course_name,
      COALESCE(c."담당교수", ca.meta_professor, '-') AS professor,
      COALESCE(c."이수구분", '-') AS category,
      ca.cart_add_count,
      COALESCE(pi.paid_count, 0) AS paid_count,
      CASE
        WHEN ca.cart_add_count > 0
        THEN ROUND((COALESCE(pi.paid_count, 0)::numeric / ca.cart_add_count::numeric) * 100, 1)
        ELSE 0
      END AS conversion_rate
    FROM cart_adds ca
    LEFT JOIN paid_items pi ON pi.course_id = ca.course_id
    LEFT JOIN public.courses c ON c."순번" = ca.course_id
    ORDER BY ca.cart_add_count DESC, COALESCE(pi.paid_count, 0) DESC
    LIMIT 10
  ) row_data;

  -- 11. 최근 활동 10건 실시간 피드
  SELECT COALESCE(
    jsonb_agg(
      jsonb_build_object(
        'id', feed.id,
        'user_id', feed.user_id,
        'user_name', feed.user_name,
        'user_email', feed.user_email,
        'action', feed.action,
        'target', feed.target,
        'created_at', feed.created_at
      )
      ORDER BY feed.created_at DESC
    ),
    '[]'::jsonb
  )
  INTO v_recent_activities
  FROM (
    SELECT
      al.id,
      al.user_id,
      COALESCE(NULLIF(u.full_name, ''), split_part(u.email, '@', 1), '알 수 없음') AS user_name,
      COALESCE(u.email, '-') AS user_email,
      al.action,
      COALESCE(
        c."교과목명",
        al.metadata->>'course_name',
        o.order_name,
        o.order_no,
        al.metadata->>'order_name',
        al.metadata->>'target_email',
        al.metadata->>'email',
        CASE
          WHEN al.metadata ? 'cleared_items_count' THEN (al.metadata->>'cleared_items_count') || '개 과목'
          ELSE '-'
        END
      ) AS target,
      al.created_at
    FROM public.activity_logs al
    LEFT JOIN public.users u ON u.id = al.user_id
    LEFT JOIN public.courses c ON c."순번" = al.course_id
    LEFT JOIN public.orders o ON o.id = al.order_id
    ORDER BY al.created_at DESC
    LIMIT 10
  ) feed;

  RETURN jsonb_build_object(
    'kpi', jsonb_build_object(
      'total_users', v_total_users,
      'dau', v_dau,
      'wau_7d', v_wau_7d,
      'today_cart_adds', v_today_cart_adds,
      'today_payment_count', v_today_payment_count,
      'today_payment_amount', v_today_payment_amount,
      'blocked_users', v_blocked_users
    ),
    'daily_trend', v_daily_trend,
    'action_counts', v_action_counts,
    'hourly_activity', v_hourly_activity,
    'top_courses', v_top_courses,
    'recent_activities', v_recent_activities,
    'kst_today', to_char(v_kst_today, 'YYYY-MM-DD')
  );
END;
$$;

-- 보안 설정: service_role만 실행 가능하도록 제한
REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM anon;
REVOKE ALL ON FUNCTION public.get_admin_dashboard_stats() FROM authenticated;
GRANT EXECUTE ON FUNCTION public.get_admin_dashboard_stats() TO service_role;

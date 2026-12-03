-- Migration: 20261126000005_create_activity_logs_table.sql
-- Description: 사용자 활동 로그(activity_logs) 테이블 생성 및 RLS/인덱스 설정

CREATE TABLE IF NOT EXISTS public.activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  action text NOT NULL CHECK (
    action IN (
      'login',
      'logout',
      'cart_add',
      'cart_remove',
      'cart_clear',
      'order_create',
      'payment_success',
      'payment_fail',
      'order_cancel',
      'order_delete',
      'admin_block',
      'admin_unblock',
      'admin_cart_reset'
    )
  ),
  course_id int8 NULL,
  order_id uuid NULL,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_activity_logs_user_created ON public.activity_logs(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_activity_logs_action ON public.activity_logs(action);

-- 권한 부여 (AGENTS.md 규칙 준수)
GRANT SELECT, INSERT ON TABLE public.activity_logs TO anon, authenticated;

-- RLS 활성화
ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

-- 일반 사용자는 본인 로그 INSERT만 가능하고 SELECT/UPDATE/DELETE는 불가
-- (조회 및 관리는 service_role을 사용하는 관리자 API에서만 수행)
DROP POLICY IF EXISTS "Allow authenticated insert own activity logs" ON public.activity_logs;
CREATE POLICY "Allow authenticated insert own activity logs"
  ON public.activity_logs
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- orders 테이블 결제 연동을 위한 컬럼 추가 및 status check 제약조건 변경

-- 1. 신규 컬럼 추가
ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS order_name TEXT,
  ADD COLUMN IF NOT EXISTS payment_key TEXT UNIQUE,
  ADD COLUMN IF NOT EXISTS payment_method TEXT,
  ADD COLUMN IF NOT EXISTS approved_at TIMESTAMPTZ NULL,
  ADD COLUMN IF NOT EXISTS fail_reason TEXT NULL;

-- 2. status check 제약조건 수정 ('pending', 'completed', 'failed', 'cancelled' 허용)
-- 기존 check 제약 제거 후 신규 check 제약 추가
ALTER TABLE public.orders
  DROP CONSTRAINT IF EXISTS orders_status_check;

ALTER TABLE public.orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('pending', 'completed', 'failed', 'cancelled'));

-- 3. 명시적 권한 및 RLS 확인 (AGENTS.md 규칙 준수)
-- 클라이언트(anon, authenticated)는 SELECT 권한만 유지하며, UPDATE/INSERT는 서버 API Route(Service Role) 또는 RPC로만 처리
GRANT SELECT ON TABLE public.orders TO anon, authenticated;

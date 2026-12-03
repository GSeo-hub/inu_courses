-- 1. orders 테이블 생성
CREATE TABLE IF NOT EXISTS public.orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('completed', 'cancelled')),
  total_count INT4 NOT NULL DEFAULT 0,
  total_credits NUMERIC NOT NULL DEFAULT 0,
  total_price INT8 NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  cancelled_at TIMESTAMPTZ NULL
);

-- 2. order_items 테이블 생성 (주문 당시 스냅샷 컬럼 포함)
CREATE TABLE IF NOT EXISTS public.order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  course_id INT8 NULL REFERENCES public.courses("순번") ON DELETE SET NULL,
  course_name TEXT,
  professor TEXT,
  category TEXT,
  area TEXT,
  timetable TEXT,
  credits NUMERIC,
  price INT8,
  CONSTRAINT uq_order_items_order_course UNIQUE (order_id, course_id)
);

-- 3. 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_orders_user_id ON public.orders(user_id);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON public.order_items(order_id);

-- 4. 명시적 권한 부여 (AGENTS.md 규칙 준수: PostgREST API 접근을 위한 anon, authenticated 권한 부여)
-- INSERT/UPDATE는 클라이언트에서 직접 하지 않고 향후 RPC(SECURITY DEFINER)로 처리하므로 SELECT 권한만 명시적으로 부여
GRANT SELECT ON TABLE public.orders TO anon, authenticated;
GRANT SELECT ON TABLE public.order_items TO anon, authenticated;

-- 5. RLS(Row Level Security) 활성화 (AGENTS.md 규칙 준수)
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;

-- 6. Policy 작성 (인증된 사용자는 본인 주문만 조회 가능)
DROP POLICY IF EXISTS "Allow authenticated users to read own orders" ON public.orders;
CREATE POLICY "Allow authenticated users to read own orders"
  ON public.orders
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- order_items는 본인 orders에 속한 항목만 조회 가능 (EXISTS 조건)
DROP POLICY IF EXISTS "Allow authenticated users to read own order items" ON public.order_items;
CREATE POLICY "Allow authenticated users to read own order items"
  ON public.order_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE public.orders.id = public.order_items.order_id
        AND public.orders.user_id = auth.uid()
    )
  );

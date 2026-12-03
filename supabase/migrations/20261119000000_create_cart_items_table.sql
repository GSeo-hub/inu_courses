-- 1. cart_items 테이블 생성
CREATE TABLE IF NOT EXISTS public.cart_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.users(id) ON DELETE CASCADE,
  course_id INT8 NOT NULL REFERENCES public.courses("순번") ON DELETE CASCADE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  CONSTRAINT uq_cart_items_user_course UNIQUE (user_id, course_id)
);

-- 2. user_id 인덱스 생성
CREATE INDEX IF NOT EXISTS idx_cart_items_user_id ON public.cart_items(user_id);

-- 3. 명시적 권한 부여 (AGENTS.md 규칙 준수: PostgREST API 접근을 위한 anon, authenticated 권한 부여)
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.cart_items TO anon, authenticated;

-- 4. RLS(Row Level Security) 활성화 (AGENTS.md 규칙 준수)
ALTER TABLE public.cart_items ENABLE ROW LEVEL SECURITY;

-- 5. Policy 작성 (인증된 사용자는 본인 auth.uid() = user_id 의 장바구니만 조회, 추가, 삭제 가능)
DROP POLICY IF EXISTS "Allow authenticated users to read own cart items" ON public.cart_items;
CREATE POLICY "Allow authenticated users to read own cart items"
  ON public.cart_items
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow authenticated users to insert own cart items" ON public.cart_items;
CREATE POLICY "Allow authenticated users to insert own cart items"
  ON public.cart_items
  FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Allow authenticated users to delete own cart items" ON public.cart_items;
CREATE POLICY "Allow authenticated users to delete own cart items"
  ON public.cart_items
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Supabase Database Guidelines

테이블을 새로 생성하거나 테이블 액세스 관련 작업을 수행할 때 반드시 다음 규칙을 준수한다:

1. **명시적 권한 부여 (GRANT)**:
   - `anon`과 `authenticated` 역할(Role)이 PostgREST API를 통해 테이블에 접근할 수 있도록 명시적인 `GRANT` SQL 문(`SELECT`, `INSERT`, `UPDATE`, `DELETE` 등 필요한 권한)을 반드시 포함한다.
   ```sql
   GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE <table_name> TO anon, authenticated;
   -- 또는 시퀀스가 사용되는 경우 (예: SERIAL, BIGSERIAL, IDENTITY)
   -- GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated;
   ```

2. **RLS(Row Level Security) 및 Policy 활성화**:
   - 테이블에 RLS를 활성화(`ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;`)한다.
   - 인증된 유저(`authenticated`)만 읽고 쓸 수 있도록 Policy를 함께 작성한다.
   ```sql
   ALTER TABLE <table_name> ENABLE ROW LEVEL SECURITY;

   -- 인증된 유저(authenticated)만 조회(SELECT) 가능 정책 예시
   CREATE POLICY "Allow authenticated read access"
     ON <table_name>
     FOR SELECT
     TO authenticated
     USING (true);

   -- 인증된 유저(authenticated)만 삽입(INSERT) 가능 정책 예시
   CREATE POLICY "Allow authenticated insert access"
     ON <table_name>
     FOR INSERT
     TO authenticated
     WITH CHECK (true);

   -- 인증된 유저(authenticated)만 수정(UPDATE) 가능 정책 예시 (또는 auth.uid() 기반 소유권 확인)
   CREATE POLICY "Allow authenticated update access"
     ON <table_name>
     FOR UPDATE
     TO authenticated
     USING (true)
     WITH CHECK (true);

   -- 인증된 유저(authenticated)만 삭제(DELETE) 가능 정책 예시 (또는 auth.uid() 기반 소유권 확인)
   CREATE POLICY "Allow authenticated delete access"
     ON <table_name>
     FOR DELETE
     TO authenticated
     USING (true);
   ```

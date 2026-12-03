import 'server-only'
import { createClient } from '@supabase/supabase-js'

/**
 * 서버 환경 전용 Supabase 관리자 클라이언트
 * SUPABASE_SERVICE_ROLE_KEY를 사용하여 RLS를 우회하고 데이터 변경 및 관리자 작업을 수행합니다.
 * 'server-only' 패키지를 통해 브라우저 번들에 절대 포함되지 않도록 보장합니다.
 */
export function createAdminClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl) {
    throw new Error('NEXT_PUBLIC_SUPABASE_URL 환경 변수가 설정되지 않았습니다.')
  }

  if (!serviceRoleKey) {
    throw new Error('SUPABASE_SERVICE_ROLE_KEY 환경 변수가 설정되지 않았습니다.')
  }

  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

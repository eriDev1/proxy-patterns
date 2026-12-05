import { createClient, SupabaseClient } from '@supabase/supabase-js';

export function createSupabaseClient(env: NodeJS.ProcessEnv): SupabaseClient {
  const url = env.SUPABASE_URL;
  const key = env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set in backend/.env');
  }
  return createClient(url, key, { auth: { persistSession: false } });
}

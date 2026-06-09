import { createClient } from '@supabase/supabase-js';

const URL = import.meta.env.VITE_SUPABASE_URL;
const KEY = import.meta.env.VITE_SUPABASE_ANON_KEY;

/** Shared client — null if env vars are missing (dev without .env) */
export const supabase = (URL && KEY)
  ? createClient(URL, KEY, { auth: { flowType: 'pkce', detectSessionInUrl: true } })
  : null;

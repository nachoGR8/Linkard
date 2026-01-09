import { createClient } from '@supabase/supabase-js'

export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigError =
  !supabaseUrl || !supabaseAnonKey ? 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY' : ''

if (supabaseConfigError) {
  // eslint-disable-next-line no-console
  console.warn(supabaseConfigError)
}

export const supabase = supabaseConfigError ? null : createClient(supabaseUrl, supabaseAnonKey)

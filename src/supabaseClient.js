export const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
export const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigError =
  !supabaseUrl || !supabaseAnonKey ? 'Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY' : ''

if (supabaseConfigError) {
  // eslint-disable-next-line no-console
  console.warn(supabaseConfigError)
}

let clientPromise = null

export async function getSupabase() {
  if (supabaseConfigError) {
    throw new Error(supabaseConfigError)
  }

  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => {
      return createClient(supabaseUrl, supabaseAnonKey)
    })
  }

  return clientPromise
}

export function prefetchSupabase() {
  if (supabaseConfigError) return
  // Warm the dynamic import early (hover/focus) to avoid a perceived delay on first navigation.
  getSupabase().catch(() => {})
}

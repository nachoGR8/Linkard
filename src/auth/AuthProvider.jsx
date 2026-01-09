import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { getSupabase } from '../supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)
  const [profileLoading, setProfileLoading] = useState(false)

  async function refreshProfile(nextSession = session) {
    const userId = nextSession?.user?.id
    if (!userId) {
      setProfile(null)
      return
    }

    setProfileLoading(true)
    try {
      const supabase = await getSupabase()
      const { data, error } = await supabase
        .from('profiles')
        .select('id, email, plan, subscription_status, current_period_end')
        .eq('id', userId)
        .maybeSingle()

      if (error) throw error
      setProfile(data ?? { id: userId, plan: 'free' })
    } catch {
      // If profile fetch fails (RLS misconfig, network), don't break auth.
      setProfile({ id: userId, plan: 'free' })
    } finally {
      setProfileLoading(false)
    }
  }

  useEffect(() => {
    let isMounted = true
    let subscription

    ;(async () => {
      try {
        const supabase = await getSupabase()

        const { data } = await supabase.auth.getSession()
        if (!isMounted) return
        const nextSession = data.session ?? null
        setSession(nextSession)
        refreshProfile(nextSession)
        setLoading(false)

        const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {
          setSession(nextSession)
          refreshProfile(nextSession)
          setLoading(false)
        })
        subscription = sub.subscription
      } catch {
        // If Supabase is misconfigured or unavailable, don't hard-crash the app.
        if (!isMounted) return
        setSession(null)
        setProfile(null)
        setLoading(false)
      }
    })()

    return () => {
      isMounted = false
      subscription?.unsubscribe()
    }
  }, [])

  const value = useMemo(() => {
    return {
      session,
      user: session?.user ?? null,
      loading,
      profile,
      profileLoading,
      refreshProfile,
      signUp: async (email, password) => (await getSupabase()).auth.signUp({ email, password }),
      signIn: async (email, password) => (await getSupabase()).auth.signInWithPassword({ email, password }),
      signOut: async () => {
        const supabase = await getSupabase()
        const res = await supabase.auth.signOut()

        // Ensure UI updates even if auth state change events are delayed/missed.
        setSession(null)
        setProfile(null)

        return res
      },
    }
  }, [session, loading, profile, profileLoading])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}

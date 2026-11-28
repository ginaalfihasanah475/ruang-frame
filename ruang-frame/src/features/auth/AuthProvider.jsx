import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { supabase } from '../../lib/supabase.js'

const AuthContext = createContext({ user: null, profile: null, loading: true, signOut: async () => {} })

/** Menyimpan status login untuk seluruh aplikasi */
export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => setSession(s))
    return () => sub.subscription.unsubscribe()
  }, [])

  const user = session?.user ?? null
  const userId = user?.id

  useEffect(() => {
    if (!userId) {
      setProfile(null)
      return
    }
    supabase
      .from('profiles')
      .select('username, avatar_url')
      .eq('id', userId)
      .maybeSingle()
      .then(({ data }) => setProfile(data))
  }, [userId])

  const value = useMemo(
    () => ({
      user,
      profile,
      loading,
      signOut: () => supabase?.auth.signOut(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [userId, profile, loading],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  return useContext(AuthContext)
}

/** Nama yang ditampilkan: username, atau bagian depan email */
export function displayName(user, profile) {
  return profile?.username || user?.user_metadata?.username || user?.email?.split('@')[0] || 'Kamu'
}

import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '../utils/supabase.js';

const AuthContext = createContext(null);

/**
 * Wraps the app to provide auth state everywhere via useAuth().
 * No prop-drilling needed.
 */
export function AuthProvider({ children }) {
  const [user, setUser]       = useState(null);   // Supabase auth user object
  const [profile, setProfile] = useState(null);   // row from profiles table
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!supabase) { setLoading(false); return; }

    // Restore existing session on mount
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      else setLoading(false);
    });

    // Keep auth state in sync with Supabase session events
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      if (session?.user) fetchProfile(session.user.id);
      else { setProfile(null); setLoading(false); }
    });

    return () => subscription.unsubscribe();
  }, []);

  async function fetchProfile(userId) {
    const { data } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();
    setProfile(data ?? null);
    setLoading(false);
  }

  /**
   * Creates a new account.
   * Checks username availability first to give a clean error before hitting auth.
   * Returns { error } on failure, {} on success (email confirmation pending).
   */
  async function signUp({ email, password, username, avatarId }) {
    // 1. Check username isn't taken
    const { count } = await supabase
      .from('profiles')
      .select('id', { count: 'exact', head: true })
      .eq('username', username);
    if (count > 0) return { error: { message: 'Username already taken — try another.' } };

    // 2. Create auth user
    const { data, error: authError } = await supabase.auth.signUp({ email, password });
    if (authError) return { error: authError };

    // 3. Create profile row (user may need to confirm email first, so we handle missing user)
    if (data.user) {
      const { error: profileError } = await supabase.from('profiles').insert({
        id:        data.user.id,
        username:  username.trim(),
        avatar_id: avatarId || 'football',
      });
      if (profileError) return { error: profileError };
    }

    return {};
  }

  /** Signs in with email + password. Returns { error } on failure, {} on success. */
  async function signIn({ email, password }) {
    const { error } = await supabase.auth.signInWithPassword({ email, password });
    return error ? { error } : {};
  }

  /** Signs out and clears local auth state. */
  async function signOut() {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
  }

  /**
   * Updates profile fields (avatar_id only for now — username is immutable).
   * Returns { error } on failure, {} on success.
   */
  async function updateProfile(updates) {
    if (!user) return { error: { message: 'Not signed in.' } };
    const { data, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', user.id)
      .select()
      .single();
    if (!error) setProfile(data);
    return error ? { error } : {};
  }

  return (
    <AuthContext.Provider value={{ user, profile, loading, signUp, signIn, signOut, updateProfile }}>
      {children}
    </AuthContext.Provider>
  );
}

/** Returns { user, profile, loading, signUp, signIn, signOut, updateProfile } */
export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be called inside AuthProvider');
  return ctx;
}

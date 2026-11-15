import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { studentSupabase } from './lib/supabaseClient';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null);
  const [user, setUser] = useState(null);
  const [role, setRole] = useState(null);
  const [loading, setLoading] = useState(true);

  // Fetch verified role from backend /api/me
  const fetchRole = useCallback(async (token) => {
    if (!token) {
      setRole(null);
      return;
    }
    try {
      const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:8000';
      const res = await fetch(`${apiBase}/api/me`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (res.ok) {
        const data = await res.json();
        setRole(data.role || 'student');
      } else {
        setRole('student');
      }
    } catch (err) {
      console.warn('Could not fetch role from /api/me:', err);
      setRole('student');
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    // 1. Initial student session load
    studentSupabase.auth
      .getSession()
      .then(async ({ data: { session: initialSession } }) => {
        if (!mounted) return;
        setSession(initialSession);
        setUser(initialSession?.user ?? null);

        if (initialSession?.access_token) {
          try {
            await fetchRole(initialSession.access_token);
          } finally {
            if (mounted) setLoading(false);
          }
        } else {
          setLoading(false);
        }
      })
      .catch((err) => {
        console.warn('Error reading Student Supabase session:', err);
        if (mounted) setLoading(false);
      });

    // 2. Real-time student auth subscription
    const {
      data: { subscription },
    } = studentSupabase.auth.onAuthStateChange(async (event, newSession) => {
      if (!mounted) return;
      setSession(newSession);
      setUser(newSession?.user ?? null);

      if (newSession?.access_token) {
        await fetchRole(newSession.access_token);
      } else {
        setRole(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription?.unsubscribe();
    };
  }, [fetchRole]);

  const signUp = async (fullName, email, password) => {
    const { data, error } = await studentSupabase.auth.signUp({
      email,
      password,
      options: {
        data: {
          full_name: fullName,
        },
      },
    });
    if (error) throw error;
    return data;
  };

  const signIn = async (email, password) => {
    const { data, error } = await studentSupabase.auth.signInWithPassword({
      email,
      password,
    });
    if (error) throw error;
    return data;
  };

  const signOut = async () => {
    try {
      await studentSupabase.auth.signOut();
    } catch (err) {
      console.warn('Error signing out student:', err);
    } finally {
      setSession(null);
      setUser(null);
      setRole(null);
    }
  };

  const value = {
    session,
    user,
    role,
    loading,
    signUp,
    signIn,
    signOut,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

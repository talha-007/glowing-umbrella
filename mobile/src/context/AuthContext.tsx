import {

  createContext,

  useCallback,

  useContext,

  useEffect,

  useMemo,

  useState,

  type ReactNode,

} from 'react';

import { Alert } from 'react-native';

import * as Linking from 'expo-linking';

import type { Session, User } from '@supabase/supabase-js';

import { handleAuthCallbackUrl } from '../lib/authLinking';

import { supabase } from '../lib/supabase';

import {

  fetchProfile,

  fetchShop,

  signIn as authSignIn,

  signOut as authSignOut,

  signUp as authSignUp,

} from '../services/auth';

import type { Profile, Shop } from '../types/database';



type AuthState = {

  session: Session | null;

  user: User | null;

  profile: Profile | null;

  shop: Shop | null;

  loading: boolean;

  refreshProfile: () => Promise<void>;

  signIn: (email: string, password: string) => Promise<void>;

  signUp: (params: { email: string; password: string }) => Promise<{ needsEmailConfirmation: boolean }>;

  signOut: () => Promise<void>;

};



const AuthContext = createContext<AuthState | null>(null);



export function AuthProvider({ children }: { children: ReactNode }) {

  const [session, setSession] = useState<Session | null>(null);

  const [user, setUser] = useState<User | null>(null);

  const [profile, setProfile] = useState<Profile | null>(null);

  const [shop, setShop] = useState<Shop | null>(null);

  const [loading, setLoading] = useState(true);



  const loadUserData = useCallback(async (userId: string) => {

    const p = await fetchProfile(userId);

    setProfile(p);

    if (p?.shop_id) {

      const s = await fetchShop(p.shop_id);

      setShop(s);

    } else {

      setShop(null);

    }

  }, []);



  const refreshProfile = useCallback(async () => {

    if (!user?.id) return;

    await loadUserData(user.id);

  }, [user?.id, loadUserData]);



  useEffect(() => {

    supabase.auth.getSession().then(({ data }) => {

      setSession(data.session);

      setUser(data.session?.user ?? null);

      setLoading(false);

    });



    const { data: sub } = supabase.auth.onAuthStateChange((_event, nextSession) => {

      setSession(nextSession);

      setUser(nextSession?.user ?? null);

    });



    return () => sub.subscription.unsubscribe();

  }, []);



  useEffect(() => {

    const onUrl = async (url: string | null) => {

      if (!url) return;

      try {

        const handled = await handleAuthCallbackUrl(url);

        if (handled) {

          const { data } = await supabase.auth.getSession();

          setSession(data.session);

          setUser(data.session?.user ?? null);

        }

      } catch (err) {

        const msg = err instanceof Error ? err.message : 'Could not complete sign in from link';

        Alert.alert('Email link', msg);

      }

    };



    Linking.getInitialURL().then(onUrl);

    const sub = Linking.addEventListener('url', (event) => onUrl(event.url));

    return () => sub.remove();

  }, []);



  useEffect(() => {

    if (!user?.id) {

      setProfile(null);

      setShop(null);

      return;

    }

    loadUserData(user.id).catch(console.error);

  }, [user?.id, loadUserData]);



  const signIn = useCallback(async (email: string, password: string) => {

    await authSignIn(email, password);

  }, []);



  const signUp = useCallback(async (input: { email: string; password: string }) => {
    const email = (input?.email ?? '').trim();
    const password = input?.password ?? '';
    if (!email) throw new Error('Email is required');
    if (!password) throw new Error('Password is required');
    const result = await authSignUp({ email, password });
    return { needsEmailConfirmation: result.needsEmailConfirmation };
  }, []);



  const signOut = useCallback(async () => {

    await authSignOut();

    setProfile(null);

    setShop(null);

  }, []);



  const value = useMemo(

    () => ({

      session,

      user,

      profile,

      shop,

      loading,

      refreshProfile,

      signIn,

      signUp,

      signOut,

    }),

    [session, user, profile, shop, loading, refreshProfile, signIn, signUp, signOut],

  );



  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;

}



export function useAuth() {

  const ctx = useContext(AuthContext);

  if (!ctx) throw new Error('useAuth must be used within AuthProvider');

  return ctx;

}


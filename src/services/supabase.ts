import 'react-native-url-polyfill/auto';
import { createClient, processLock } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { accessFetch, accessMode, publicEndpoint } from './access';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL?.trim() ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY?.trim() ?? '';
const redirect = process.env.EXPO_PUBLIC_EMAIL_REDIRECT_URL?.trim();
export const emailRedirectTo = redirect && publicEndpoint(redirect) ? redirect : undefined;
export const mode = redirect && !emailRedirectTo ? 'invalid' : accessMode(url, key);

export const supabase = mode === 'connected' ? createClient(url, key, {
  global: {fetch: accessFetch},
  auth: {
    storage: {
      getItem: name => SecureStore.getItemAsync(name),
      setItem: (name, value) => SecureStore.setItemAsync(name, value),
      removeItem: name => SecureStore.deleteItemAsync(name),
    },
    lock: processLock,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
}) : null;

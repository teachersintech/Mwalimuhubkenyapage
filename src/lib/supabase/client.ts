import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseRuntimeConfig } from './config.ts';

let cachedClient: SupabaseClient | null = null;

export function isSupabaseConfigured(): boolean {
  return getSupabaseRuntimeConfig().isConfigured;
}

/**
 * Returns the browser-safe Supabase client (public anon key only) when valid environment config is supplied.
 * Returns null when VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY are missing or not valid HTTP(S) URLs.
 */
export function getSupabaseClient(): SupabaseClient | null {
  const config = getSupabaseRuntimeConfig();
  if (!config.isConfigured) {
    return null;
  }

  if (!cachedClient) {
    try {
      cachedClient = createClient(config.url, config.anonKey, {
        auth: {
          flowType: 'pkce',
          autoRefreshToken: true,
          persistSession: true,
          detectSessionInUrl: true,
        },
      });
    } catch {
      return null;
    }
  }

  return cachedClient;
}

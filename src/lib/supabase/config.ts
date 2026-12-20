export interface SupabaseRuntimeConfig {
  url: string;
  anonKey: string;
  isConfigured: boolean;
}

export function normalizeSupabaseUrl(raw: string): string {
  const cleaned = raw.trim().replace(/^["']|["']$/g, '').replace(/\/+$/, '');
  if (!cleaned || cleaned.startsWith('MY_')) return '';
  if (/^[a-z0-9]{15,32}$/i.test(cleaned)) {
    return `https://${cleaned}.supabase.co`;
  }
  return cleaned;
}

function isValidHttpUrl(candidate: string): boolean {
  if (!candidate || candidate.startsWith('MY_')) return false;
  try {
    const parsed = new URL(candidate);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

/**
 * Reads public Supabase connection settings from Vite environment variables.
 * Never store service-role keys, database passwords, or payment secrets in VITE_* variables.
 */
export function getSupabaseRuntimeConfig(): SupabaseRuntimeConfig {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const url = normalizeSupabaseUrl(env.VITE_SUPABASE_URL ?? '');
  const anonKey = (
    env.VITE_SUPABASE_ANON_KEY ??
    env.VITE_SUPABASE_PUBLISHABLE_KEY ??
    ''
  )
    .trim()
    .replace(/^["']|["']$/g, '');

  const valid =
    isValidHttpUrl(url) &&
    anonKey.length >= 20 &&
    !anonKey.startsWith('MY_');

  return {
    url,
    anonKey,
    isConfigured: valid,
  };
}

export const DEFAULT_MWALIMU_HUB_TOOL_URL = 'https://www.mwalimuhubtool.online/';

export function getMwalimuHubToolUrl(): string {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env ?? {};
  const raw = (env.VITE_MWALIMU_HUB_TOOL_URL ?? '').trim().replace(/^["']|["']$/g, '');
  return isValidHttpUrl(raw) ? raw : DEFAULT_MWALIMU_HUB_TOOL_URL;
}

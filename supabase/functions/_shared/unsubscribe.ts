export interface UnsubscribeTokenPayload {
  email: string;
  lang: 'en' | 'sw';
  iat: number;
  exp: number;
  v: 1;
}

const DEFAULT_TTL_SECONDS = 180 * 24 * 60 * 60; // 180 days

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
}

function fromBase64Url(input: string): Uint8Array {
  const normalized = input.replaceAll('-', '+').replaceAll('_', '/');
  const padLength = (4 - (normalized.length % 4)) % 4;
  const padded = normalized + '='.repeat(padLength);
  const binary = atob(padded);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function timingSafeEqualStr(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

async function signHmacBase64Url(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data));
  return toBase64Url(new Uint8Array(sig));
}

export function getUnsubscribeSecretFromEnv(): string {
  const denoEnv = (globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno?.env;
  const secret =
    denoEnv?.get('EMAIL_UNSUBSCRIBE_SECRET')?.trim() ||
    denoEnv?.get('PAYMENT_WEBHOOK_SECRET')?.trim() ||
    denoEnv?.get('SUPABASE_SERVICE_ROLE_KEY')?.trim() ||
    '';
  if (!secret) {
    throw new Error(
      'EMAIL_UNSUBSCRIBE_SECRET (or PAYMENT_WEBHOOK_SECRET / SUPABASE_SERVICE_ROLE_KEY) must be configured in Edge Function Secrets.',
    );
  }
  return secret;
}

export async function createUnsubscribeToken(
  emailRaw: string,
  preferredLanguage: 'en' | 'sw',
  secret: string,
  ttlSeconds = DEFAULT_TTL_SECONDS,
): Promise<string> {
  const email = emailRaw.trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error('Valid email is required to generate an unsubscribe token.');
  }
  const nowSec = Math.floor(Date.now() / 1000);
  const payload: UnsubscribeTokenPayload = {
    email,
    lang: preferredLanguage === 'sw' ? 'sw' : 'en',
    iat: nowSec,
    exp: nowSec + ttlSeconds,
    v: 1,
  };
  const encoded = toBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  const sig = await signHmacBase64Url(secret, encoded);
  return `${encoded}.${sig}`;
}

export async function verifyUnsubscribeToken(
  token: string,
  secret: string,
  nowSec = Math.floor(Date.now() / 1000),
): Promise<{
  valid: boolean;
  email?: string;
  lang?: 'en' | 'sw';
  error?: string;
}> {
  const trimmed = token.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) {
    return { valid: false, error: 'Malformed unsubscribe token.' };
  }
  const [encoded, providedSig] = parts;
  const expectedSig = await signHmacBase64Url(secret, encoded);
  if (!timingSafeEqualStr(providedSig, expectedSig)) {
    return { valid: false, error: 'Invalid or tampered unsubscribe signature.' };
  }

  try {
    const json = new TextDecoder().decode(fromBase64Url(encoded));
    const parsed = JSON.parse(json) as Partial<UnsubscribeTokenPayload>;
    if (
      parsed.v !== 1 ||
      typeof parsed.email !== 'string' ||
      !parsed.email.includes('@') ||
      typeof parsed.exp !== 'number'
    ) {
      return { valid: false, error: 'Invalid unsubscribe token payload.' };
    }
    if (nowSec > parsed.exp) {
      return { valid: false, error: 'Unsubscribe link has expired.' };
    }
    return {
      valid: true,
      email: parsed.email.trim().toLowerCase(),
      lang: parsed.lang === 'sw' ? 'sw' : 'en',
    };
  } catch {
    return { valid: false, error: 'Unable to decode unsubscribe token.' };
  }
}

export function buildSafeSiteBaseUrl(candidate?: string): string {
  const denoEnv = (globalThis as { Deno?: { env: { get(k: string): string | undefined } } }).Deno?.env;
  const raw = (candidate || denoEnv?.get('APP_URL') || 'https://mwalimuhub.org').trim();
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.origin;
    }
  } catch {
    // fall through
  }
  return 'https://mwalimuhub.org';
}

export function buildUnsubscribeUrl(
  baseUrl: string,
  lang: 'en' | 'sw',
  token: string,
): string {
  const origin = buildSafeSiteBaseUrl(baseUrl);
  return `${origin}/${lang === 'sw' ? 'sw' : 'en'}/unsubscribe?token=${encodeURIComponent(token)}`;
}

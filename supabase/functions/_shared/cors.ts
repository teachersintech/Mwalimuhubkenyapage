const defaultHeaders = {
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-webhook-signature, stripe-signature',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  Vary: 'Origin',
};

export function buildCorsHeaders(requestOrigin: string | null): Record<string, string> {
  const allowedRaw = (Deno.env.get('ALLOWED_ORIGINS') ?? Deno.env.get('APP_URL') ?? '').trim();
  const allowedList = allowedRaw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const originAllowed =
    requestOrigin && (allowedList.length === 0 || allowedList.includes(requestOrigin));

  return {
    ...defaultHeaders,
    ...(originAllowed ? { 'Access-Control-Allow-Origin': requestOrigin } : {}),
  };
}

export function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  });
}

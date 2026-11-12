import { createRemoteJWKSet, jwtVerify } from 'jose';
import { createHandler } from './core.mjs';

const jwks = createRemoteJWKSet(new URL('https://oidc.vercel.com/.well-known/jwks'));

Deno.serve(createHandler({
  async verifyToken(token: string) {
    const { payload } = await jwtVerify(token, jwks, {
      issuer: ['https://oidc.vercel.com/themonsteredu', 'https://oidc.vercel.com'],
      audience: 'https://vercel.com/themonsteredu',
      algorithms: ['RS256'],
      requiredClaims: ['exp', 'iat', 'sub', 'owner_id', 'project_id', 'environment'],
      maxTokenAge: '65m',
    });
    return payload;
  },
  async readKey() {
    const base = Deno.env.get('SUPABASE_URL');
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    if (!base || !serviceKey) throw new Error('Missing server configuration');
    const response = await fetch(`${base}/rest/v1/app_secrets?key=eq.anthropic_api_key&select=value&limit=1`, {
      headers: { apikey: serviceKey, Authorization: `Bearer ${serviceKey}`, 'Accept-Profile': 'moalab' },
      cache: 'no-store', signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error('Settings unavailable');
    const rows = await response.json();
    return rows[0]?.value ?? null;
  },
}));

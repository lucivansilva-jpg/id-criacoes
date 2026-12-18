import type { Config, Context } from '@netlify/functions';
import {
  createNetlifyBridgeConfigFromEnv,
  verifyAdminFirebaseToken
} from '../../src/payments/netlifyInfinitePayBridge';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

function isSafePhotoUrl(raw?: string): string {
  if (!raw) return '';
  try {
    const parsed = new URL(raw.trim());
    return parsed.protocol === 'https:' ? parsed.toString() : '';
  } catch {
    return '';
  }
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ success: false, error: 'Método não permitido.' }, 405);
  }

  let authHeader = req.headers.get('authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    let body: Record<string, unknown> = {};
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ success: false, error: 'ID Token do Firebase não informado.' }, 401);
    }

    const bodyToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
    if (!bodyToken) {
      return jsonResponse({ success: false, error: 'ID Token do Firebase não informado.' }, 401);
    }
    authHeader = `Bearer ${bodyToken}`;
  }

  const envConfig = createNetlifyBridgeConfigFromEnv();
  const authResult = await verifyAdminFirebaseToken(authHeader, envConfig);
  if (authResult.ok === false) {
    return jsonResponse({ success: false, error: authResult.message }, authResult.statusCode);
  }

  return jsonResponse(
    {
      success: true,
      verified: true,
      user: {
        email: authResult.email,
        name: authResult.displayName || 'Lucivan Silva',
        avatarUrl: isSafePhotoUrl(authResult.photoUrl),
        authenticatedAt: new Date().toISOString()
      }
    },
    200
  );
}

export const config: Config = {
  method: 'POST'
};

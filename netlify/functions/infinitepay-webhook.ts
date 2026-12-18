import type { Config, Context } from '@netlify/functions';
import { createRuntimeNetlifyBridgeService } from '../../src/payments/netlifyInfinitePayBridge';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store'
    }
  });
}

export default async function handler(req: Request, _context: Context): Promise<Response> {
  if (req.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Método não permitido.' }, 405);
  }

  let rawPayload = '';
  try {
    rawPayload = await req.text();
  } catch {
    return jsonResponse({ ok: false, message: 'Falha ao ler payload.' }, 400);
  }

  const signatureHeader =
    req.headers.get('x-infinitepay-signature') ||
    req.headers.get('x-hub-signature-256') ||
    undefined;

  try {
    const bridge = createRuntimeNetlifyBridgeService();
    const result = await bridge.handleWebhookNotification({
      rawPayload,
      signatureHeader
    });

    return jsonResponse(result, result.statusCode);
  } catch {
    return jsonResponse(
      {
        ok: false,
        message: 'Erro interno ao processar webhook.'
      },
      500
    );
  }
}

export const config: Config = {
  method: 'POST'
};

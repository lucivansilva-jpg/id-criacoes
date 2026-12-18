import type { Config, Context } from '@netlify/functions';
import {
  createNetlifyBridgeConfigFromEnv,
  createRuntimeNetlifyBridgeService,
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

export default async function handler(req: Request, _context: Context): Promise<Response> {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return jsonResponse({ ok: false, message: 'Método não permitido.' }, 405);
  }

  const envConfig = createNetlifyBridgeConfigFromEnv();
  const authResult = await verifyAdminFirebaseToken(req.headers.get('authorization'), envConfig);
  if (authResult.ok === false) {
    return jsonResponse({ ok: false, message: authResult.message }, authResult.statusCode);
  }

  try {
    const bridge = createRuntimeNetlifyBridgeService();

    if (req.method === 'GET') {
      const orders = await bridge.listOrdersForAdmin(50, authResult.email);
      return jsonResponse({ ok: true, orders }, 200);
    }

    let body: Record<string, unknown>;
    try {
      body = (await req.json()) as Record<string, unknown>;
    } catch {
      return jsonResponse({ ok: false, message: 'Corpo JSON inválido.' }, 400);
    }

    const orderCode = String(body.orderCode || body.order_nsu || '').trim();
    const transactionNsu = String(body.transactionNsu || body.transaction_nsu || '').trim();
    const slug = String(body.slug || body.invoice_slug || '').trim() || undefined;

    const result = await bridge.confirmOrderViaPaymentCheck({
      orderCode,
      transactionNsu,
      slug,
      allowStoredSlugFallback: true,
      confirmedByEmail: authResult.email
    });

    if (result.ok === false) {
      return jsonResponse(result, result.statusCode);
    }

    return jsonResponse(result, 200);
  } catch (err) {
    if (err instanceof Error && err.message === 'OWNER_AUTH_REQUIRED') {
      return jsonResponse(
        {
          ok: false,
          message: 'Acesso restrito ao proprietário autenticado.'
        },
        403
      );
    }
    return jsonResponse(
      {
        ok: false,
        message: 'Erro interno na conciliação de pedidos.'
      },
      500
    );
  }
}

export const config: Config = {
  method: ['GET', 'POST']
};

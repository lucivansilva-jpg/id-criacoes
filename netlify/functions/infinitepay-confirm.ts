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

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return jsonResponse({ ok: false, message: 'Corpo JSON inválido.' }, 400);
  }

  const orderCode = String(body.orderCode || body.order_nsu || '').trim();
  const transactionNsu = String(body.transactionNsu || body.transaction_nsu || '').trim();
  const slug = String(body.slug || body.invoice_slug || '').trim();

  if (!orderCode) {
    return jsonResponse(
      {
        ok: false,
        status: 'pending_verification',
        code: 'MISSING_VERIFICATION_PARAMS',
        message: 'Identificador do pedido (order_nsu) é obrigatório.'
      },
      400
    );
  }

  try {
    const bridge = createRuntimeNetlifyBridgeService();
    const hint = await bridge.recordReturnHint({ orderCode });

    if (hint.status === 'confirmed') {
      return jsonResponse(
        {
          ok: true,
          alreadyConfirmed: true,
          status: 'confirmed',
          orderCode,
          emailAutomatedActive: false,
          deliveryFunctionActive: false,
          message: hint.message
        },
        200
      );
    }

    if (!hint.ok && hint.statusCode === 404) {
      return jsonResponse(hint, 404);
    }

    if (!transactionNsu || !slug) {
      return jsonResponse(hint, 202);
    }

    const result = await bridge.confirmOrderViaPaymentCheck({
      orderCode,
      transactionNsu,
      slug
    });

    if (result.ok === false) {
      return jsonResponse(result, result.statusCode);
    }

    return jsonResponse(result, 200);
  } catch {
    return jsonResponse(
      {
        ok: false,
        status: 'pending_verification',
        message: 'Erro interno ao verificar pagamento oficialmente.'
      },
      500
    );
  }
}

export const config: Config = {
  method: 'POST'
};

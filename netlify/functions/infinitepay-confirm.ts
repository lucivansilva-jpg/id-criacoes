import type { Config, Context } from '@netlify/functions';
import {
  BUYER_PENDING_CONFIRMATION_MESSAGE,
  createRuntimeNetlifyBridgeService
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

/**
 * Retorno do comprador NUNCA confirma pagamento automaticamente.
 * Registra apenas sinalização pendente (e dicas sanitizadas se vierem na URL)
 * exibindo "Aguardando confirmação em até 24 horas".
 * A confirmação é exclusiva do proprietário autenticado via /api/infinitepay/reconcile.
 */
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
        message: BUYER_PENDING_CONFIRMATION_MESSAGE,
        emailAutomatedActive: false,
        deliveryFunctionActive: false
      },
      400
    );
  }

  try {
    const bridge = createRuntimeNetlifyBridgeService();
    const hint = await bridge.recordReturnHint({
      orderCode,
      transactionNsu,
      slug
    });

    if (hint.status === 'confirmed') {
      return jsonResponse(
        {
          ok: true,
          status: 'confirmed',
          orderCode,
          emailAutomatedActive: false,
          deliveryFunctionActive: false,
          message: 'Pagamento confirmado pela ID Criações.'
        },
        200
      );
    }

    if (!hint.ok && hint.statusCode === 404) {
      return jsonResponse(hint, 404);
    }

    return jsonResponse(
      {
        ok: true,
        status: hint.status,
        orderCode: hint.orderCode || orderCode,
        emailAutomatedActive: false,
        deliveryFunctionActive: false,
        message: BUYER_PENDING_CONFIRMATION_MESSAGE
      },
      202
    );
  } catch {
    return jsonResponse(
      {
        ok: false,
        status: 'pending_verification',
        message: BUYER_PENDING_CONFIRMATION_MESSAGE,
        emailAutomatedActive: false,
        deliveryFunctionActive: false
      },
      500
    );
  }
}

export const config: Config = {
  method: 'POST'
};

import type { Config, Context } from '@netlify/functions';
import { COMPANY_TENANT_ID } from '../../src/payments/infinitePayCheckout';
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

  let body: Record<string, any>;
  try {
    body = (await req.json()) as Record<string, any>;
  } catch {
    return jsonResponse({ ok: false, message: 'Corpo JSON inválido.' }, 400);
  }

  try {
    const bridge = createRuntimeNetlifyBridgeService();
    const result = await bridge.createSiteEssencialOrderAndLink({
      companyTenantId:
        typeof body.companyTenantId === 'string' && body.companyTenantId.trim()
          ? body.companyTenantId.trim()
          : COMPANY_TENANT_ID,
      serviceId: String(body.serviceId || ''),
      proposalId: String(body.proposalId || ''),
      idempotencyKey: String(body.idempotencyKey || ''),
      clientExpectedAmountCents:
        typeof body.clientExpectedAmountCents === 'number'
          ? body.clientExpectedAmountCents
          : undefined,
      customer: {
        name: String(body.customer?.name || ''),
        email: String(body.customer?.email || '')
      },
      acceptance: {
        contractAccepted: Boolean(body.acceptance?.contractAccepted),
        totalAccepted: Boolean(body.acceptance?.totalAccepted),
        conditionsReviewed: Boolean(body.acceptance?.conditionsReviewed),
        supplierIdentityConfirmed: Boolean(body.acceptance?.supplierIdentityConfirmed),
        acceptedTotalCents: Number(body.acceptance?.acceptedTotalCents),
        acceptedAt: String(body.acceptance?.acceptedAt || '')
      }
    });

    if (result.ok === false) {
      return jsonResponse(result, result.statusCode);
    }

    return jsonResponse(result, 200);
  } catch {
    return jsonResponse(
      {
        ok: false,
        code: 'INTERNAL_ERROR',
        message: 'Erro interno ao criar pedido do Site Essencial.'
      },
      500
    );
  }
}

export const config: Config = {
  method: 'POST'
};

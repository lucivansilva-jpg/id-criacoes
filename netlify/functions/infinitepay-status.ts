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
  if (req.method !== 'GET') {
    return jsonResponse({ ok: false, message: 'Método não permitido.' }, 405);
  }

  try {
    const bridge = createRuntimeNetlifyBridgeService();
    const readiness = await bridge.evaluateReadiness();
    return jsonResponse(readiness, 200);
  } catch {
    return jsonResponse(
      {
        ready: false,
        enabled: false,
        emailAutomatedActive: false,
        deliveryFunctionActive: false,
        blockers: ['Falha ao verificar prontidão no servidor.']
      },
      500
    );
  }
}

export const config: Config = {
  method: 'GET'
};

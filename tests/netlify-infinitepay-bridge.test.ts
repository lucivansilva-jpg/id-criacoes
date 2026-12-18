import test from 'node:test';
import assert from 'node:assert/strict';
import type { PaymentCheckPayload } from '../src/payments/infinitePayCheckout';
import { InMemoryAsyncBridgeStore } from '../src/payments/netlifyBlobsOrderStore';
import {
  AUTHORIZED_ADMIN_EMAIL,
  BUYER_PENDING_CONFIRMATION_MESSAGE,
  NetlifyInfinitePayBridgeService,
  SITE_ESSENCIAL_APPROVED_DEADLINE,
  SITE_ESSENCIAL_CURRENCY,
  SITE_ESSENCIAL_PRICE_CENTS,
  SITE_ESSENCIAL_SERVICE_ID,
  createNetlifyBridgeConfigFromEnv,
  extractSlugFromLinkResponse,
  extractWebhookIdentifiers,
  isSafeHttpsUrlWithoutPii,
  type BridgeCreateLinkPayload,
  type BridgePaymentCheckResponse,
  type BridgeTransport,
  type NetlifyBridgeConfig
} from '../src/payments/netlifyInfinitePayBridge';

function makeReadyConfig(overrides?: Partial<NetlifyBridgeConfig>): NetlifyBridgeConfig {
  return {
    enabled: true,
    handle: 'idcriacoes_tag',
    redirectUrl: 'https://idcriacoes.netlify.app/compra/retorno/',
    siteEssencialTermsApproved: true,
    siteEssencialDeadline: SITE_ESSENCIAL_APPROVED_DEADLINE,
    firebaseWebApiKey: 'test-firebase-web-key',
    authorizedAdminEmail: AUTHORIZED_ADMIN_EMAIL,
    reconciliationPanelConfigured: true,
    ...overrides
  };
}

function makeAcceptance() {
  return {
    contractAccepted: true,
    totalAccepted: true,
    conditionsReviewed: true,
    supplierIdentityConfirmed: true,
    acceptedTotalCents: SITE_ESSENCIAL_PRICE_CENTS,
    acceptedAt: '2026-12-18T10:00:00.000Z'
  };
}

function makeCustomer() {
  return {
    name: 'Comércio Teste Ltda',
    email: 'cliente@exemplo.com.br'
  };
}

test('Readiness uses handle contract without requiring API key or webhook secret/URL, and blocks when reconciliation is not operational', async () => {
  const prevEnv = { ...process.env };
  process.env.INFINITEPAY_CHECKOUT_ENABLED = 'true';
  process.env.INFINITEPAY_HANDLE = '$idcriacoes_tag';
  process.env.INFINITEPAY_REDIRECT_URL = 'https://idcriacoes.netlify.app/compra/retorno/';
  process.env.SITE_ESSENCIAL_TERMS_APPROVED = 'true';
  delete process.env.SITE_ESSENCIAL_DEADLINE;
  delete process.env.INFINITEPAY_API_KEY;
  delete process.env.INFINITEPAY_WEBHOOK_URL;
  delete process.env.INFINITEPAY_WEBHOOK_SECRET;
  delete process.env.FIREBASE_WEB_API_KEY;

  const noopTransport: BridgeTransport = {
    async createLink() {
      throw new Error('should not be called');
    },
    async checkPaymentStatus() {
      throw new Error('should not be called');
    }
  };

  // Missing FIREBASE_WEB_API_KEY -> reconciliation NOT ready -> checkout blocked!
  const persistentStore = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  const withoutReconcileAuth = new NetlifyInfinitePayBridgeService(
    createNetlifyBridgeConfigFromEnv(),
    persistentStore,
    noopTransport
  );
  const blockedReadiness = await withoutReconcileAuth.evaluateReadiness();
  assert.equal(blockedReadiness.ready, false);
  assert.equal(blockedReadiness.reconciliationReady, false);
  assert.equal(blockedReadiness.approvedDeadlineText, SITE_ESSENCIAL_APPROVED_DEADLINE);

  // With FIREBASE_WEB_API_KEY (and still NO api key, NO webhook URL/secret) -> READY!
  process.env.FIREBASE_WEB_API_KEY = 'fb-key-configured-for-test';
  const readyService = new NetlifyInfinitePayBridgeService(
    createNetlifyBridgeConfigFromEnv(),
    persistentStore,
    noopTransport
  );
  const readyState = await readyService.evaluateReadiness();

  assert.equal(readyState.ready, true);
  assert.equal(readyState.persistenceReady, true);
  assert.equal(readyState.reconciliationReady, true);
  assert.equal(readyState.emailMode, 'manual');
  assert.equal(readyState.emailAutomatedActive, false);
  assert.equal(readyState.webhookAutomatedActive, false);
  assert.equal(readyState.approvedDeadlineText, SITE_ESSENCIAL_APPROVED_DEADLINE);
  assert.ok(readyState.notices.some((n) => n.includes('Aguardando confirmação em até 24 horas')));

  // Default disabled flag keeps checkout blocked
  process.env.INFINITEPAY_CHECKOUT_ENABLED = 'false';
  const disabledService = new NetlifyInfinitePayBridgeService(
    createNetlifyBridgeConfigFromEnv(),
    persistentStore,
    noopTransport
  );
  assert.equal((await disabledService.evaluateReadiness()).ready, false);

  process.env = prevEnv;
});

test('Slug/invoice_slug extraction and PII-free HTTPS URL validation', () => {
  assert.equal(
    extractSlugFromLinkResponse(
      { url: 'https://checkout.infinitepay.io/idcriacoes_tag?l=INV_QUERY_99&order_nsu=ID-1' },
      'idcriacoes_tag'
    ),
    'INV_QUERY_99'
  );
  assert.equal(
    extractSlugFromLinkResponse({ url: 'https://checkout.infinitepay.io/pay/lnk_path_abc123' }, 'idcriacoes_tag'),
    'lnk_path_abc123'
  );
  assert.equal(
    extractSlugFromLinkResponse(
      { url: 'https://checkout.infinitepay.io/idcriacoes_tag?items=123', invoice_slug: 'INV_FIELD_1' },
      'idcriacoes_tag'
    ),
    'INV_FIELD_1'
  );

  const wh = extractWebhookIdentifiers(
    JSON.stringify({
      invoice_slug: 'INV_WH_456',
      slug: 'FALLBACK_IGNORED',
      order_nsu: 'ID-20261218-ABCD',
      transaction_nsu: 'TX-999'
    })
  );
  assert.equal(wh.invoiceSlug, 'INV_WH_456');
  assert.equal(wh.orderNsu, 'ID-20261218-ABCD');
  assert.equal(wh.transactionNsu, 'TX-999');

  assert.equal(isSafeHttpsUrlWithoutPii('https://idcriacoes.netlify.app/compra/retorno/'), true);
  assert.equal(isSafeHttpsUrlWithoutPii('http://idcriacoes.netlify.app/compra/retorno/'), false);
  assert.equal(isSafeHttpsUrlWithoutPii('https://idcriacoes.netlify.app/compra/retorno/?email=x@y.com'), false);
  assert.equal(isSafeHttpsUrlWithoutPii('https://idcriacoes.netlify.app/compra/retorno/?cpf=123'), false);
});

test('Exclusively allows Site Essencial (35000 BRL), saves BEFORE /links, and omits webhook_url when unset', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let savedBeforeLink = false;
  let capturedPayload: BridgeCreateLinkPayload | null = null;

  const transport: BridgeTransport = {
    async createLink(payload, apiKey) {
      assert.equal(apiKey, undefined);
      capturedPayload = payload;
      const before = await store.getOrderWithEtag(payload.order_nsu);
      savedBeforeLink =
        Boolean(before) &&
        before?.record.status === 'awaiting_provider_link' &&
        before?.record.amountCents === SITE_ESSENCIAL_PRICE_CENTS &&
        before?.record.currency === SITE_ESSENCIAL_CURRENCY;

      return {
        url: 'https://checkout.infinitepay.io/pay/slug-ess-1',
        slug: 'slug-ess-1',
        accountHandle: 'idcriacoes_tag'
      };
    },
    async checkPaymentStatus() {
      return { success: false, paid: false, amount: 0, paid_amount: 0 };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  const otherPlan = await service.createSiteEssencialOrderAndLink({
    serviceId: 'landing-page',
    proposalId: 'prop-lp-01',
    idempotencyKey: 'idem-lp-01',
    clientExpectedAmountCents: 80000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(otherPlan.ok, false);
  if (!otherPlan.ok) {
    assert.equal(otherPlan.code, 'ONLY_SITE_ESSENCIAL_ALLOWED');
    assert.equal(otherPlan.budgetUrl, '/orcamento/');
  }

  const created = await service.createSiteEssencialOrderAndLink({
    serviceId: SITE_ESSENCIAL_SERVICE_ID,
    proposalId: 'prop-ess-01',
    idempotencyKey: 'idem-ess-01',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(created.ok, true);
  assert.equal(savedBeforeLink, true);
  assert.ok(capturedPayload);
  assert.equal(capturedPayload!.handle, 'idcriacoes_tag');
  assert.equal(capturedPayload!.items[0].price, 35000);
  assert.deepEqual(capturedPayload!.payment_methods_enabled, ['pix', 'credit_card']);
  assert.equal('webhook_url' in capturedPayload!, false);
  if (created.ok) {
    assert.equal(created.confirmationMessage, BUYER_PENDING_CONFIRMATION_MESSAGE);
    assert.equal(created.approvedDeadlineText, SITE_ESSENCIAL_APPROVED_DEADLINE);
    assert.equal('customerEmail' in created, false);
  }
});

test('Buyer return never confirms, webhook without signature never confirms, and only Lucivan confirms via exact payment_check (even if buyer closed tab)', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let checkCalls = 0;
  let paymentCheckMode: 'underpaid' | 'overpaid_fee' | 'wrong_slug' | 'valid' = 'valid';

  const transport: BridgeTransport = {
    async createLink(payload) {
      const slug = `slug-${payload.order_nsu}`;
      return {
        url: `https://checkout.infinitepay.io/pay/${slug}`,
        slug,
        accountHandle: 'idcriacoes_tag'
      };
    },
    async checkPaymentStatus(payload: PaymentCheckPayload): Promise<BridgePaymentCheckResponse> {
      checkCalls += 1;
      if (paymentCheckMode === 'underpaid') {
        return { success: true, paid: true, amount: 35000, paid_amount: 34999 };
      }
      if (paymentCheckMode === 'overpaid_fee') {
        return { success: true, paid: true, amount: 35000, paid_amount: 37950 };
      }
      if (paymentCheckMode === 'wrong_slug') {
        return {
          success: true,
          paid: true,
          amount: 35000,
          paid_amount: 35000,
          slug: 'OTHER-SLUG'
        };
      }
      return {
        success: true,
        paid: true,
        amount: 35000,
        paid_amount: 35000,
        currency: 'BRL',
        order_nsu: payload.order_nsu,
        slug: payload.slug,
        transaction_nsu: payload.transaction_nsu,
        accountHandle: 'idcriacoes_tag'
      };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  // Order 1: buyer returns with query hints, still MUST NOT confirm
  const order1 = await service.createSiteEssencialOrderAndLink({
    serviceId: SITE_ESSENCIAL_SERVICE_ID,
    proposalId: 'prop-flow-01',
    idempotencyKey: 'idem-flow-01',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  // Order 2: buyer closes tab completely (no recordReturnHint)
  const order2 = await service.createSiteEssencialOrderAndLink({
    serviceId: SITE_ESSENCIAL_SERVICE_ID,
    proposalId: 'prop-flow-02',
    idempotencyKey: 'idem-flow-02',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(order1.ok, true);
  assert.equal(order2.ok, true);
  if (!order1.ok || !order2.ok) return;

  const returnHint = await service.recordReturnHint({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-HINT-111',
    slug: order1.checkoutSlug
  });
  assert.equal(returnHint.status, 'pending_verification');
  assert.equal(returnHint.message, BUYER_PENDING_CONFIRMATION_MESSAGE);

  // Unverified webhook must NOT confirm or mark accepted
  const whRes = await service.handleWebhookNotification({
    rawPayload: JSON.stringify({
      invoice_slug: order1.checkoutSlug,
      order_nsu: order1.orderCode,
      transaction_nsu: 'TX-WH-FAKE'
    })
  });
  assert.equal(whRes.ok, false);
  assert.equal(whRes.confirmed, false);
  assert.equal(whRes.code, 'WEBHOOK_DISABLED_NO_SIGNATURE');
  assert.equal(checkCalls, 0);

  // Non-owner cannot confirm
  const strangerConfirm = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-HINT-111',
    slug: order1.checkoutSlug,
    confirmedByEmail: 'other@example.com'
  });
  assert.equal(strangerConfirm.ok, false);
  if (!strangerConfirm.ok) {
    assert.equal(strangerConfirm.code, 'OWNER_AUTH_REQUIRED');
    assert.equal(strangerConfirm.statusCode, 403);
  }
  assert.equal(checkCalls, 0);

  // Unauthenticated or different-email callers MUST NOT see buyer contacts
  await assert.rejects(
    () => service.listOrdersForAdmin(20, undefined),
    /OWNER_AUTH_REQUIRED/
  );
  await assert.rejects(
    () => service.listOrdersForAdmin(20, ''),
    /OWNER_AUTH_REQUIRED/
  );
  await assert.rejects(
    () => service.listOrdersForAdmin(20, 'other@example.com'),
    /OWNER_AUTH_REQUIRED/
  );

  // Public/non-owner responses MUST NOT expose buyer contact details
  assert.equal('customerEmail' in returnHint, false);
  assert.equal('customerName' in returnHint, false);
  assert.equal('customerEmail' in whRes, false);
  assert.equal('customerName' in whRes, false);
  const readinessPublic = await service.evaluateReadiness();
  assert.equal(JSON.stringify(readinessPublic).includes('cliente@exemplo.com.br'), false);
  assert.equal(JSON.stringify(readinessPublic).includes('Comércio Teste Ltda'), false);

  // Authenticated owner list shows codes, hints AND saved contact for manual mailto reply
  const adminList = await service.listOrdersForAdmin(20, AUTHORIZED_ADMIN_EMAIL);
  assert.equal(adminList.length, 2);
  const listedOrder1 = adminList.find((o) => o.orderCode === order1.orderCode)!;
  assert.equal(listedOrder1.hintTransactionNsu, 'TX-HINT-111');
  assert.equal(listedOrder1.customerEmail, 'cliente@exemplo.com.br');
  assert.equal(listedOrder1.customerName, 'Comércio Teste Ltda');

  // Underpayment (34999 < 35000) and wrong slug remain rejected
  paymentCheckMode = 'underpaid';
  const under = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-HINT-111',
    slug: order1.checkoutSlug,
    confirmedByEmail: AUTHORIZED_ADMIN_EMAIL
  });
  assert.equal(under.ok, false);
  if (!under.ok) assert.equal(under.code, 'VERIFICATION_MISMATCH');

  paymentCheckMode = 'wrong_slug';
  const badSlug = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-HINT-111',
    slug: order1.checkoutSlug,
    confirmedByEmail: AUTHORIZED_ADMIN_EMAIL
  });
  assert.equal(badSlug.ok, false);
  if (!badSlug.ok) assert.equal(badSlug.code, 'VERIFICATION_MISMATCH');

  // Fee pass-through (amount=35000, paid_amount=37950) is accepted by authenticated owner
  paymentCheckMode = 'overpaid_fee';
  const ok1 = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-HINT-111',
    slug: order1.checkoutSlug,
    confirmedByEmail: AUTHORIZED_ADMIN_EMAIL
  });
  assert.equal(ok1.ok, true);
  if (ok1.ok) {
    assert.equal(ok1.status, 'confirmed');
    assert.equal(ok1.confirmedBy, AUTHORIZED_ADMIN_EMAIL);
    assert.equal(ok1.amountCents, 35000);
    assert.equal(ok1.paidAmountCents, 37950);
    assert.equal(ok1.effectTriggeredCount, 1);
  }
  paymentCheckMode = 'valid';

  // Reusing TX-HINT-111 on order 2 is blocked
  const reuseTx = await service.confirmOrderViaPaymentCheck({
    orderCode: order2.orderCode,
    transactionNsu: 'TX-HINT-111',
    slug: order2.checkoutSlug,
    confirmedByEmail: AUTHORIZED_ADMIN_EMAIL
  });
  assert.equal(reuseTx.ok, false);
  if (!reuseTx.ok) assert.equal(reuseTx.code, 'TRANSACTION_ALREADY_USED');

  // Order 2 confirmed even though buyer closed the tab (no recordReturnHint)
  const ok2 = await service.confirmOrderViaPaymentCheck({
    orderCode: order2.orderCode,
    transactionNsu: 'TX-CLOSED-TAB-222',
    slug: order2.checkoutSlug,
    confirmedByEmail: AUTHORIZED_ADMIN_EMAIL
  });
  assert.equal(ok2.ok, true);
  if (ok2.ok) {
    assert.equal(ok2.status, 'confirmed');
    assert.equal(ok2.confirmedBy, AUTHORIZED_ADMIN_EMAIL);
  }

  // Replay stays idempotent with effectTriggeredCount === 1
  const replay = await service.confirmOrderViaPaymentCheck({
    orderCode: order2.orderCode,
    transactionNsu: 'TX-CLOSED-TAB-222',
    slug: order2.checkoutSlug,
    confirmedByEmail: AUTHORIZED_ADMIN_EMAIL
  });
  assert.equal(replay.ok, true);
  if (replay.ok) {
    assert.equal(replay.alreadyConfirmed, true);
    assert.equal(replay.effectTriggeredCount, 1);
  }
});

test('Reconcile GET handler blocks unauthenticated, different-email, and unverified callers with zero contact data, and checkout requires name and email without phone', async () => {
  const { default: reconcileHandler } = await import('../netlify/functions/infinitepay-reconcile');
  const prevEnv = { ...process.env };
  const prevFetch = globalThis.fetch;

  try {
    process.env.FIREBASE_WEB_API_KEY = 'mock-firebase-key-for-test';

    // 1) No login (no Authorization header) -> 401, no orders or contacts
    const noAuthReq = new Request('https://idcriacoes.netlify.app/api/infinitepay/reconcile', {
      method: 'GET'
    });
    const noAuthRes = await reconcileHandler(noAuthReq, {} as any);
    assert.equal(noAuthRes.status, 401);
    const noAuthBody = await noAuthRes.text();
    assert.equal(noAuthBody.includes('orders'), false);
    assert.equal(noAuthBody.includes('customerEmail'), false);

    // 2) Logged in as another email -> 403, no orders or contacts
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          users: [{ email: 'visitante@exemplo.com.br', emailVerified: true }]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    const otherUserReq = new Request('https://idcriacoes.netlify.app/api/infinitepay/reconcile', {
      method: 'GET',
      headers: { Authorization: 'Bearer fake-token-other-user' }
    });
    const otherUserRes = await reconcileHandler(otherUserReq, {} as any);
    assert.equal(otherUserRes.status, 403);
    const otherUserBody = await otherUserRes.text();
    assert.equal(otherUserBody.includes('orders'), false);
    assert.equal(otherUserBody.includes('customerEmail'), false);

    // 3) Owner email but emailVerified === false -> 403, no orders or contacts
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          users: [{ email: AUTHORIZED_ADMIN_EMAIL, emailVerified: false }]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    const unverifiedReq = new Request('https://idcriacoes.netlify.app/api/infinitepay/reconcile', {
      method: 'GET',
      headers: { Authorization: 'Bearer fake-token-unverified' }
    });
    const unverifiedRes = await reconcileHandler(unverifiedReq, {} as any);
    assert.equal(unverifiedRes.status, 403);
    const unverifiedBody = await unverifiedRes.text();
    assert.equal(unverifiedBody.includes('orders'), false);
    assert.equal(unverifiedBody.includes('customerEmail'), false);

    // 4) Checkout enforces name + email (without requiring phone) before creating link
    const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
    let linkCalled = false;
    const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, {
      async createLink() {
        linkCalled = true;
        return { url: 'https://checkout.infinitepay.io/pay/should-not-run', slug: 'should-not-run' };
      },
      async checkPaymentStatus() {
        return { success: false, paid: false, amount: 0, paid_amount: 0 };
      }
    });

    const missingName = await service.createSiteEssencialOrderAndLink({
      serviceId: SITE_ESSENCIAL_SERVICE_ID,
      proposalId: 'prop-noname-01',
      idempotencyKey: 'idem-noname-01',
      clientExpectedAmountCents: 35000,
      customer: { name: ' ', email: 'cliente@exemplo.com.br' },
      acceptance: makeAcceptance()
    });
    assert.equal(missingName.ok, false);
    if (!missingName.ok) assert.equal(missingName.code, 'CUSTOMER_DATA_REQUIRED');

    const missingEmail = await service.createSiteEssencialOrderAndLink({
      serviceId: SITE_ESSENCIAL_SERVICE_ID,
      proposalId: 'prop-noemail-01',
      idempotencyKey: 'idem-noemail-01',
      clientExpectedAmountCents: 35000,
      customer: { name: 'Empresa Sem Email', email: 'invalido' },
      acceptance: makeAcceptance()
    });
    assert.equal(missingEmail.ok, false);
    if (!missingEmail.ok) assert.equal(missingEmail.code, 'CUSTOMER_DATA_REQUIRED');
    assert.equal(linkCalled, false);
  } finally {
    globalThis.fetch = prevFetch;
    process.env = prevEnv;
  }
});

test('admin-verify-firebase Netlify Function enforces verified owner token without fake tokens or bypasses', async () => {
  const { default: verifyAdminHandler } = await import('../netlify/functions/admin-verify-firebase');
  const prevEnv = { ...process.env };
  const prevFetch = globalThis.fetch;

  try {
    process.env.FIREBASE_WEB_API_KEY = 'mock-firebase-key-for-test';

    // 0) Wrong method -> 405
    const getRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', { method: 'GET' }),
      {} as any
    );
    assert.equal(getRes.status, 405);

    // 1) Missing token (no header, no body) -> 401
    const noTokenRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({})
      }),
      {} as any
    );
    assert.equal(noTokenRes.status, 401);
    const noTokenData = (await noTokenRes.json()) as { success?: boolean };
    assert.equal(noTokenData.success, false);

    // 2) Body with email/password bypass attempt without token -> 401
    const bypassRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: AUTHORIZED_ADMIN_EMAIL, password: 'fake' })
      }),
      {} as any
    );
    assert.equal(bypassRes.status, 401);

    // 3) Invalid/expired token -> 401
    globalThis.fetch = async () =>
      new Response(JSON.stringify({ error: { message: 'INVALID_ID_TOKEN' } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      });
    const invalidRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', {
        method: 'POST',
        headers: { Authorization: 'Bearer expired-token' }
      }),
      {} as any
    );
    assert.equal(invalidRes.status, 401);

    // 4) Different email -> 403
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          users: [{ email: 'outra.conta@exemplo.com.br', emailVerified: true, displayName: 'Outro' }]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    const otherRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-other' }
      }),
      {} as any
    );
    assert.equal(otherRes.status, 403);
    const otherData = (await otherRes.json()) as { success?: boolean };
    assert.equal(otherData.success, false);

    // 5) Owner email but emailVerified === false -> 403
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          users: [{ email: AUTHORIZED_ADMIN_EMAIL, emailVerified: false }]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    const unverifiedRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', {
        method: 'POST',
        headers: { Authorization: 'Bearer token-unverified' }
      }),
      {} as any
    );
    assert.equal(unverifiedRes.status, 403);

    // 6) Verified owner via Bearer header -> 200, no fake token returned, unsafe photoUrl stripped
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          users: [
            {
              email: AUTHORIZED_ADMIN_EMAIL,
              emailVerified: true,
              displayName: 'Lucivan Silva',
              photoUrl: 'javascript:alert(1)'
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    const okRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid-owner-id-token' }
      }),
      {} as any
    );
    assert.equal(okRes.status, 200);
    const okData = (await okRes.json()) as {
      success: boolean;
      verified: boolean;
      user: Record<string, unknown>;
    };
    assert.equal(okData.success, true);
    assert.equal(okData.verified, true);
    assert.equal(okData.user.email, AUTHORIZED_ADMIN_EMAIL);
    assert.equal(okData.user.name, 'Lucivan Silva');
    assert.equal(okData.user.avatarUrl, '');
    assert.equal('token' in okData.user, false);

    // 7) Verified owner via JSON body { idToken } (fallback compat) -> 200
    globalThis.fetch = async () =>
      new Response(
        JSON.stringify({
          users: [
            {
              email: AUTHORIZED_ADMIN_EMAIL,
              emailVerified: true,
              displayName: 'Lucivan Silva',
              photoUrl: 'https://lh3.googleusercontent.com/photo.jpg'
            }
          ]
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    const bodyOkRes = await verifyAdminHandler(
      new Request('https://idcriacoes.netlify.app/api/admin/verify-firebase', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: 'valid-owner-body-token' })
      }),
      {} as any
    );
    assert.equal(bodyOkRes.status, 200);
    const bodyOkData = (await bodyOkRes.json()) as {
      success: boolean;
      user: Record<string, unknown>;
    };
    assert.equal(bodyOkData.success, true);
    assert.equal(bodyOkData.user.avatarUrl, 'https://lh3.googleusercontent.com/photo.jpg');
    assert.equal('token' in bodyOkData.user, false);
  } finally {
    globalThis.fetch = prevFetch;
    process.env = prevEnv;
  }
});

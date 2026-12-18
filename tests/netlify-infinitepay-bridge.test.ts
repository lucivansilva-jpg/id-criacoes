import test from 'node:test';
import assert from 'node:assert/strict';
import type { CreateInfinitePayLinkPayload, PaymentCheckPayload } from '../src/payments/infinitePayCheckout';
import { InMemoryAsyncBridgeStore } from '../src/payments/netlifyBlobsOrderStore';
import {
  NetlifyInfinitePayBridgeService,
  SITE_ESSENCIAL_CURRENCY,
  SITE_ESSENCIAL_PRICE_CENTS,
  SITE_ESSENCIAL_SERVICE_ID,
  createNetlifyBridgeConfigFromEnv,
  extractSlugFromLinkResponse,
  extractWebhookIdentifiers,
  isSafeHttpsUrlWithoutPii,
  type BridgePaymentCheckResponse,
  type BridgeTransport,
  type NetlifyBridgeConfig
} from '../src/payments/netlifyInfinitePayBridge';

function makeReadyConfig(overrides?: Partial<NetlifyBridgeConfig>): NetlifyBridgeConfig {
  return {
    enabled: true,
    handle: 'idcriacoes_tag',
    apiKey: 'srv_test_key',
    webhookSecret: 'whsec_test_secret_123',
    redirectUrl: 'https://idcriacoes.netlify.app/compra/retorno/',
    webhookUrl: 'https://idcriacoes.netlify.app/api/infinitepay/webhook',
    siteEssencialTermsApproved: true,
    siteEssencialDeadline: '48h a 72h úteis após recebimento dos materiais básicos',
    emailTransportConfigured: false,
    deliveryFunctionConfigured: false,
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

test('Readiness gate: blocks missing mandatory gates, while manual email does NOT block checkout', async () => {
  const prevEnv = { ...process.env };
  process.env.INFINITEPAY_CHECKOUT_ENABLED = 'true';
  process.env.INFINITEPAY_HANDLE = 'idcriacoes_tag';
  process.env.INFINITEPAY_API_KEY = 'key';
  process.env.INFINITEPAY_WEBHOOK_SECRET = 'sec';
  process.env.INFINITEPAY_REDIRECT_URL = 'https://idcriacoes.netlify.app/compra/retorno/';
  process.env.INFINITEPAY_WEBHOOK_URL = 'https://idcriacoes.netlify.app/api/infinitepay/webhook';
  process.env.EMAIL_TRANSPORTER_APPROVED = 'false';
  process.env.SITE_ESSENCIAL_TERMS_APPROVED = 'false';
  process.env.SITE_ESSENCIAL_DEADLINE = '';

  const nonPersistentStore = new InMemoryAsyncBridgeStore({ simulatePersistent: false, healthy: false });
  const noopTransport: BridgeTransport = {
    async createLink() {
      throw new Error('should not be called');
    },
    async checkPaymentStatus() {
      throw new Error('should not be called');
    }
  };

  // Still blocked when terms/deadline and persistent Blobs are missing
  const blockedService = new NetlifyInfinitePayBridgeService(
    createNetlifyBridgeConfigFromEnv(),
    nonPersistentStore,
    noopTransport
  );
  const blockedReadiness = await blockedService.evaluateReadiness();
  assert.equal(blockedReadiness.ready, false);
  assert.equal(blockedReadiness.termsApproved, false);
  assert.equal(blockedReadiness.emailAutomatedActive, false);
  assert.equal(blockedReadiness.webhookAutomatedActive, false);

  // Ready when mandatory gates pass even with manual email (emailTransportConfigured = false)
  process.env.SITE_ESSENCIAL_TERMS_APPROVED = 'true';
  process.env.SITE_ESSENCIAL_DEADLINE = '48h a 72h úteis';
  const persistentStore = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  const readyService = new NetlifyInfinitePayBridgeService(
    createNetlifyBridgeConfigFromEnv(),
    persistentStore,
    noopTransport
  );
  const readyState = await readyService.evaluateReadiness();

  assert.equal(readyState.ready, true);
  assert.equal(readyState.emailMode, 'manual');
  assert.equal(readyState.emailAutomatedActive, false);
  assert.equal(readyState.deliveryFunctionActive, false);
  assert.equal(readyState.webhookAutomatedActive, false);
  assert.ok(readyState.notices.some((n) => n.toLowerCase().includes('manual')));
  assert.ok(readyState.notices.some((n) => n.toLowerCase().includes('webhook')));

  process.env = prevEnv;
});

test('Documented slug extraction from link response and invoice_slug extraction from webhook payload', () => {
  assert.equal(
    extractSlugFromLinkResponse(
      { url: 'https://checkout.infinitepay.io/idcriacoes_tag?l=INV_QUERY_99&order_nsu=ID-1' },
      'idcriacoes_tag'
    ),
    'INV_QUERY_99'
  );
  assert.equal(
    extractSlugFromLinkResponse(
      { url: 'https://checkout.infinitepay.io/pay/lnk_path_abc123' },
      'idcriacoes_tag'
    ),
    'lnk_path_abc123'
  );
  assert.equal(
    extractSlugFromLinkResponse(
      { url: 'https://checkout.infinitepay.io/idcriacoes_tag?items=123', invoice_slug: 'INV_FIELD_1' },
      'idcriacoes_tag'
    ),
    'INV_FIELD_1'
  );
  assert.equal(
    extractSlugFromLinkResponse(
      { url: 'https://checkout.infinitepay.io/idcriacoes_tag?items=123' },
      'idcriacoes_tag'
    ),
    ''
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
});

test('URL sanitizer blocks callback URLs containing PII or secret query parameters', () => {
  assert.equal(isSafeHttpsUrlWithoutPii('https://idcriacoes.netlify.app/compra/retorno/'), true);
  assert.equal(isSafeHttpsUrlWithoutPii('http://idcriacoes.netlify.app/compra/retorno/'), false);
  assert.equal(
    isSafeHttpsUrlWithoutPii('https://idcriacoes.netlify.app/compra/retorno/?email=x@y.com'),
    false
  );
  assert.equal(
    isSafeHttpsUrlWithoutPii('https://idcriacoes.netlify.app/compra/retorno/?cpf=123'),
    false
  );
});

test('Strict exclusivity: rejects services other than site-essencial and rejects price tampering', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let createCalls = 0;
  const transport: BridgeTransport = {
    async createLink() {
      createCalls += 1;
      return { url: 'https://checkout.infinitepay.io/pay/x' };
    },
    async checkPaymentStatus() {
      return { success: false, paid: false, amount: 0, paid_amount: 0 };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  const otherPlan = await service.createSiteEssencialOrderAndLink({
    serviceId: 'catalogo-delivery',
    proposalId: 'prop-cat-1',
    idempotencyKey: 'idem-cat-01',
    clientExpectedAmountCents: 150000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(otherPlan.ok, false);
  if (!otherPlan.ok) {
    assert.equal(otherPlan.code, 'ONLY_SITE_ESSENCIAL_ALLOWED');
    assert.equal(otherPlan.routeToBudget, true);
    assert.equal(otherPlan.budgetUrl, '/orcamento/');
  }

  const tamperedPrice = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-tamper-1',
    idempotencyKey: 'idem-tamper-01',
    clientExpectedAmountCents: 100,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(tamperedPrice.ok, false);
  if (!tamperedPrice.ok) {
    assert.equal(tamperedPrice.code, 'PRICE_MISMATCH');
  }
  assert.equal(createCalls, 0);
});

test('Persists order in store BEFORE calling InfinitePay /links when response only contains url without slug', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let seenSavedBeforeCreateLink = false;

  const transport: BridgeTransport = {
    async createLink(payload: CreateInfinitePayLinkPayload) {
      const existingBeforeLink = await store.getOrderWithEtag(payload.order_nsu);
      seenSavedBeforeCreateLink =
        Boolean(existingBeforeLink) &&
        existingBeforeLink?.record.status === 'awaiting_provider_link' &&
        existingBeforeLink?.record.amountCents === SITE_ESSENCIAL_PRICE_CENTS &&
        existingBeforeLink?.record.currency === SITE_ESSENCIAL_CURRENCY;

      assert.equal(payload.items[0].price, 35000);
      assert.equal(payload.handle, 'idcriacoes_tag');
      return {
        url: 'https://checkout.infinitepay.io/idcriacoes_tag?items=site-essencial'
      };
    },
    async checkPaymentStatus(payload: PaymentCheckPayload): Promise<BridgePaymentCheckResponse> {
      // Documented payment_check response omitting order_nsu/slug/transaction_nsu and with buyer fees in paid_amount
      assert.equal(payload.slug, 'INV_BOUND_FROM_CHECK');
      return {
        success: true,
        paid: true,
        amount: 35000,
        paid_amount: 37950,
        installments: 3,
        capture_method: 'credit_card'
      };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  const created = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-ess-url-only',
    idempotencyKey: 'idem-ess-url-only-01',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });

  assert.equal(created.ok, true);
  assert.equal(seenSavedBeforeCreateLink, true);
  if (!created.ok) return;
  assert.equal(created.checkoutSlug, '');

  // Confirm via payment_check even when response omits identity fields and paid_amount > amount (fees)
  const confirmed = await service.confirmOrderViaPaymentCheck({
    orderCode: created.orderCode,
    transactionNsu: 'TX-FEES-01',
    slug: 'INV_BOUND_FROM_CHECK'
  });

  assert.equal(confirmed.ok, true);
  if (confirmed.ok) {
    assert.equal(confirmed.status, 'confirmed');
    assert.equal(confirmed.amountCents, 35000);
    assert.equal(confirmed.paidAmountCents, 37950);
    assert.equal(confirmed.effectTriggeredCount, 1);
    assert.equal(confirmed.emailAutomatedActive, false);
  }
});

test('Webhook stays blocked without official signature and browser return alone never confirms', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let checkCalls = 0;

  const transport: BridgeTransport = {
    async createLink() {
      return {
        url: 'https://checkout.infinitepay.io/pay/slug-wh-blocked',
        slug: 'slug-wh-blocked',
        accountHandle: 'idcriacoes_tag'
      };
    },
    async checkPaymentStatus(payload: PaymentCheckPayload): Promise<BridgePaymentCheckResponse> {
      checkCalls += 1;
      return {
        success: true,
        paid: true,
        amount: 35000,
        paid_amount: 35000,
        order_nsu: payload.order_nsu,
        slug: payload.slug,
        transaction_nsu: payload.transaction_nsu,
        accountHandle: 'idcriacoes_tag'
      };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  const created = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-wh-blocked',
    idempotencyKey: 'idem-wh-blocked-01',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  // Browser redirect alone stays pending_verification
  const redirectRes = await service.recordReturnHint({ orderCode: created.orderCode });
  assert.equal(redirectRes.status, 'pending_verification');

  // Webhook stays blocked even with invoice_slug (no official cryptographic signature exists)
  const webhookRes = await service.handleWebhookNotification({
    rawPayload: JSON.stringify({
      invoice_slug: 'slug-wh-blocked',
      order_nsu: created.orderCode,
      transaction_nsu: 'TX-WEBHOOK-ATTEMPT'
    })
  });
  assert.equal(webhookRes.ok, false);
  assert.equal(webhookRes.statusCode, 403);
  assert.equal(webhookRes.webhookBlocked, true);
  assert.equal(webhookRes.code, 'WEBHOOK_BLOCKED_NO_OFFICIAL_SIGNATURE');
  assert.equal(webhookRes.extractedInvoiceSlugPresent, true);
  assert.equal(checkCalls, 0);

  // Order must still be unconfirmed before real payment_check
  const stored = await store.getOrderWithEtag(created.orderCode);
  assert.equal(stored?.record.status, 'pending_verification');

  // Authenticated reconciliation / payment_check settles once
  const confirmed = await service.confirmOrderViaPaymentCheck({
    orderCode: created.orderCode,
    transactionNsu: 'TX-RECON-01',
    allowStoredSlugFallback: true
  });
  assert.equal(confirmed.ok, true);
  assert.equal(checkCalls, 1);

  // Re-running confirmation stays idempotent with effectTriggeredCount === 1
  const replay = await service.confirmOrderViaPaymentCheck({
    orderCode: created.orderCode,
    transactionNsu: 'TX-RECON-01',
    slug: 'slug-wh-blocked'
  });
  assert.equal(replay.ok, true);
  if (replay.ok) {
    assert.equal(replay.alreadyConfirmed, true);
    assert.equal(replay.effectTriggeredCount, 1);
  }
  assert.equal(checkCalls, 1);
});

test('Requires success && paid, exact amount 35000, paid_amount >= amount, matches returned identity fields, and prevents tx reuse', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let mode: 'success_false' | 'underpaid' | 'mismatch_order' | 'valid' = 'success_false';

  const transport: BridgeTransport = {
    async createLink(payload) {
      const slug = `slug-${payload.order_nsu}`;
      return {
        url: `https://checkout.infinitepay.io/pay/${slug}`,
        slug,
        accountHandle: 'idcriacoes_tag'
      };
    },
    async checkPaymentStatus(payload): Promise<BridgePaymentCheckResponse> {
      if (mode === 'success_false') {
        return {
          success: false,
          paid: true,
          amount: 35000,
          paid_amount: 35000
        };
      }
      if (mode === 'underpaid') {
        return {
          success: true,
          paid: true,
          amount: 35000,
          paid_amount: 34999
        };
      }
      if (mode === 'mismatch_order') {
        return {
          success: true,
          paid: true,
          amount: 35000,
          paid_amount: 35000,
          order_nsu: 'ID-OTHER-ORDER'
        };
      }
      return {
        success: true,
        paid: true,
        amount: 35000,
        paid_amount: 35000,
        currency: 'BRL'
      };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  const order1 = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-strict-01',
    idempotencyKey: 'idem-strict-01',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  const order2 = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-strict-02',
    idempotencyKey: 'idem-strict-02',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(order1.ok, true);
  assert.equal(order2.ok, true);
  if (!order1.ok || !order2.ok) return;

  // Rejects paid: true when success !== true
  const sFalse = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-STRICT-1',
    slug: order1.checkoutSlug
  });
  assert.equal(sFalse.ok, false);
  if (!sFalse.ok) assert.equal(sFalse.code, 'PAYMENT_NOT_CONFIRMED');

  // Rejects underpayment (paid_amount < amount)
  mode = 'underpaid';
  const under = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-STRICT-1',
    slug: order1.checkoutSlug
  });
  assert.equal(under.ok, false);
  if (!under.ok) assert.equal(under.code, 'VERIFICATION_MISMATCH');

  // Rejects mismatched optional returned identity field
  mode = 'mismatch_order';
  const mismatchOrder = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-STRICT-1',
    slug: order1.checkoutSlug
  });
  assert.equal(mismatchOrder.ok, false);
  if (!mismatchOrder.ok) assert.equal(mismatchOrder.code, 'VERIFICATION_MISMATCH');

  // Accepts valid confirmation when identity fields are omitted & amount === 35000 && paid_amount >= amount
  mode = 'valid';
  const ok1 = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-STRICT-1',
    slug: order1.checkoutSlug
  });
  assert.equal(ok1.ok, true);

  // Blocks reusing TX-STRICT-1 on order2
  const reuse = await service.confirmOrderViaPaymentCheck({
    orderCode: order2.orderCode,
    transactionNsu: 'TX-STRICT-1',
    slug: order2.checkoutSlug
  });
  assert.equal(reuse.ok, false);
  if (!reuse.ok) {
    assert.equal(reuse.code, 'TRANSACTION_ALREADY_USED');
    assert.equal(reuse.statusCode, 409);
  }
});

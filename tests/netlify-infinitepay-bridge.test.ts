import test from 'node:test';
import assert from 'node:assert/strict';
import {
  signWebhookPayloadHmac,
  type CreateInfinitePayLinkPayload,
  type PaymentCheckPayload
} from '../src/payments/infinitePayCheckout';
import { InMemoryAsyncBridgeStore } from '../src/payments/netlifyBlobsOrderStore';
import {
  NetlifyInfinitePayBridgeService,
  SITE_ESSENCIAL_CURRENCY,
  SITE_ESSENCIAL_PRICE_CENTS,
  SITE_ESSENCIAL_SERVICE_ID,
  createNetlifyBridgeConfigFromEnv,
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
    emailTransportConfigured: true,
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

test('Readiness gate: blocks active sale while any mandatory condition is missing and never fakes email/delivery', async () => {
  const prevEnv = { ...process.env };
  process.env.INFINITEPAY_CHECKOUT_ENABLED = 'true';
  process.env.INFINITEPAY_HANDLE = 'tag';
  process.env.INFINITEPAY_API_KEY = 'key';
  process.env.INFINITEPAY_WEBHOOK_SECRET = 'sec';
  process.env.INFINITEPAY_REDIRECT_URL = 'https://idcriacoes.netlify.app/compra/retorno/';
  process.env.INFINITEPAY_WEBHOOK_URL = 'https://idcriacoes.netlify.app/api/infinitepay/webhook';
  process.env.EMAIL_TRANSPORTER_APPROVED = 'false';
  process.env.SITE_ESSENCIAL_TERMS_APPROVED = 'false';
  process.env.SITE_ESSENCIAL_DEADLINE = '';

  const envConfig = createNetlifyBridgeConfigFromEnv();
  const nonPersistentStore = new InMemoryAsyncBridgeStore({ simulatePersistent: false, healthy: false });
  let providerCalled = false;
  const transport: BridgeTransport = {
    async createLink() {
      providerCalled = true;
      return { url: 'https://checkout.infinitepay.io/slug1', slug: 'slug1' };
    },
    async checkPaymentStatus() {
      return { paid: false, amount: 35000, paid_amount: 0 };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(envConfig, nonPersistentStore, transport);
  const readiness = await service.evaluateReadiness();

  assert.equal(readiness.ready, false);
  assert.equal(readiness.termsApproved, false);
  assert.equal(readiness.approvedDeadlineText, null);
  assert.equal(readiness.emailAutomatedActive, false);
  assert.equal(readiness.deliveryFunctionActive, false);
  assert.ok(readiness.blockers.length >= 3);

  const createRes = await service.createSiteEssencialOrderAndLink({
    serviceId: SITE_ESSENCIAL_SERVICE_ID,
    proposalId: 'prop-blocked-1',
    idempotencyKey: 'idem-blocked-1',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });

  assert.equal(createRes.ok, false);
  if (!createRes.ok) {
    assert.equal(createRes.code, 'CHECKOUT_NOT_READY');
    assert.equal(createRes.statusCode, 503);
  }
  assert.equal(providerCalled, false);

  process.env = prevEnv;
});

test('URL sanitizer blocks callback URLs containing PII or secret query parameters', () => {
  assert.equal(
    isSafeHttpsUrlWithoutPii('https://idcriacoes.netlify.app/compra/retorno/'),
    true
  );
  assert.equal(
    isSafeHttpsUrlWithoutPii('http://idcriacoes.netlify.app/compra/retorno/'),
    false
  );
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
      return { url: 'https://checkout.infinitepay.io/x', slug: 'x' };
    },
    async checkPaymentStatus() {
      return { paid: false, amount: 0, paid_amount: 0 };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  const otherPlan = await service.createSiteEssencialOrderAndLink({
    serviceId: 'catalogo-delivery',
    proposalId: 'prop-cat-1',
    idempotencyKey: 'idem-cat-1',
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
    idempotencyKey: 'idem-tamper-1',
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

test('Persists order in store BEFORE calling InfinitePay /links and enforces atomic idempotency', async () => {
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
        url: 'https://checkout.infinitepay.io/slug-essencial-1',
        slug: 'slug-essencial-1',
        accountHandle: 'idcriacoes_tag'
      };
    },
    async checkPaymentStatus() {
      return { paid: false, amount: 35000, paid_amount: 0 };
    }
  };

  const service = new NetlifyInfinitePayBridgeService(makeReadyConfig(), store, transport);

  const first = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-ess-1',
    idempotencyKey: 'idem-ess-1',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });

  assert.equal(first.ok, true);
  assert.equal(seenSavedBeforeCreateLink, true);
  if (first.ok) {
    assert.equal(first.amountCents, 35000);
    assert.equal(first.currency, 'BRL');
    assert.equal(first.status, 'pending_payment');
    assert.equal(first.emailAutomatedActive, false);
    assert.equal(first.deliveryFunctionActive, false);
    assert.equal('customerEmail' in first, false);
    assert.equal('customerName' in first, false);
  }

  const duplicate = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-ess-1',
    idempotencyKey: 'idem-ess-1',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });

  assert.equal(duplicate.ok, false);
  if (!duplicate.ok) {
    assert.equal(duplicate.code, 'DUPLICATE_ORDER_BLOCKED');
    assert.equal(duplicate.statusCode, 409);
  }
});

test('Redirect hint never confirms payment; signed webhook validates signature and confirms via payment_check even without browser return', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let checkCalls = 0;

  const transport: BridgeTransport = {
    async createLink() {
      return {
        url: 'https://checkout.infinitepay.io/slug-wh-1',
        slug: 'slug-wh-1',
        accountHandle: 'idcriacoes_tag'
      };
    },
    async checkPaymentStatus(payload: PaymentCheckPayload): Promise<BridgePaymentCheckResponse> {
      checkCalls += 1;
      return {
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

  const config = makeReadyConfig();
  const service = new NetlifyInfinitePayBridgeService(config, store, transport);

  const created = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-wh-1',
    idempotencyKey: 'idem-wh-1',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  // Redirect return alone stays pending_verification
  const redirectRes = await service.recordReturnHint({ orderCode: created.orderCode });
  assert.equal(redirectRes.status, 'pending_verification');

  // Forged webhook signature must fail
  const webhookPayload = JSON.stringify({
    order_nsu: created.orderCode,
    transaction_nsu: 'TX-VALID-9001',
    slug: 'slug-wh-1'
  });
  const badWebhook = await service.handleWebhookNotification({
    rawPayload: webhookPayload,
    signatureHeader: 'deadbeef'
  });
  assert.equal(badWebhook.ok, false);
  assert.equal(badWebhook.statusCode, 403);
  assert.equal(checkCalls, 0);

  // Valid signed webhook settles via official payment_check
  const validSig = signWebhookPayloadHmac(webhookPayload, config.webhookSecret!);
  const goodWebhook = await service.handleWebhookNotification({
    rawPayload: webhookPayload,
    signatureHeader: validSig
  });
  assert.equal(goodWebhook.ok, true);
  if (goodWebhook.ok) {
    assert.equal(goodWebhook.status, 'confirmed');
    assert.equal(goodWebhook.confirmed, true);
    assert.equal(goodWebhook.emailAutomatedActive, false);
    assert.equal(goodWebhook.deliveryFunctionActive, false);
  }
  assert.equal(checkCalls, 1);

  // Replay webhook or concurrent confirm must remain idempotent with effectTriggeredCount === 1
  const replay = await service.confirmOrderViaPaymentCheck({
    orderCode: created.orderCode,
    transactionNsu: 'TX-VALID-9001',
    slug: 'slug-wh-1'
  });
  assert.equal(replay.ok, true);
  if (replay.ok) {
    assert.equal(replay.alreadyConfirmed, true);
    assert.equal(replay.effectTriggeredCount, 1);
    assert.equal('customerEmail' in replay, false);
  }
  assert.equal(checkCalls, 1);
});

test('Rejects mismatched currency/amount/slug in payment_check and blocks reusing a transaction_nsu on a second order', async () => {
  const store = new InMemoryAsyncBridgeStore({ simulatePersistent: true, healthy: true });
  let scenario: 'mismatch_amount' | 'valid' = 'mismatch_amount';

  const transport: BridgeTransport = {
    async createLink(payload) {
      const slug = `slug-${payload.order_nsu}`;
      return {
        url: `https://checkout.infinitepay.io/${slug}`,
        slug,
        accountHandle: 'idcriacoes_tag'
      };
    },
    async checkPaymentStatus(payload): Promise<BridgePaymentCheckResponse> {
      if (scenario === 'mismatch_amount') {
        return {
          paid: true,
          amount: 35000,
          paid_amount: 10000,
          currency: 'BRL',
          order_nsu: payload.order_nsu,
          slug: payload.slug,
          transaction_nsu: payload.transaction_nsu,
          accountHandle: 'idcriacoes_tag'
        };
      }
      return {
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

  const order1 = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-mismatch-01',
    idempotencyKey: 'idem-mismatch-01',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  const order2 = await service.createSiteEssencialOrderAndLink({
    serviceId: 'site-essencial',
    proposalId: 'prop-mismatch-02',
    idempotencyKey: 'idem-mismatch-02',
    clientExpectedAmountCents: 35000,
    customer: makeCustomer(),
    acceptance: makeAcceptance()
  });
  assert.equal(order1.ok, true);
  assert.equal(order2.ok, true);
  if (!order1.ok || !order2.ok) return;

  // Paid amount mismatch -> verification_mismatch
  const mismatch = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-SHARED-777',
    slug: order1.checkoutSlug
  });
  assert.equal(mismatch.ok, false);
  if (!mismatch.ok) {
    assert.equal(mismatch.code, 'VERIFICATION_MISMATCH');
  }

  // Confirm order 1 validly with TX-SHARED-777
  scenario = 'valid';
  const ok1 = await service.confirmOrderViaPaymentCheck({
    orderCode: order1.orderCode,
    transactionNsu: 'TX-SHARED-777',
    slug: order1.checkoutSlug
  });
  assert.equal(ok1.ok, true);

  // Attempt to reuse TX-SHARED-777 on order 2 -> blocked!
  const reuse = await service.confirmOrderViaPaymentCheck({
    orderCode: order2.orderCode,
    transactionNsu: 'TX-SHARED-777',
    slug: order2.checkoutSlug
  });
  assert.equal(reuse.ok, false);
  if (!reuse.ok) {
    assert.equal(reuse.code, 'TRANSACTION_ALREADY_USED');
    assert.equal(reuse.statusCode, 409);
  }
});

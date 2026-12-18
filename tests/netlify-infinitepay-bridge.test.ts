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

  // Owner list shows codes & hints WITHOUT exposing customer name or email
  const adminList = await service.listOrdersForAdmin(20);
  assert.equal(adminList.length, 2);
  const listedOrder1 = adminList.find((o) => o.orderCode === order1.orderCode)!;
  assert.equal(listedOrder1.hintTransactionNsu, 'TX-HINT-111');
  assert.equal('customerEmail' in listedOrder1, false);
  assert.equal('customerName' in listedOrder1, false);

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

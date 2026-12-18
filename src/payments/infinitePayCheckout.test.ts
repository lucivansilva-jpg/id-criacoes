import test from 'node:test';
import assert from 'node:assert/strict';
import {
  COMPANY_TENANT_ID,
  OFFICIAL_SERVICE_CATALOG,
  OFFICIAL_SUPPLIER_IDENTITY,
  InfinitePayCheckoutService,
  InMemoryOrderStore,
  createInfinitePayServerConfigFromEnv,
  signWebhookPayloadHmac,
  type ApprovedProposal,
  type CustomerMinimalData,
  type ExplicitAcceptance,
  type CreateInfinitePayLinkPayload,
  type PaymentCheckPayload,
  type PaymentCheckResponse,
  type InfinitePayTransport
} from './infinitePayCheckout.ts';

function makeCustomer(overrides: Partial<CustomerMinimalData> = {}): CustomerMinimalData {
  return {
    name: 'Cliente Teste Exemplo',
    email: 'cliente@exemplo.local',
    ...overrides
  };
}

function makeValidProposal(overrides: Partial<ApprovedProposal> = {}): ApprovedProposal {
  return {
    proposalId: 'prop-site-essencial-001',
    companyTenantId: COMPANY_TENANT_ID,
    serviceId: 'site-essencial',
    scopeSummary: 'Site Essencial de página única com links e botão de contato.',
    approvedDeadlineText: '48h a 72h úteis após envio das informações básicas',
    amountCents: 35000,
    separateMonthlyCents: null,
    chargeRecurringMonthlyNow: false,
    priceLocked: true,
    termsApproved: true,
    ...overrides
  };
}

function makeValidAcceptance(overrides: Partial<ExplicitAcceptance> = {}): ExplicitAcceptance {
  return {
    contractAccepted: true,
    totalAccepted: true,
    conditionsReviewed: true,
    supplierIdentityConfirmed: true,
    acceptedTotalCents: 35000,
    acceptedSeparateMonthlyCents: null,
    acceptedAt: '2026-12-15T12:00:00.000Z',
    ...overrides
  };
}

class InMemoryMockTransport implements InfinitePayTransport {
  public createCalls: CreateInfinitePayLinkPayload[] = [];
  public checkCalls: PaymentCheckPayload[] = [];
  public nextLinkOverride:
    | ((p: CreateInfinitePayLinkPayload) => { url: string; slug: string; accountHandle?: string })
    | null = null;
  public nextCheckResponse:
    | PaymentCheckResponse
    | ((p: PaymentCheckPayload) => PaymentCheckResponse) = (p) => ({
    paid: true,
    amount: 35000,
    paid_amount: 35000,
    order_nsu: p.order_nsu,
    slug: p.slug,
    transaction_nsu: p.transaction_nsu,
    capture_method: 'pix',
    accountHandle: 'conta-simulada-em-memoria'
  });

  async createLink(payload: CreateInfinitePayLinkPayload) {
    this.createCalls.push(payload);
    if (this.nextLinkOverride) {
      return this.nextLinkOverride(payload);
    }
    return {
      url: `https://checkout.infinitepay.io/simulado/${payload.order_nsu}`,
      slug: `slug-${payload.order_nsu}`,
      accountHandle: payload.handle
    };
  }

  async checkPaymentStatus(payload: PaymentCheckPayload): Promise<PaymentCheckResponse> {
    this.checkCalls.push(payload);
    if (typeof this.nextCheckResponse === 'function') {
      return this.nextCheckResponse(payload);
    }
    return this.nextCheckResponse;
  }
}

function createEnabledTestService(
  transport: InfinitePayTransport,
  extraConfig: Record<string, unknown> = {}
) {
  return new InfinitePayCheckoutService(
    {
      enabled: true,
      handle: 'conta-simulada-em-memoria',
      apiKey: 'chave-simulada-em-memoria',
      webhookSecret: 'segredo-webhook-simulado',
      redirectUrl: 'https://exemplo.local/retorno',
      webhookUrl: 'https://exemplo.local/webhook',
      hostingRuntime: 'test',
      ...extraConfig
    },
    transport,
    new InMemoryOrderStore()
  );
}

test('1. Flag desligada por padrão e avaliação de bloqueios de produção Netlify (sem memória/SQLite efêmero)', async () => {
  const prevEnabled = process.env.INFINITEPAY_CHECKOUT_ENABLED;
  delete process.env.INFINITEPAY_CHECKOUT_ENABLED;

  try {
    const envConfig = createInfinitePayServerConfigFromEnv();
    assert.equal(envConfig.enabled, false);
    assert.equal(envConfig.hostingRuntime, 'netlify');

    const transport = new InMemoryMockTransport();
    const service = new InfinitePayCheckoutService(envConfig, transport, new InMemoryOrderStore());
    assert.equal(service.isEnabled(), false);

    const readiness = service.evaluateProductionReadiness();
    assert.equal(readiness.ready, false);
    assert.equal(
      readiness.blockers.some((b) => b.includes('banco persistente compartilhado')),
      true
    );
    assert.equal(
      readiness.blockers.some((b) => b.includes('INFINITEPAY_CHECKOUT_ENABLED')),
      true
    );
    assert.equal(
      readiness.blockers.some((b) => b.includes('e-mail')),
      true
    );

    const blockedCreate = await service.createOrderAndCheckoutLink({
      proposal: makeValidProposal(),
      acceptance: makeValidAcceptance(),
      customer: makeCustomer(),
      idempotencyKey: 'idem-disabled-1'
    });
    assert.equal(blockedCreate.ok, false);
    if (blockedCreate.ok === false) {
      assert.equal(blockedCreate.status, 'disabled');
      assert.equal(blockedCreate.code, 'CHECKOUT_DISABLED');
    }

    assert.equal(transport.createCalls.length, 0);
    assert.equal(transport.checkCalls.length, 0);
  } finally {
    if (prevEnabled !== undefined) {
      process.env.INFINITEPAY_CHECKOUT_ENABLED = prevEnabled;
    }
  }
});

test('2. Catálogo completo e preço avulso correto (Site Essencial R$ 350 e Landing Page R$ 800) com revisão antes do aceite', async () => {
  const transport = new InMemoryMockTransport();
  transport.nextCheckResponse = (p) => ({
    paid: true,
    amount: 80000,
    paid_amount: 80000,
    order_nsu: p.order_nsu,
    slug: p.slug,
    transaction_nsu: p.transaction_nsu,
    accountHandle: 'conta-simulada-em-memoria'
  });

  const service = createEnabledTestService(transport);
  assert.equal(OFFICIAL_SERVICE_CATALOG.length >= 13, true);

  const initialProposal = makeValidProposal({
    proposalId: 'prop-lp-001',
    serviceId: 'landing-page',
    amountCents: 80000,
    approvedDeadlineText: '48h a 72h úteis após envio das informações básicas'
  });

  // Cliente revisa e corrige escopo e nome antes de aceitar
  const revised = service.reviseProposalBeforeAcceptance({
    proposal: initialProposal,
    customer: makeCustomer(),
    updatedScopeSummary: 'Landing Page para campanha local com formulário de leads e botão de contato.',
    updatedCustomerName: 'Cliente Revisado Teste'
  });
  assert.equal(revised.ok, true);
  if (!revised.ok) return;

  assert.equal(revised.reviewSnapshot.supplierIdentity.tradeName, OFFICIAL_SUPPLIER_IDENTITY.tradeName);
  assert.equal(revised.reviewSnapshot.supplierIdentity.officialEmail, 'idcriacoes7@gmail.com');
  assert.equal(revised.reviewSnapshot.upfrontTotalCents, 80000);
  assert.equal(revised.reviewSnapshot.separateMonthlyCents, null);

  const created = await service.createOrderAndCheckoutLink({
    proposal: revised.proposal,
    acceptance: makeValidAcceptance({ acceptedTotalCents: 80000, acceptedSeparateMonthlyCents: null }),
    customer: revised.customer,
    idempotencyKey: 'idem-lp-001'
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  assert.equal(created.order.amountCents, 80000);
  assert.equal(created.order.customerName, 'Cliente Revisado Teste');
  assert.equal(transport.createCalls[0].items[0].price, 80000);
});

test('3. Mensalidade separada no Catálogo Digital & Delivery (R$ 1.500 + R$ 150/mês) sem cobrança recorrente automática', async () => {
  const transport = new InMemoryMockTransport();
  const service = createEnabledTestService(transport);

  // Tentar cobrar mensalidade recorrente automaticamente sem solução aprovada deve bloquear
  const blockedRecurring = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({
      proposalId: 'prop-cat-rec',
      serviceId: 'cardapio-digital',
      amountCents: 150000,
      separateMonthlyCents: 15000,
      chargeRecurringMonthlyNow: true,
      approvedDeadlineText: '4 a 7 dias úteis após envio das informações básicas'
    }),
    acceptance: makeValidAcceptance({
      acceptedTotalCents: 150000,
      acceptedSeparateMonthlyCents: 15000
    }),
    customer: makeCustomer(),
    idempotencyKey: 'idem-cat-rec'
  });
  assert.equal(blockedRecurring.ok, false);
  if (blockedRecurring.ok === false) {
    assert.equal(blockedRecurring.code, 'RECURRING_SOLUTION_NOT_APPROVED');
    assert.equal(blockedRecurring.routeToMayaQuote, true);
  }
  assert.equal(transport.createCalls.length, 0);

  // Cobrança correta apenas da criação inicial (R$ 1.500), mantendo R$ 150/mês separado
  const validCatalogOrder = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({
      proposalId: 'prop-cat-ok',
      serviceId: 'cardapio-digital',
      amountCents: 150000,
      separateMonthlyCents: 15000,
      chargeRecurringMonthlyNow: false,
      approvedDeadlineText: '4 a 7 dias úteis após envio das informações básicas'
    }),
    acceptance: makeValidAcceptance({
      acceptedTotalCents: 150000,
      acceptedSeparateMonthlyCents: 15000
    }),
    customer: makeCustomer(),
    idempotencyKey: 'idem-cat-ok'
  });
  assert.equal(validCatalogOrder.ok, true);
  if (!validCatalogOrder.ok) return;

  assert.equal(validCatalogOrder.order.serviceId, 'catalogo-delivery');
  assert.equal(validCatalogOrder.order.amountCents, 150000);
  assert.equal(validCatalogOrder.order.separateMonthlyCents, 15000);
  assert.equal(validCatalogOrder.reviewSnapshot.monthlyIncludedInOnlineCharge, false);
  assert.match(validCatalogOrder.reviewSnapshot.installmentDisclaimer, /não corresponde nem substitui mensalidade/i);
  assert.equal(transport.createCalls[0].items[0].price, 150000);
});

test('4. Preço indefinido, "a partir de" e mensalidade pura seguem para orçamento pela Maya sem cobrança automática', async () => {
  const transport = new InMemoryMockTransport();
  const service = createEnabledTestService(transport);

  const quoteOnlyServices: Array<{ id: string; attemptedCents: number }> = [
    { id: 'institucional', attemptedCents: 350000 }, // Nunca usar o menor valor de "A partir de R$ 3.500" como total
    { id: 'logomarca-identidade', attemptedCents: 50000 },
    { id: 'artes-essencial', attemptedCents: 40000 },
    { id: 'artes-intermediario', attemptedCents: 80000 },
    { id: 'artes-avancado', attemptedCents: 120000 },
    { id: 'google-meu-negocio', attemptedCents: 30000 },
    { id: 'convites-interativos', attemptedCents: 15000 },
    { id: 'hospedagem-emails', attemptedCents: 20000 },
    { id: 'pacote-sob-medida', attemptedCents: 100000 },
    { id: 'modelos-vitrine', attemptedCents: 35000 }
  ];

  for (const item of quoteOnlyServices) {
    const res = await service.createOrderAndCheckoutLink({
      proposal: makeValidProposal({
        proposalId: `prop-${item.id}`,
        serviceId: item.id,
        amountCents: item.attemptedCents
      }),
      acceptance: makeValidAcceptance({ acceptedTotalCents: item.attemptedCents }),
      customer: makeCustomer(),
      idempotencyKey: `idem-${item.id}`
    });
    assert.equal(res.ok, false, `Esperava bloqueio para ${item.id}`);
    if (res.ok === false) {
      assert.equal(res.status, 'returned_to_quote');
      assert.equal(res.code, 'QUOTE_ONLY_VIA_MAYA');
      assert.equal(res.routeToMayaQuote, true);
    }
  }

  assert.equal(transport.createCalls.length, 0);
});

test('5. Proposta recusada, aceite incompleto, dados mínimos ausentes ou preço adulterado voltam sem cobrança', async () => {
  const transport = new InMemoryMockTransport();
  const service = createEnabledTestService(transport);

  // Recusa / falta de aceite explícito de contrato ou identidade do fornecedor
  const missingContract = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal(),
    acceptance: makeValidAcceptance({ contractAccepted: false }),
    customer: makeCustomer(),
    idempotencyKey: 'idem-rej-1'
  });
  assert.equal(missingContract.ok, false);
  if (missingContract.ok === false) {
    assert.equal(missingContract.status, 'awaiting_acceptance');
    assert.equal(missingContract.code, 'ACCEPTANCE_REQUIRED');
  }

  const missingSupplierConfirm = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal(),
    acceptance: makeValidAcceptance({ supplierIdentityConfirmed: false }),
    customer: makeCustomer(),
    idempotencyKey: 'idem-rej-2'
  });
  assert.equal(missingSupplierConfirm.ok, false);

  // Dados mínimos do cliente fora da IA ausentes
  const missingCustomer = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal(),
    acceptance: makeValidAcceptance(),
    customer: { name: '', email: 'invalido' },
    idempotencyKey: 'idem-rej-3'
  });
  assert.equal(missingCustomer.ok, false);
  if (missingCustomer.ok === false) {
    assert.equal(missingCustomer.code, 'CUSTOMER_DATA_REQUIRED');
  }

  // Preço adulterado pelo cliente
  const tamperedPrice = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal(),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-rej-4',
    clientExpectedAmountCents: 100
  });
  assert.equal(tamperedPrice.ok, false);
  if (tamperedPrice.ok === false) {
    assert.equal(tamperedPrice.code, 'PRICE_MISMATCH');
  }

  assert.equal(transport.createCalls.length, 0);
});

test('6. Duplicidade bloqueada (proposta e idempotência) + validação de domínio e conta do link InfinitePay', async () => {
  const transport = new InMemoryMockTransport();
  const service = createEnabledTestService(transport, {
    advancedOptions: { expirationMinutes: 30, singlePaymentOnly: true }
  });

  // Link suspeito fora do domínio oficial deve ser rejeitado
  transport.nextLinkOverride = () => ({
    url: 'https://checkout-falso.exemplo.com/pagar',
    slug: 'slug-falso',
    accountHandle: 'conta-simulada-em-memoria'
  });

  const spoofedLinkRes = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ proposalId: 'prop-spoof' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-spoof'
  });
  assert.equal(spoofedLinkRes.ok, false);
  if (spoofedLinkRes.ok === false) {
    assert.equal(spoofedLinkRes.code, 'INVALID_PROVIDER_LINK');
  }

  // Restaura link oficial e cria pedido único
  transport.nextLinkOverride = null;
  const fixedNow = new Date('2026-12-15T14:00:00.000Z');
  const first = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ proposalId: 'prop-dup-1' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-dup-1',
    now: fixedNow
  });
  assert.equal(first.ok, true);
  if (!first.ok) return;

  assert.match(first.order.orderCode, /^ID-20261215-[A-F0-9]{6}$/);

  const repeatProposal = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ proposalId: 'prop-dup-1' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-dup-2',
    now: fixedNow
  });
  assert.equal(repeatProposal.ok, false);
  if (repeatProposal.ok === false) {
    assert.equal(repeatProposal.code, 'DUPLICATE_ORDER_BLOCKED');
    assert.equal(repeatProposal.existingOrderCode, first.order.orderCode);
  }

  const repeatIdem = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ proposalId: 'prop-dup-outro' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-dup-1',
    now: fixedNow
  });
  assert.equal(repeatIdem.ok, false);
  if (repeatIdem.ok === false) {
    assert.equal(repeatIdem.code, 'DUPLICATE_ORDER_BLOCKED');
  }
});

test('7. Retorno pendente, webhook sem assinatura rejeitado e paid: false mantém saldo pendente sem prova ou e-mail', async () => {
  const transport = new InMemoryMockTransport();
  transport.nextCheckResponse = (p) => ({
    paid: false,
    amount: 35000,
    paid_amount: 0,
    order_nsu: p.order_nsu,
    slug: p.slug,
    transaction_nsu: p.transaction_nsu,
    accountHandle: 'conta-simulada-em-memoria'
  });

  const service = createEnabledTestService(transport);
  const created = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ proposalId: 'prop-pend-1' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-pend-1'
  });
  assert.equal(created.ok, true);
  if (!created.ok) return;

  // Redirect exibe apenas pendente
  const redirectRes = service.recordRedirectReturnHint({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: created.order.orderCode
  });
  assert.equal(redirectRes.ok, true);
  assert.equal(redirectRes.status, 'pending_verification');

  // Webhook sem assinatura ou assinatura falsa deve ser rejeitado
  const rawPayload = JSON.stringify({ order_nsu: created.order.orderCode, status: 'paid' });
  const unsignedWebhook = service.handleSignedWebhookHint({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: created.order.orderCode,
    rawPayload,
    signatureHeader: 'assinatura-invalida'
  });
  assert.equal(unsignedWebhook.ok, false);
  assert.equal(unsignedWebhook.code, 'WEBHOOK_SIGNATURE_INVALID');

  // Webhook com assinatura HMAC válida apenas marca aguardando verificação oficial
  const validSig = signWebhookPayloadHmac(rawPayload, 'segredo-webhook-simulado');
  const signedWebhook = service.handleSignedWebhookHint({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: created.order.orderCode,
    rawPayload,
    signatureHeader: validSig
  });
  assert.equal(signedWebhook.ok, true);
  assert.equal(signedWebhook.status, 'pending_verification');

  // Consulta oficial retornando paid: false mantém saldo pendente sem prova nem e-mail
  const checkPending = await service.confirmPaymentViaOfficialCheck({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: created.order.orderCode,
    transactionNsu: 'tx-pend-1',
    slug: created.order.checkoutSlug
  });
  assert.equal(checkPending.ok, false);
  if (checkPending.ok === false) {
    assert.equal(checkPending.status, 'pending_verification');
    assert.equal(checkPending.code, 'PAYMENT_NOT_CONFIRMED');
  }

  const stored = service.getOrderForTenant(COMPANY_TENANT_ID, created.order.orderCode);
  assert.equal(stored?.status, 'pending_verification');
  assert.equal(stored?.effectTriggeredCount, 0);
  assert.equal(stored?.emailConfirmationDraft, undefined);
});

test('8. Confirmação divergente bloqueada vs confirmação válida idempotente com e-mail em rascunho e isolamento de empresas', async () => {
  const transport = new InMemoryMockTransport();
  const service = createEnabledTestService(transport);

  // Isolamento de empresa diferente
  const wrongTenant = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ companyTenantId: 'outra-empresa' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-tenant-1'
  });
  assert.equal(wrongTenant.ok, false);
  if (wrongTenant.ok === false) {
    assert.equal(wrongTenant.code, 'TENANT_MISMATCH');
  }

  const orderA = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ proposalId: 'prop-conf-A' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-conf-A'
  });
  const orderB = await service.createOrderAndCheckoutLink({
    proposal: makeValidProposal({ proposalId: 'prop-conf-B' }),
    acceptance: makeValidAcceptance(),
    customer: makeCustomer(),
    idempotencyKey: 'idem-conf-B'
  });
  assert.equal(orderA.ok && orderB.ok, true);
  if (!orderA.ok || !orderB.ok) return;

  // Valor pago divergente impede confirmação
  transport.nextCheckResponse = (p) => ({
    paid: true,
    amount: 35000,
    paid_amount: 15000,
    order_nsu: p.order_nsu,
    slug: p.slug,
    transaction_nsu: p.transaction_nsu,
    accountHandle: 'conta-simulada-em-memoria'
  });
  const badAmount = await service.confirmPaymentViaOfficialCheck({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: orderA.order.orderCode,
    transactionNsu: 'tx-bad-amount',
    slug: orderA.order.checkoutSlug
  });
  assert.equal(badAmount.ok, false);
  if (badAmount.ok === false) {
    assert.equal(badAmount.status, 'verification_mismatch');
  }

  // Slug divergente impede confirmação
  transport.nextCheckResponse = (p) => ({
    paid: true,
    amount: 35000,
    paid_amount: 35000,
    order_nsu: p.order_nsu,
    slug: p.slug,
    transaction_nsu: p.transaction_nsu,
    accountHandle: 'conta-simulada-em-memoria'
  });
  const badSlug = await service.confirmPaymentViaOfficialCheck({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: orderA.order.orderCode,
    transactionNsu: 'tx-bad-slug',
    slug: 'slug-avulso-externo'
  });
  assert.equal(badSlug.ok, false);
  if (badSlug.ok === false) {
    assert.equal(badSlug.code, 'VERIFICATION_MISMATCH');
  }

  // Confirmação válida no pedido A
  const validConfirm = await service.confirmPaymentViaOfficialCheck({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: orderA.order.orderCode,
    transactionNsu: 'tx-valida-A',
    slug: orderA.order.checkoutSlug
  });
  assert.equal(validConfirm.ok, true);
  if (!validConfirm.ok) return;

  assert.equal(validConfirm.alreadyConfirmed, false);
  assert.equal(validConfirm.effectTriggeredCount, 1);
  assert.equal(validConfirm.emailConfirmationDraft.toCustomerEmail, 'cliente@exemplo.local');
  assert.equal(validConfirm.emailConfirmationDraft.copyToSupplierEmail, 'idcriacoes7@gmail.com');
  assert.equal(validConfirm.emailConfirmationDraft.deliveryStatus, 'draft_only_sending_disabled');

  // Reenvio da confirmação no pedido A não duplica efeitos
  const replayConfirm = await service.confirmPaymentViaOfficialCheck({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: orderA.order.orderCode,
    transactionNsu: 'tx-valida-A',
    slug: orderA.order.checkoutSlug
  });
  assert.equal(replayConfirm.ok, true);
  if (replayConfirm.ok) {
    assert.equal(replayConfirm.alreadyConfirmed, true);
    assert.equal(replayConfirm.effectTriggeredCount, 1);
  }

  // Nenhuma transação já usada (ou de link avulso pago) pode dar baixa no pedido B
  const reuseTxOnB = await service.confirmPaymentViaOfficialCheck({
    companyTenantId: COMPANY_TENANT_ID,
    orderCode: orderB.order.orderCode,
    transactionNsu: 'tx-valida-A',
    slug: orderB.order.checkoutSlug
  });
  assert.equal(reuseTxOnB.ok, false);
  if (reuseTxOnB.ok === false) {
    assert.equal(reuseTxOnB.code, 'TRANSACTION_ALREADY_USED');
  }

  assert.equal(service.getOrderForTenant('outra-empresa', orderA.order.orderCode), null);
});

import crypto from 'node:crypto';
import {
  COMPANY_TENANT_ID,
  INFINITEPAY_ALLOWED_CHECKOUT_HOSTS,
  INFINITEPAY_API_BASE_URL,
  OFFICIAL_SUPPLIER_IDENTITY,
  buildEmailConfirmationDraft,
  buildPostPaymentMessageDraft,
  resolveCatalogService,
  type CustomerMinimalData,
  type ExplicitAcceptance,
  type PaymentCheckPayload
} from './infinitePayCheckout';
import {
  buildIdempotencyLockKey,
  buildProposalLockKey,
  buildTransactionLockKey,
  createNetlifyBlobsStoreFromRuntime,
  type BridgeOrderRecord,
  type BridgeOrderStatus,
  type NetlifyOrderBridgeStore
} from './netlifyBlobsOrderStore';

export const SITE_ESSENCIAL_SERVICE_ID = 'site-essencial' as const;
export const SITE_ESSENCIAL_PRICE_CENTS = 35000 as const;
export const SITE_ESSENCIAL_CURRENCY = 'BRL' as const;
export const AUTHORIZED_ADMIN_EMAIL = 'lucivan.silva@gmail.com' as const;
export const SITE_ESSENCIAL_APPROVED_DEADLINE =
  'Primeira versão em até 5 dias úteis após confirmação do pagamento e recebimento do material completo.' as const;
export const BUYER_PENDING_CONFIRMATION_MESSAGE = 'Aguardando confirmação em até 24 horas' as const;

const FORBIDDEN_URL_PARAMS = new Set([
  'email',
  'e-mail',
  'cpf',
  'cnpj',
  'nome',
  'name',
  'phone',
  'telefone',
  'whatsapp',
  'senha',
  'password',
  'key',
  'api_key',
  'apikey',
  'token',
  'secret'
]);

const GENERIC_CHECKOUT_SEGMENTS = new Set(['pay', 'checkout', 'link', 'links', 'invoice', 'invoices']);

export interface BridgeCreateLinkPayload {
  handle: string;
  order_nsu: string;
  redirect_url: string;
  webhook_url?: string;
  payment_methods_enabled: Array<'pix' | 'credit_card'>;
  single_payment?: boolean;
  items: Array<{
    quantity: number;
    price: number;
    description: string;
  }>;
}

export interface BridgeCreateLinkResult {
  url: string;
  slug?: string;
  invoice_slug?: string;
  accountHandle?: string;
}

export interface BridgePaymentCheckResponse {
  success?: boolean;
  paid: boolean;
  amount: number;
  paid_amount: number;
  installments?: number;
  capture_method?: 'pix' | 'credit_card' | string;
  order_nsu?: string;
  slug?: string;
  invoice_slug?: string;
  transaction_nsu?: string;
  accountHandle?: string;
  currency?: string;
}

export interface BridgeTransport {
  createLink(
    payload: BridgeCreateLinkPayload,
    apiKey?: string
  ): Promise<BridgeCreateLinkResult>;
  checkPaymentStatus(
    payload: PaymentCheckPayload,
    apiKey?: string
  ): Promise<BridgePaymentCheckResponse>;
}

export interface NetlifyBridgeConfig {
  enabled: boolean;
  handle?: string;
  apiKey?: string;
  webhookUrl?: string;
  redirectUrl?: string;
  siteEssencialTermsApproved: boolean;
  siteEssencialDeadline: string;
  firebaseWebApiKey?: string;
  authorizedAdminEmail?: string;
  reconciliationPanelConfigured?: boolean;
}

export interface BridgeReadinessReport {
  ready: boolean;
  enabled: boolean;
  serviceId: typeof SITE_ESSENCIAL_SERVICE_ID;
  serviceName: string;
  amountCents: typeof SITE_ESSENCIAL_PRICE_CENTS;
  currency: typeof SITE_ESSENCIAL_CURRENCY;
  displayPrice: string;
  persistenceReady: boolean;
  reconciliationReady: boolean;
  termsApproved: boolean;
  approvedDeadlineText: string;
  emailMode: 'manual';
  emailAutomatedActive: false;
  deliveryFunctionActive: false;
  webhookAutomatedActive: false;
  notices: string[];
  blockers: string[];
  supplierIdentity: typeof OFFICIAL_SUPPLIER_IDENTITY;
}

export interface CreateSiteEssencialOrderInput {
  companyTenantId?: string;
  serviceId: string;
  proposalId: string;
  idempotencyKey: string;
  clientExpectedAmountCents?: number;
  customer: CustomerMinimalData;
  acceptance: ExplicitAcceptance;
  now?: Date;
}

export type CreateSiteEssencialOrderResult =
  | {
      ok: true;
      orderCode: string;
      serviceId: typeof SITE_ESSENCIAL_SERVICE_ID;
      amountCents: typeof SITE_ESSENCIAL_PRICE_CENTS;
      currency: typeof SITE_ESSENCIAL_CURRENCY;
      checkoutUrl: string;
      checkoutSlug: string;
      status: 'pending_payment';
      approvedDeadlineText: string;
      confirmationMessage: typeof BUYER_PENDING_CONFIRMATION_MESSAGE;
      emailAutomatedActive: false;
      deliveryFunctionActive: false;
    }
  | {
      ok: false;
      statusCode: number;
      code:
        | 'CHECKOUT_NOT_READY'
        | 'TENANT_MISMATCH'
        | 'ONLY_SITE_ESSENCIAL_ALLOWED'
        | 'PRICE_MISMATCH'
        | 'CUSTOMER_DATA_REQUIRED'
        | 'ACCEPTANCE_REQUIRED'
        | 'PROPOSAL_REQUIRED'
        | 'DUPLICATE_ORDER_BLOCKED'
        | 'ORDER_SAVE_FAILED'
        | 'PROVIDER_LINK_FAILED'
        | 'INVALID_PROVIDER_LINK';
      message: string;
      routeToBudget?: boolean;
      budgetUrl?: string;
      existingOrderCode?: string;
      blockers?: string[];
    };

export type BridgeConfirmResult =
  | {
      ok: true;
      alreadyConfirmed: boolean;
      status: 'confirmed';
      orderCode: string;
      serviceId: typeof SITE_ESSENCIAL_SERVICE_ID;
      amountCents: typeof SITE_ESSENCIAL_PRICE_CENTS;
      paidAmountCents: number;
      currency: typeof SITE_ESSENCIAL_CURRENCY;
      confirmedAt: string;
      confirmedBy: string;
      effectTriggeredCount: number;
      emailAutomatedActive: false;
      deliveryFunctionActive: false;
      message: string;
    }
  | {
      ok: false;
      statusCode: number;
      status: BridgeOrderStatus | 'disabled';
      code:
        | 'CHECKOUT_NOT_READY'
        | 'OWNER_AUTH_REQUIRED'
        | 'ORDER_NOT_FOUND'
        | 'MISSING_VERIFICATION_PARAMS'
        | 'ORDER_WITHOUT_PROVIDER_LINK'
        | 'TRANSACTION_ALREADY_USED'
        | 'PAYMENT_NOT_CONFIRMED'
        | 'VERIFICATION_MISMATCH'
        | 'INVALID_PROVIDER_LINK'
        | 'CONCURRENCY_CONFLICT'
        | 'PROVIDER_CHECK_FAILED';
      message: string;
      orderCode?: string;
    };

export interface WebhookExtractedIdentifiers {
  orderNsu: string;
  transactionNsu: string;
  invoiceSlug: string;
}

export type BridgeWebhookResult = {
  ok: false;
  statusCode: 202 | 403;
  webhookDisabledOrHintOnly: true;
  code: 'WEBHOOK_DISABLED_NO_SIGNATURE';
  emailAutomatedActive: false;
  deliveryFunctionActive: false;
  extractedInvoiceSlugPresent: boolean;
  confirmed: false;
  message: string;
};

/**
 * Resumo autenticado exibido exclusivamente no painel do proprietário (lucivan.silva@gmail.com).
 * Inclui nome e e-mail salvos do pedido somente nesta listagem protegida para resposta manual.
 * Nunca exposto em retorno, status, webhook, URL ou endpoints públicos.
 */
export interface SafeAdminOrderSummary {
  orderCode: string;
  serviceId: typeof SITE_ESSENCIAL_SERVICE_ID;
  amountCents: typeof SITE_ESSENCIAL_PRICE_CENTS;
  paidAmountCents?: number;
  currency: typeof SITE_ESSENCIAL_CURRENCY;
  status: BridgeOrderStatus;
  checkoutSlug: string;
  customerName: string;
  customerEmail: string;
  hintTransactionNsu?: string;
  hintSlug?: string;
  createdAt: string;
  updatedAt: string;
  lastHintSource?: 'redirect' | 'webhook';
  lastHintAt?: string;
  confirmedTransactionNsu?: string;
  confirmedAt?: string;
  confirmedBy?: string;
  effectTriggeredCount: number;
}

function isValidEmail(email: string): boolean {
  const trimmed = (email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 160;
}

function hasNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function normalizeHandle(raw?: string): string | undefined {
  const clean = (raw || '').trim().replace(/^\$+/, '');
  return clean || undefined;
}

function sanitizeIdentifier(raw?: string, maxLen = 128): string {
  const clean = (raw || '').trim();
  if (!clean || clean.length > maxLen) return '';
  if (!/^[a-zA-Z0-9._-]+$/.test(clean)) return '';
  return clean;
}

export function isSafeHttpsUrlWithoutPii(rawUrl?: string): boolean {
  if (!rawUrl) return false;
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    for (const [paramKey] of parsed.searchParams.entries()) {
      if (FORBIDDEN_URL_PARAMS.has(paramKey.trim().toLowerCase())) {
        return false;
      }
    }
    return true;
  } catch {
    return false;
  }
}

export function validateProviderCheckoutUrl(rawUrl: string): { valid: boolean; host: string } {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const allowed = (INFINITEPAY_ALLOWED_CHECKOUT_HOSTS as readonly string[]).includes(host);
    return {
      valid: parsed.protocol === 'https:' && allowed,
      host
    };
  } catch {
    return { valid: false, host: '' };
  }
}

/**
 * Extrai o slug documentado da resposta de criação de link da InfinitePay.
 */
export function extractSlugFromLinkResponse(
  linkResult: Pick<BridgeCreateLinkResult, 'url' | 'slug' | 'invoice_slug'>,
  merchantHandle?: string
): string {
  if (hasNonEmptyString(linkResult.invoice_slug)) {
    return linkResult.invoice_slug.trim();
  }
  if (hasNonEmptyString(linkResult.slug)) {
    return linkResult.slug.trim();
  }
  if (!hasNonEmptyString(linkResult.url)) {
    return '';
  }

  try {
    const parsed = new URL(linkResult.url.trim());
    const fromQuery =
      parsed.searchParams.get('l') ||
      parsed.searchParams.get('invoice_slug') ||
      parsed.searchParams.get('slug');
    if (hasNonEmptyString(fromQuery)) {
      return fromQuery.trim();
    }

    const segments = parsed.pathname
      .split('/')
      .map((s) => s.trim())
      .filter(Boolean);
    if (segments.length === 0) {
      return '';
    }

    const normalizedHandle = (merchantHandle || '').trim().replace(/^\$+/, '').toLowerCase();
    if (segments.length >= 2) {
      const candidate = segments[segments.length - 1];
      if (
        candidate.toLowerCase() !== normalizedHandle &&
        !GENERIC_CHECKOUT_SEGMENTS.has(candidate.toLowerCase())
      ) {
        return candidate;
      }
    }

    if (segments.length === 1) {
      const only = segments[0];
      if (
        only.toLowerCase() !== normalizedHandle &&
        !GENERIC_CHECKOUT_SEGMENTS.has(only.toLowerCase())
      ) {
        return only;
      }
    }

    return '';
  } catch {
    return '';
  }
}

export function extractWebhookIdentifiers(rawPayload: string): WebhookExtractedIdentifiers {
  try {
    const parsed = JSON.parse(rawPayload || '{}') as Record<string, unknown>;
    const orderNsu = typeof parsed.order_nsu === 'string' ? sanitizeIdentifier(parsed.order_nsu) : '';
    const transactionNsu =
      typeof parsed.transaction_nsu === 'string' ? sanitizeIdentifier(parsed.transaction_nsu) : '';
    const rawSlug =
      typeof parsed.invoice_slug === 'string' && parsed.invoice_slug.trim()
        ? parsed.invoice_slug
        : typeof parsed.slug === 'string'
        ? parsed.slug
        : '';
    const invoiceSlug = sanitizeIdentifier(rawSlug);

    return { orderNsu, transactionNsu, invoiceSlug };
  } catch {
    return { orderNsu: '', transactionNsu: '', invoiceSlug: '' };
  }
}

export function generateServerOrderCode(now: Date = new Date()): string {
  const yyyy = now.getUTCFullYear();
  const mm = String(now.getUTCMonth() + 1).padStart(2, '0');
  const dd = String(now.getUTCDate()).padStart(2, '0');
  const rand = crypto.randomBytes(4).toString('hex').toUpperCase();
  return `ID-${yyyy}${mm}${dd}-${rand}`;
}

/**
 * Configura a ponte oficial conforme o contrato InfinitePay Checkout Integrado (handle, /links e /payment_check).
 * Não exige API key nem segredo/URL de webhook para operação com conciliação manual autenticada.
 */
export function createNetlifyBridgeConfigFromEnv(): NetlifyBridgeConfig {
  const envDeadline = (process.env.SITE_ESSENCIAL_DEADLINE || '').trim();
  const firebaseWebApiKey = (process.env.FIREBASE_WEB_API_KEY || '').trim() || undefined;

  return {
    enabled: process.env.INFINITEPAY_CHECKOUT_ENABLED === 'true',
    handle: normalizeHandle(process.env.INFINITEPAY_HANDLE),
    apiKey: (process.env.INFINITEPAY_API_KEY || '').trim() || undefined,
    redirectUrl: (process.env.INFINITEPAY_REDIRECT_URL || '').trim() || undefined,
    webhookUrl: (process.env.INFINITEPAY_WEBHOOK_URL || '').trim() || undefined,
    siteEssencialTermsApproved: process.env.SITE_ESSENCIAL_TERMS_APPROVED === 'true',
    siteEssencialDeadline: envDeadline || SITE_ESSENCIAL_APPROVED_DEADLINE,
    firebaseWebApiKey,
    authorizedAdminEmail: AUTHORIZED_ADMIN_EMAIL,
    reconciliationPanelConfigured: Boolean(firebaseWebApiKey)
  };
}

export class LiveInfinitePayBridgeTransport implements BridgeTransport {
  async createLink(
    payload: BridgeCreateLinkPayload,
    apiKey?: string
  ): Promise<BridgeCreateLinkResult> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (hasNonEmptyString(apiKey)) {
      headers['X-Api-Key'] = apiKey.trim();
    }

    const response = await fetch(`${INFINITEPAY_API_BASE_URL}/links`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`InfinitePay /links falhou com status ${response.status}`);
    }

    const data = (await response.json()) as Partial<BridgeCreateLinkResult>;
    if (!hasNonEmptyString(data.url)) {
      throw new Error('Resposta inválida da InfinitePay ao criar link (url ausente).');
    }

    return {
      url: data.url,
      ...(hasNonEmptyString(data.slug) ? { slug: data.slug.trim() } : {}),
      ...(hasNonEmptyString(data.invoice_slug) ? { invoice_slug: data.invoice_slug.trim() } : {}),
      ...(hasNonEmptyString(data.accountHandle) ? { accountHandle: data.accountHandle.trim() } : {})
    };
  }

  async checkPaymentStatus(
    payload: PaymentCheckPayload,
    apiKey?: string
  ): Promise<BridgePaymentCheckResponse> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json'
    };
    if (hasNonEmptyString(apiKey)) {
      headers['X-Api-Key'] = apiKey.trim();
    }

    const response = await fetch(`${INFINITEPAY_API_BASE_URL}/payment_check`, {
      method: 'POST',
      headers,
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`InfinitePay /payment_check falhou com status ${response.status}`);
    }

    return (await response.json()) as BridgePaymentCheckResponse;
  }
}

export async function verifyAdminFirebaseToken(
  authHeader: string | null | undefined,
  config: NetlifyBridgeConfig
): Promise<
  | { ok: true; email: string; displayName?: string; photoUrl?: string }
  | { ok: false; statusCode: number; message: string }
> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return { ok: false, statusCode: 401, message: 'Token de autenticação ausente.' };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken) {
    return { ok: false, statusCode: 401, message: 'Token de autenticação vazio.' };
  }
  if (!config.firebaseWebApiKey) {
    return {
      ok: false,
      statusCode: 503,
      message: 'Validação de administrador indisponível no servidor.'
    };
  }

  try {
    const fbRes = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(config.firebaseWebApiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );

    const fbData = (await fbRes.json().catch(() => ({}))) as {
      users?: Array<{
        email?: string;
        emailVerified?: boolean;
        displayName?: string;
        photoUrl?: string;
      }>;
    };

    const user = fbData.users?.[0];
    if (!fbRes.ok || !user?.email) {
      return { ok: false, statusCode: 401, message: 'Sessão inválida ou expirada.' };
    }

    const expectedEmail = (config.authorizedAdminEmail || AUTHORIZED_ADMIN_EMAIL).toLowerCase();
    const normalizedEmail = user.email.trim().toLowerCase();

    if (normalizedEmail !== expectedEmail || user.emailVerified === false) {
      return {
        ok: false,
        statusCode: 403,
        message: 'Conta autenticada sem permissão administrativa.'
      };
    }

    return {
      ok: true,
      email: normalizedEmail,
      ...(typeof user.displayName === 'string' && user.displayName.trim()
        ? { displayName: user.displayName.trim() }
        : {}),
      ...(typeof user.photoUrl === 'string' && user.photoUrl.trim()
        ? { photoUrl: user.photoUrl.trim() }
        : {})
    };
  } catch {
    return { ok: false, statusCode: 502, message: 'Falha ao verificar autenticação administrativa.' };
  }
}

export class NetlifyInfinitePayBridgeService {
  private readonly config: NetlifyBridgeConfig;
  private readonly store: NetlifyOrderBridgeStore;
  private readonly transport: BridgeTransport;

  constructor(
    config: NetlifyBridgeConfig,
    store: NetlifyOrderBridgeStore,
    transport?: BridgeTransport
  ) {
    this.config = {
      ...config,
      handle: normalizeHandle(config.handle),
      siteEssencialDeadline: (config.siteEssencialDeadline || '').trim() || SITE_ESSENCIAL_APPROVED_DEADLINE
    };
    this.store = store;
    this.transport = transport || new LiveInfinitePayBridgeTransport();
  }

  async evaluateReadiness(): Promise<BridgeReadinessReport> {
    const service = resolveCatalogService(SITE_ESSENCIAL_SERVICE_ID)!;
    const blockers: string[] = [];

    if (!this.config.enabled) {
      blockers.push('Checkout InfinitePay desligado no servidor (INFINITEPAY_CHECKOUT_ENABLED=false).');
    }
    if (!this.config.handle) {
      blockers.push('InfiniteTag da conta (INFINITEPAY_HANDLE) não configurada no servidor.');
    }
    if (!isSafeHttpsUrlWithoutPii(this.config.redirectUrl)) {
      blockers.push(
        'URL HTTPS de retorno sem dados pessoais (INFINITEPAY_REDIRECT_URL) não configurada.'
      );
    }

    const storeHealthy = this.store.isPersistent && (await this.store.checkHealth());
    if (!storeHealthy) {
      blockers.push(
        'Armazenamento privado persistente (Netlify Blobs no mesmo projeto) indisponível neste ambiente.'
      );
    }

    const reconciliationReady =
      storeHealthy &&
      Boolean(this.config.firebaseWebApiKey) &&
      (this.config.reconciliationPanelConfigured !== false);
    if (!reconciliationReady) {
      blockers.push(
        'Conciliação autenticada do proprietário indisponível (configure FIREBASE_WEB_API_KEY e persistência Netlify Blobs antes de liberar vendas).'
      );
    }

    if (!this.config.siteEssencialTermsApproved) {
      blockers.push(
        'Termos do Site Essencial ainda não liberados para venda (SITE_ESSENCIAL_TERMS_APPROVED=false).'
      );
    }

    const notices = [
      'Retorno do navegador nunca confirma pagamento: o comprador verá “Aguardando confirmação em até 24 horas”.',
      'Somente o proprietário autenticado (lucivan.silva@gmail.com) pode confirmar pedidos no painel após verificação oficial no /payment_check.',
      'E-mail ao comprador é manual nesta fase (envio automático inativo).',
      'Webhook sem assinatura oficial permanece desativado para confirmação; não é exigido para operação manual.'
    ];

    return {
      ready: blockers.length === 0,
      enabled: this.config.enabled,
      serviceId: SITE_ESSENCIAL_SERVICE_ID,
      serviceName: service.name,
      amountCents: SITE_ESSENCIAL_PRICE_CENTS,
      currency: SITE_ESSENCIAL_CURRENCY,
      displayPrice: 'R$ 350,00',
      persistenceReady: storeHealthy,
      reconciliationReady,
      termsApproved: this.config.siteEssencialTermsApproved,
      approvedDeadlineText: this.config.siteEssencialDeadline,
      emailMode: 'manual',
      emailAutomatedActive: false,
      deliveryFunctionActive: false,
      webhookAutomatedActive: false,
      notices,
      blockers,
      supplierIdentity: OFFICIAL_SUPPLIER_IDENTITY
    };
  }

  async createSiteEssencialOrderAndLink(
    input: CreateSiteEssencialOrderInput
  ): Promise<CreateSiteEssencialOrderResult> {
    const tenant = (input.companyTenantId || COMPANY_TENANT_ID).trim();
    if (tenant !== COMPANY_TENANT_ID) {
      return {
        ok: false,
        statusCode: 403,
        code: 'TENANT_MISMATCH',
        message: 'Empresa não autorizada.'
      };
    }

    const readiness = await this.evaluateReadiness();
    if (!readiness.ready) {
      return {
        ok: false,
        statusCode: 503,
        code: 'CHECKOUT_NOT_READY',
        message: 'Compra do Site Essencial bloqueada enquanto houver condições obrigatórias pendentes.',
        blockers: readiness.blockers
      };
    }

    const resolved = resolveCatalogService(input.serviceId || '');
    if (!resolved || resolved.serviceId !== SITE_ESSENCIAL_SERVICE_ID) {
      return {
        ok: false,
        statusCode: 403,
        code: 'ONLY_SITE_ESSENCIAL_ALLOWED',
        message:
          'Este checkout processa exclusivamente o Site Essencial (R$ 350,00). Demais serviços seguem para orçamento.',
        routeToBudget: true,
        budgetUrl: '/orcamento/'
      };
    }

    if (
      input.clientExpectedAmountCents !== undefined &&
      input.clientExpectedAmountCents !== SITE_ESSENCIAL_PRICE_CENTS
    ) {
      return {
        ok: false,
        statusCode: 400,
        code: 'PRICE_MISMATCH',
        message: 'Valor divergente do preço oficial do servidor (R$ 350,00 / 35000 centavos).'
      };
    }

    const cleanName = (input.customer?.name || '').trim();
    const cleanEmail = (input.customer?.email || '').trim().toLowerCase();
    if (cleanName.length < 2 || cleanName.length > 120 || !isValidEmail(cleanEmail)) {
      return {
        ok: false,
        statusCode: 400,
        code: 'CUSTOMER_DATA_REQUIRED',
        message: 'Informe nome válido e e-mail válido para registrar o pedido.'
      };
    }

    const acc = input.acceptance;
    if (
      !acc ||
      acc.contractAccepted !== true ||
      acc.totalAccepted !== true ||
      acc.conditionsReviewed !== true ||
      acc.supplierIdentityConfirmed !== true ||
      acc.acceptedTotalCents !== SITE_ESSENCIAL_PRICE_CENTS ||
      !(acc.acceptedAt || '').trim()
    ) {
      return {
        ok: false,
        statusCode: 400,
        code: 'ACCEPTANCE_REQUIRED',
        message: 'Aceite explícito da proposta, valor, prazo e condições é obrigatório antes do pagamento.'
      };
    }

    const cleanProposalId = (input.proposalId || '').trim();
    const cleanIdempotencyKey = (input.idempotencyKey || '').trim();
    if (cleanProposalId.length < 4 || cleanIdempotencyKey.length < 8) {
      return {
        ok: false,
        statusCode: 400,
        code: 'PROPOSAL_REQUIRED',
        message: 'Identificadores de proposta e idempotência são obrigatórios.'
      };
    }

    const now = input.now || new Date();
    const orderCode = generateServerOrderCode(now);
    const nowIso = now.toISOString();

    const idemKey = buildIdempotencyLockKey(COMPANY_TENANT_ID, cleanIdempotencyKey);
    const idemLock = await this.store.acquireLockOnce(idemKey, {
      orderCode,
      createdAt: nowIso,
      kind: 'idempotency'
    });
    if (!idemLock.acquired) {
      const existing = await this.store.getLock(idemKey);
      return {
        ok: false,
        statusCode: 409,
        code: 'DUPLICATE_ORDER_BLOCKED',
        message: 'Solicitação duplicada detectada; reutilização bloqueada.',
        ...(existing?.orderCode ? { existingOrderCode: existing.orderCode } : {})
      };
    }

    const proposalKey = buildProposalLockKey(COMPANY_TENANT_ID, cleanProposalId);
    const proposalLock = await this.store.acquireLockOnce(proposalKey, {
      orderCode,
      createdAt: nowIso,
      kind: 'proposal'
    });
    if (!proposalLock.acquired) {
      const existing = await this.store.getLock(proposalKey);
      return {
        ok: false,
        statusCode: 409,
        code: 'DUPLICATE_ORDER_BLOCKED',
        message: 'Proposta já possui pedido registrado.',
        ...(existing?.orderCode ? { existingOrderCode: existing.orderCode } : {})
      };
    }

    const initialRecord: BridgeOrderRecord = {
      orderCode,
      companyTenantId: COMPANY_TENANT_ID,
      proposalId: cleanProposalId,
      idempotencyKey: cleanIdempotencyKey,
      serviceId: SITE_ESSENCIAL_SERVICE_ID,
      serviceName: resolved.name,
      pricingCategory: resolved.pricingCategory,
      currency: SITE_ESSENCIAL_CURRENCY,
      amountCents: SITE_ESSENCIAL_PRICE_CENTS,
      scopeSummary: resolved.officialScopeSummary,
      approvedDeadlineText: this.config.siteEssencialDeadline,
      domainAndHostingTerms: resolved.domainAndHostingTerms,
      customerName: cleanName,
      customerEmail: cleanEmail,
      supplierIdentity: OFFICIAL_SUPPLIER_IDENTITY,
      status: 'awaiting_provider_link',
      providerHost: 'checkout.infinitepay.io',
      providerHandle: this.config.handle!,
      checkoutUrl: '',
      checkoutSlug: '',
      paymentMethodsEnabled: ['pix', 'credit_card'],
      createdAt: nowIso,
      updatedAt: nowIso,
      effectTriggeredCount: 0,
      emailAutomatedActive: false,
      deliveryFunctionActive: false
    };

    const saved = await this.store.saveNewOrder(initialRecord);
    if (!saved.ok || !saved.etag) {
      return {
        ok: false,
        statusCode: 409,
        code: 'ORDER_SAVE_FAILED',
        message: 'Não foi possível gravar o pedido inicial de forma condicional.'
      };
    }

    const payload: BridgeCreateLinkPayload = {
      handle: this.config.handle!,
      order_nsu: orderCode,
      redirect_url: this.config.redirectUrl!,
      payment_methods_enabled: ['pix', 'credit_card'],
      single_payment: true,
      items: [
        {
          quantity: 1,
          price: SITE_ESSENCIAL_PRICE_CENTS,
          description: 'Site Essencial / Cartão Digital - ID Criações'
        }
      ]
    };

    if (isSafeHttpsUrlWithoutPii(this.config.webhookUrl)) {
      payload.webhook_url = this.config.webhookUrl;
    }

    let linkResult: BridgeCreateLinkResult;
    try {
      linkResult = await this.transport.createLink(payload, this.config.apiKey);
    } catch {
      const current = await this.store.getOrderWithEtag(orderCode);
      if (current) {
        await this.store.updateOrderIfMatch(
          {
            ...current.record,
            status: 'link_failed',
            updatedAt: new Date().toISOString(),
            linkFailureReason: 'Falha ao solicitar link oficial na InfinitePay.'
          },
          current.etag
        );
      }
      return {
        ok: false,
        statusCode: 502,
        code: 'PROVIDER_LINK_FAILED',
        message: 'Pedido salvo, mas houve falha ao gerar o link na InfinitePay. Tente novamente.',
        existingOrderCode: orderCode
      };
    }

    const urlValidation = validateProviderCheckoutUrl(linkResult.url);
    const handleMismatch =
      Boolean(linkResult.accountHandle) &&
      normalizeHandle(linkResult.accountHandle) !== this.config.handle;

    if (!urlValidation.valid || handleMismatch) {
      const current = await this.store.getOrderWithEtag(orderCode);
      if (current) {
        await this.store.updateOrderIfMatch(
          {
            ...current.record,
            status: 'verification_mismatch',
            updatedAt: new Date().toISOString(),
            linkFailureReason: 'Link retornado fora do domínio ou conta oficial.'
          },
          current.etag
        );
      }
      return {
        ok: false,
        statusCode: 502,
        code: 'INVALID_PROVIDER_LINK',
        message: 'O link retornado não pertence ao domínio oficial ou à conta configurada.',
        existingOrderCode: orderCode
      };
    }

    const extractedSlug = extractSlugFromLinkResponse(linkResult, this.config.handle);
    const latestBeforeUpdate = await this.store.getOrderWithEtag(orderCode);
    const targetEtag = latestBeforeUpdate?.etag || saved.etag;
    const updatedRecord: BridgeOrderRecord = {
      ...(latestBeforeUpdate?.record || initialRecord),
      status: 'pending_payment',
      providerHost: urlValidation.host,
      checkoutUrl: linkResult.url,
      checkoutSlug: extractedSlug,
      updatedAt: new Date().toISOString()
    };

    const conditionalUpdate = await this.store.updateOrderIfMatch(updatedRecord, targetEtag);
    if (!conditionalUpdate.ok) {
      return {
        ok: false,
        statusCode: 409,
        code: 'ORDER_SAVE_FAILED',
        message: 'Concorrência detectada ao atualizar link do pedido.',
        existingOrderCode: orderCode
      };
    }

    return {
      ok: true,
      orderCode,
      serviceId: SITE_ESSENCIAL_SERVICE_ID,
      amountCents: SITE_ESSENCIAL_PRICE_CENTS,
      currency: SITE_ESSENCIAL_CURRENCY,
      checkoutUrl: linkResult.url,
      checkoutSlug: extractedSlug,
      status: 'pending_payment',
      approvedDeadlineText: this.config.siteEssencialDeadline,
      confirmationMessage: BUYER_PENDING_CONFIRMATION_MESSAGE,
      emailAutomatedActive: false,
      deliveryFunctionActive: false
    };
  }

  /**
   * Retorno do comprador apenas registra sinalização pendente (e dicas sanitizadas se presentes)
   * sem jamais consultar confirmação nem alterar o pedido para pago.
   */
  async recordReturnHint(params: {
    orderCode: string;
    transactionNsu?: string;
    slug?: string;
    now?: Date;
  }): Promise<{
    ok: boolean;
    statusCode: number;
    orderCode?: string;
    status: BridgeOrderStatus | 'not_found';
    message: string;
    emailAutomatedActive: false;
    deliveryFunctionActive: false;
  }> {
    const cleanOrderCode = sanitizeIdentifier(params.orderCode, 64);
    if (!cleanOrderCode) {
      return {
        ok: false,
        statusCode: 400,
        status: 'not_found',
        message: BUYER_PENDING_CONFIRMATION_MESSAGE,
        emailAutomatedActive: false,
        deliveryFunctionActive: false
      };
    }

    const found = await this.store.getOrderWithEtag(cleanOrderCode);
    if (!found) {
      return {
        ok: false,
        statusCode: 404,
        status: 'not_found',
        message: 'Pedido não localizado. Caso tenha realizado o pagamento, aguarde ou entre em contato por e-mail.',
        emailAutomatedActive: false,
        deliveryFunctionActive: false
      };
    }

    const { record, etag } = found;
    if (record.status === 'confirmed' || record.effectTriggeredCount > 0) {
      return {
        ok: true,
        statusCode: 200,
        orderCode: record.orderCode,
        status: 'confirmed',
        message: 'Pagamento confirmado pela ID Criações.',
        emailAutomatedActive: false,
        deliveryFunctionActive: false
      };
    }

    const cleanTxHint = sanitizeIdentifier(params.transactionNsu);
    const cleanSlugHint = sanitizeIdentifier(params.slug);
    const nextStatus: BridgeOrderStatus =
      record.status === 'verification_mismatch' ? 'verification_mismatch' : 'pending_verification';

    await this.store.updateOrderIfMatch(
      {
        ...record,
        status: nextStatus,
        lastHintSource: 'redirect',
        lastHintAt: (params.now || new Date()).toISOString(),
        ...(cleanTxHint && !record.hintTransactionNsu ? { hintTransactionNsu: cleanTxHint } : {}),
        ...(cleanSlugHint && !record.hintSlug ? { hintSlug: cleanSlugHint } : {}),
        updatedAt: (params.now || new Date()).toISOString()
      },
      etag
    );

    return {
      ok: true,
      statusCode: 202,
      orderCode: record.orderCode,
      status: nextStatus,
      message: BUYER_PENDING_CONFIRMATION_MESSAGE,
      emailAutomatedActive: false,
      deliveryFunctionActive: false
    };
  }

  /**
   * Confirmação exclusiva pelo proprietário autenticado (lucivan.silva@gmail.com) via painel,
   * após consulta oficial /payment_check com correspondência exata de código, transação, slug e valor (35000 BRL).
   */
  async confirmOrderViaPaymentCheck(params: {
    orderCode: string;
    transactionNsu: string;
    slug?: string;
    allowStoredSlugFallback?: boolean;
    confirmedByEmail?: string;
    now?: Date;
  }): Promise<BridgeConfirmResult> {
    const ownerEmail = (params.confirmedByEmail || '').trim().toLowerCase();
    const expectedOwner = (this.config.authorizedAdminEmail || AUTHORIZED_ADMIN_EMAIL).toLowerCase();
    if (!ownerEmail || ownerEmail !== expectedOwner) {
      return {
        ok: false,
        statusCode: 403,
        status: 'pending_verification',
        code: 'OWNER_AUTH_REQUIRED',
        message: 'Somente o proprietário autenticado pode confirmar pagamentos.'
      };
    }

    if (!this.config.handle || !this.store.isPersistent) {
      return {
        ok: false,
        statusCode: 503,
        status: 'disabled',
        code: 'CHECKOUT_NOT_READY',
        message: 'Conciliação oficial indisponível enquanto INFINITEPAY_HANDLE ou persistência estiverem ausentes.'
      };
    }

    const cleanOrderCode = (params.orderCode || '').trim();
    const cleanTx = (params.transactionNsu || '').trim();
    const requestedSlug = (params.slug || '').trim();

    if (!cleanOrderCode || !cleanTx) {
      return {
        ok: false,
        statusCode: 400,
        status: 'pending_verification',
        code: 'MISSING_VERIFICATION_PARAMS',
        message: 'Código do pedido (order_nsu) e identificador de transação (transaction_nsu) são obrigatórios.'
      };
    }

    const found = await this.store.getOrderWithEtag(cleanOrderCode);
    if (!found) {
      return {
        ok: false,
        statusCode: 404,
        status: 'pending_verification',
        code: 'ORDER_NOT_FOUND',
        message: 'Pedido não encontrado.'
      };
    }

    const { record, etag } = found;
    if (record.status === 'confirmed' || record.effectTriggeredCount > 0) {
      return {
        ok: true,
        alreadyConfirmed: true,
        status: 'confirmed',
        orderCode: record.orderCode,
        serviceId: SITE_ESSENCIAL_SERVICE_ID,
        amountCents: SITE_ESSENCIAL_PRICE_CENTS,
        paidAmountCents: record.paidAmountCents || SITE_ESSENCIAL_PRICE_CENTS,
        currency: SITE_ESSENCIAL_CURRENCY,
        confirmedAt: record.confirmedAt || record.updatedAt,
        confirmedBy: record.confirmedBy || expectedOwner,
        effectTriggeredCount: record.effectTriggeredCount,
        emailAutomatedActive: false,
        deliveryFunctionActive: false,
        message: 'Pagamento já confirmado anteriormente.'
      };
    }

    if (!record.checkoutUrl || record.status === 'awaiting_provider_link' || record.status === 'link_failed') {
      return {
        ok: false,
        statusCode: 409,
        status: record.status,
        code: 'ORDER_WITHOUT_PROVIDER_LINK',
        orderCode: record.orderCode,
        message: 'Pedido não possui cobrança oficial vinculada.'
      };
    }

    const slugToVerify =
      requestedSlug ||
      (params.allowStoredSlugFallback ? record.checkoutSlug || record.hintSlug || '' : '');
    if (!slugToVerify || (record.checkoutSlug && slugToVerify !== record.checkoutSlug)) {
      await this.store.updateOrderIfMatch(
        {
          ...record,
          status: 'verification_mismatch',
          updatedAt: new Date().toISOString()
        },
        etag
      );
      return {
        ok: false,
        statusCode: 422,
        status: 'verification_mismatch',
        code: 'VERIFICATION_MISMATCH',
        orderCode: record.orderCode,
        message: 'Identificador da fatura (slug) ausente ou divergente do pedido registrado.'
      };
    }

    const linkCheck = validateProviderCheckoutUrl(record.checkoutUrl);
    if (!linkCheck.valid || normalizeHandle(record.providerHandle) !== this.config.handle) {
      return {
        ok: false,
        statusCode: 422,
        status: 'verification_mismatch',
        code: 'INVALID_PROVIDER_LINK',
        orderCode: record.orderCode,
        message: 'Identidade da cobrança não corresponde à conta oficial configurada.'
      };
    }

    const txLockKey = buildTransactionLockKey(COMPANY_TENANT_ID, cleanTx);
    const existingTxLock = await this.store.getLock(txLockKey);
    if (existingTxLock && existingTxLock.orderCode !== record.orderCode) {
      return {
        ok: false,
        statusCode: 409,
        status: 'verification_mismatch',
        code: 'TRANSACTION_ALREADY_USED',
        orderCode: record.orderCode,
        message: 'Transação já vinculada a outro pedido.'
      };
    }

    let checkRes: BridgePaymentCheckResponse;
    try {
      checkRes = await this.transport.checkPaymentStatus(
        {
          handle: this.config.handle,
          order_nsu: record.orderCode,
          transaction_nsu: cleanTx,
          slug: slugToVerify
        },
        this.config.apiKey
      );
    } catch {
      return {
        ok: false,
        statusCode: 502,
        status: 'pending_verification',
        code: 'PROVIDER_CHECK_FAILED',
        orderCode: record.orderCode,
        message: 'Falha ao consultar payment_check na InfinitePay; pedido permanece pendente.'
      };
    }

    if (checkRes.success !== true || checkRes.paid !== true) {
      await this.store.updateOrderIfMatch(
        {
          ...record,
          status: 'pending_verification',
          updatedAt: new Date().toISOString()
        },
        etag
      );
      return {
        ok: false,
        statusCode: 202,
        status: 'pending_verification',
        code: 'PAYMENT_NOT_CONFIRMED',
        orderCode: record.orderCode,
        message: 'Pagamento ainda não liquidado segundo a consulta oficial payment_check.'
      };
    }

    const orderMatches =
      !hasNonEmptyString(checkRes.order_nsu) || checkRes.order_nsu.trim() === record.orderCode;
    const responseSlug = hasNonEmptyString(checkRes.invoice_slug)
      ? checkRes.invoice_slug.trim()
      : hasNonEmptyString(checkRes.slug)
      ? checkRes.slug.trim()
      : '';
    const slugMatches = !responseSlug || responseSlug === slugToVerify;
    const txMatches =
      !hasNonEmptyString(checkRes.transaction_nsu) || checkRes.transaction_nsu.trim() === cleanTx;
    const handleMatches =
      !hasNonEmptyString(checkRes.accountHandle) ||
      normalizeHandle(checkRes.accountHandle) === this.config.handle;
    const currencyMatches =
      !hasNonEmptyString(checkRes.currency) ||
      checkRes.currency.trim().toUpperCase() === SITE_ESSENCIAL_CURRENCY;

    // amount exatamente 35000 centavos (BRL) e paid_amount inteiro >= amount (acréscimo eventual de tarifa InfinitePay)
    const amountMatches =
      Number.isInteger(checkRes.amount) &&
      checkRes.amount === SITE_ESSENCIAL_PRICE_CENTS &&
      Number.isInteger(checkRes.paid_amount) &&
      checkRes.paid_amount >= checkRes.amount;

    if (
      !orderMatches ||
      !slugMatches ||
      !txMatches ||
      !handleMatches ||
      !currencyMatches ||
      !amountMatches
    ) {
      await this.store.updateOrderIfMatch(
        {
          ...record,
          status: 'verification_mismatch',
          updatedAt: new Date().toISOString()
        },
        etag
      );
      return {
        ok: false,
        statusCode: 422,
        status: 'verification_mismatch',
        code: 'VERIFICATION_MISMATCH',
        orderCode: record.orderCode,
        message:
          'Divergência entre código do pedido, transação, slug, conta, moeda ou valor exato (R$ 350,00) no payment_check.'
      };
    }

    const nowIso = (params.now || new Date()).toISOString();
    const txClaim = await this.store.acquireLockOnce(txLockKey, {
      orderCode: record.orderCode,
      createdAt: nowIso,
      kind: 'transaction'
    });
    if (!txClaim.acquired) {
      const winner = await this.store.getLock(txLockKey);
      if (winner && winner.orderCode !== record.orderCode) {
        return {
          ok: false,
          statusCode: 409,
          status: 'verification_mismatch',
          code: 'TRANSACTION_ALREADY_USED',
          orderCode: record.orderCode,
          message: 'Transação já utilizada para baixar outro pedido.'
        };
      }
    }

    const confirmedRecord: BridgeOrderRecord = {
      ...record,
      checkoutSlug: record.checkoutSlug || slugToVerify,
      status: 'confirmed',
      confirmedTransactionNsu: cleanTx,
      confirmedAt: nowIso,
      confirmedBy: ownerEmail,
      paidAmountCents: checkRes.paid_amount,
      ...(hasNonEmptyString(checkRes.capture_method) ? { captureMethod: checkRes.capture_method.trim() } : {}),
      ...(typeof checkRes.installments === 'number' && Number.isInteger(checkRes.installments)
        ? { installments: checkRes.installments }
        : {}),
      updatedAt: nowIso,
      effectTriggeredCount: 1,
      emailAutomatedActive: false,
      deliveryFunctionActive: false,
      postPaymentMessageDraft: buildPostPaymentMessageDraft({
        orderCode: record.orderCode,
        serviceName: record.serviceName,
        amountCents: SITE_ESSENCIAL_PRICE_CENTS,
        separateMonthlyCents: null,
        approvedDeadlineText: record.approvedDeadlineText
      }),
      emailConfirmationDraft: buildEmailConfirmationDraft({
        orderCode: record.orderCode,
        serviceName: record.serviceName,
        scopeSummary: record.scopeSummary,
        approvedDeadlineText: record.approvedDeadlineText,
        amountCents: SITE_ESSENCIAL_PRICE_CENTS,
        separateMonthlyCents: null,
        customerName: record.customerName,
        customerEmail: record.customerEmail
      })
    };

    const conditionalWrite = await this.store.updateOrderIfMatch(confirmedRecord, etag);
    if (!conditionalWrite.ok) {
      const reread = await this.store.getOrderWithEtag(record.orderCode);
      if (reread && reread.record.status === 'confirmed') {
        return {
          ok: true,
          alreadyConfirmed: true,
          status: 'confirmed',
          orderCode: reread.record.orderCode,
          serviceId: SITE_ESSENCIAL_SERVICE_ID,
          amountCents: SITE_ESSENCIAL_PRICE_CENTS,
          paidAmountCents: reread.record.paidAmountCents || SITE_ESSENCIAL_PRICE_CENTS,
          currency: SITE_ESSENCIAL_CURRENCY,
          confirmedAt: reread.record.confirmedAt || reread.record.updatedAt,
          confirmedBy: reread.record.confirmedBy || ownerEmail,
          effectTriggeredCount: reread.record.effectTriggeredCount,
          emailAutomatedActive: false,
          deliveryFunctionActive: false,
          message: 'Pedido já confirmado em processamento concorrente; efeito mantido único.'
        };
      }
      return {
        ok: false,
        statusCode: 409,
        status: reread?.record.status || 'pending_verification',
        code: 'CONCURRENCY_CONFLICT',
        orderCode: record.orderCode,
        message: 'Conflito de versão condicional ao atualizar pedido; execute conciliação novamente.'
      };
    }

    return {
      ok: true,
      alreadyConfirmed: false,
      status: 'confirmed',
      orderCode: confirmedRecord.orderCode,
      serviceId: SITE_ESSENCIAL_SERVICE_ID,
      amountCents: SITE_ESSENCIAL_PRICE_CENTS,
      paidAmountCents: confirmedRecord.paidAmountCents || SITE_ESSENCIAL_PRICE_CENTS,
      currency: SITE_ESSENCIAL_CURRENCY,
      confirmedAt: nowIso,
      confirmedBy: ownerEmail,
      effectTriggeredCount: 1,
      emailAutomatedActive: false,
      deliveryFunctionActive: false,
      message:
        'Pagamento confirmado por verificação oficial no payment_check e ação autenticada do proprietário.'
    };
  }

  /**
   * Webhook sem assinatura oficial nunca confirma pagamento nem grava como aceito.
   * Apenas retorna aviso sem efeito de confirmação; se o pedido existir, não altera status para pago.
   */
  async handleWebhookNotification(params: {
    rawPayload: string;
  }): Promise<BridgeWebhookResult> {
    const extracted = extractWebhookIdentifiers(params.rawPayload);

    return {
      ok: false,
      statusCode: 403,
      webhookDisabledOrHintOnly: true,
      code: 'WEBHOOK_DISABLED_NO_SIGNATURE',
      confirmed: false,
      emailAutomatedActive: false,
      deliveryFunctionActive: false,
      extractedInvoiceSlugPresent: Boolean(extracted.invoiceSlug),
      message:
        'Webhook sem assinatura oficial não é confiável para confirmação: nenhum pagamento foi gravado como aceito. Use o painel autenticado para verificar e confirmar via payment_check.'
    };
  }

  async listOrdersForAdmin(limit = 50, requestedByEmail?: string): Promise<SafeAdminOrderSummary[]> {
    const ownerEmail = (requestedByEmail || '').trim().toLowerCase();
    const expectedOwner = (this.config.authorizedAdminEmail || AUTHORIZED_ADMIN_EMAIL).toLowerCase();
    if (!ownerEmail || ownerEmail !== expectedOwner) {
      throw new Error('OWNER_AUTH_REQUIRED');
    }

    const entries = await this.store.listOrders(limit);
    const summaries: SafeAdminOrderSummary[] = [];

    for (const entry of entries) {
      const orderCode = entry.key.replace(/^orders\//, '');
      const loaded = await this.store.getOrderWithEtag(orderCode);
      if (!loaded) continue;
      const r = loaded.record;
      if (r.companyTenantId !== COMPANY_TENANT_ID) continue;
      summaries.push({
        orderCode: r.orderCode,
        serviceId: r.serviceId,
        amountCents: r.amountCents,
        ...(typeof r.paidAmountCents === 'number' ? { paidAmountCents: r.paidAmountCents } : {}),
        currency: r.currency,
        status: r.status,
        checkoutSlug: r.checkoutSlug,
        customerName: r.customerName,
        customerEmail: r.customerEmail,
        ...(r.hintTransactionNsu ? { hintTransactionNsu: r.hintTransactionNsu } : {}),
        ...(r.hintSlug ? { hintSlug: r.hintSlug } : {}),
        createdAt: r.createdAt,
        updatedAt: r.updatedAt,
        ...(r.lastHintSource ? { lastHintSource: r.lastHintSource } : {}),
        ...(r.lastHintAt ? { lastHintAt: r.lastHintAt } : {}),
        ...(r.confirmedTransactionNsu ? { confirmedTransactionNsu: r.confirmedTransactionNsu } : {}),
        ...(r.confirmedAt ? { confirmedAt: r.confirmedAt } : {}),
        ...(r.confirmedBy ? { confirmedBy: r.confirmedBy } : {}),
        effectTriggeredCount: r.effectTriggeredCount
      });
    }

    return summaries.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }
}

export function createRuntimeNetlifyBridgeService(): NetlifyInfinitePayBridgeService {
  const { store } = createNetlifyBlobsStoreFromRuntime();
  return new NetlifyInfinitePayBridgeService(createNetlifyBridgeConfigFromEnv(), store);
}

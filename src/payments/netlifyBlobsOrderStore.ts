import { getStore, type Store } from '@netlify/blobs';
import {
  OFFICIAL_SUPPLIER_IDENTITY,
  type EmailConfirmationDraft,
  type InfinitePayCheckoutStatus,
  type ServicePricingCategory
} from './infinitePayCheckout';

export const NETLIFY_BLOBS_ORDER_STORE_NAME = 'idcriacoes-infinitepay-orders';

export type BridgeOrderStatus =
  | InfinitePayCheckoutStatus
  | 'awaiting_provider_link'
  | 'link_failed';

export interface BridgeOrderRecord {
  orderCode: string;
  companyTenantId: string;
  proposalId: string;
  idempotencyKey: string;
  serviceId: 'site-essencial';
  serviceName: string;
  currency: 'BRL';
  amountCents: 35000;
  scopeSummary: string;
  approvedDeadlineText: string;
  domainAndHostingTerms: string;
  customerName: string;
  customerEmail: string;
  supplierIdentity: typeof OFFICIAL_SUPPLIER_IDENTITY;
  status: BridgeOrderStatus;
  providerHost: string;
  providerHandle: string;
  checkoutUrl: string;
  checkoutSlug: string;
  paymentMethodsEnabled: Array<'pix' | 'credit_card'>;
  createdAt: string;
  updatedAt: string;
  lastHintSource?: 'redirect' | 'webhook';
  lastHintAt?: string;
  hintTransactionNsu?: string;
  hintSlug?: string;
  linkFailureReason?: string;
  confirmedTransactionNsu?: string;
  confirmedAt?: string;
  confirmedBy?: string;
  paidAmountCents?: number;
  captureMethod?: string;
  installments?: number;
  effectTriggeredCount: number;
  emailAutomatedActive: boolean;
  deliveryFunctionActive: boolean;
  postPaymentMessageDraft?: string;
  emailConfirmationDraft?: EmailConfirmationDraft;
  pricingCategory?: ServicePricingCategory | string;
}

export interface OrderWithEtag {
  record: BridgeOrderRecord;
  etag: string;
}

export interface BridgeLockPayload {
  orderCode: string;
  createdAt: string;
  kind: 'proposal' | 'idempotency' | 'transaction';
}

export interface OrderListSummary {
  key: string;
  etag: string;
}

export interface NetlifyOrderBridgeStore {
  readonly isPersistent: boolean;
  readonly storeKind: 'netlify_blobs' | 'in_memory_test_only';
  checkHealth(): Promise<boolean>;
  acquireLockOnce(key: string, value: BridgeLockPayload): Promise<{ acquired: boolean; etag?: string }>;
  getLock(key: string): Promise<BridgeLockPayload | null>;
  saveNewOrder(record: BridgeOrderRecord): Promise<{ ok: boolean; etag?: string }>;
  getOrderWithEtag(orderCode: string): Promise<OrderWithEtag | null>;
  updateOrderIfMatch(
    record: BridgeOrderRecord,
    etag: string
  ): Promise<{ ok: boolean; etag?: string }>;
  listOrders(limit?: number): Promise<OrderListSummary[]>;
}

export function sanitizeBlobKeySegment(raw: string): string {
  return (raw || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, '_')
    .slice(0, 96);
}

export function buildOrderBlobKey(orderCode: string): string {
  return `orders/${orderCode.trim()}`;
}

export function buildProposalLockKey(companyTenantId: string, proposalId: string): string {
  return `locks/proposal/${sanitizeBlobKeySegment(companyTenantId)}/${sanitizeBlobKeySegment(proposalId)}`;
}

export function buildIdempotencyLockKey(companyTenantId: string, idempotencyKey: string): string {
  return `locks/idempotency/${sanitizeBlobKeySegment(companyTenantId)}/${sanitizeBlobKeySegment(idempotencyKey)}`;
}

export function buildTransactionLockKey(companyTenantId: string, transactionNsu: string): string {
  return `locks/tx/${sanitizeBlobKeySegment(companyTenantId)}/${sanitizeBlobKeySegment(transactionNsu)}`;
}

export class NetlifyBlobsOrderStore implements NetlifyOrderBridgeStore {
  public readonly isPersistent = true;
  public readonly storeKind = 'netlify_blobs' as const;
  private readonly store: Store;

  constructor(store?: Store) {
    this.store =
      store ||
      getStore({
        name: NETLIFY_BLOBS_ORDER_STORE_NAME,
        consistency: 'strong'
      });
  }

  async checkHealth(): Promise<boolean> {
    try {
      await this.store.list({ prefix: 'health/' });
      return true;
    } catch {
      return false;
    }
  }

  async acquireLockOnce(
    key: string,
    value: BridgeLockPayload
  ): Promise<{ acquired: boolean; etag?: string }> {
    const result = await this.store.setJSON(key, value, { onlyIfNew: true });
    return {
      acquired: result.modified === true,
      ...(result.etag ? { etag: result.etag } : {})
    };
  }

  async getLock(key: string): Promise<BridgeLockPayload | null> {
    const value = await this.store.get(key, { type: 'json', consistency: 'strong' });
    return (value as BridgeLockPayload | null) || null;
  }

  async saveNewOrder(record: BridgeOrderRecord): Promise<{ ok: boolean; etag?: string }> {
    const result = await this.store.setJSON(buildOrderBlobKey(record.orderCode), record, {
      onlyIfNew: true
    });
    return {
      ok: result.modified === true,
      ...(result.etag ? { etag: result.etag } : {})
    };
  }

  async getOrderWithEtag(orderCode: string): Promise<OrderWithEtag | null> {
    const result = await this.store.getWithMetadata(buildOrderBlobKey(orderCode), {
      type: 'json',
      consistency: 'strong'
    });
    if (!result || !result.data || !result.etag) {
      return null;
    }
    return {
      record: result.data as BridgeOrderRecord,
      etag: result.etag
    };
  }

  async updateOrderIfMatch(
    record: BridgeOrderRecord,
    etag: string
  ): Promise<{ ok: boolean; etag?: string }> {
    if (!etag) {
      return { ok: false };
    }
    const result = await this.store.setJSON(buildOrderBlobKey(record.orderCode), record, {
      onlyIfMatch: etag
    });
    return {
      ok: result.modified === true,
      ...(result.etag ? { etag: result.etag } : {})
    };
  }

  async listOrders(limit = 50): Promise<OrderListSummary[]> {
    const listResult = await this.store.list({ prefix: 'orders/' });
    return listResult.blobs.slice(0, limit).map((b) => ({
      key: b.key,
      etag: b.etag
    }));
  }
}

export class InMemoryAsyncBridgeStore implements NetlifyOrderBridgeStore {
  public readonly isPersistent: boolean;
  public readonly storeKind = 'in_memory_test_only' as const;
  private readonly entries = new Map<string, { value: unknown; version: number }>();
  private healthOverride: boolean;

  constructor(options?: { simulatePersistent?: boolean; healthy?: boolean }) {
    this.isPersistent = options?.simulatePersistent ?? false;
    this.healthOverride = options?.healthy ?? true;
  }

  setHealthy(healthy: boolean): void {
    this.healthOverride = healthy;
  }

  async checkHealth(): Promise<boolean> {
    return this.healthOverride;
  }

  async acquireLockOnce(
    key: string,
    value: BridgeLockPayload
  ): Promise<{ acquired: boolean; etag?: string }> {
    if (this.entries.has(key)) {
      return { acquired: false };
    }
    const version = 1;
    this.entries.set(key, { value: structuredClone(value), version });
    return { acquired: true, etag: `v${version}` };
  }

  async getLock(key: string): Promise<BridgeLockPayload | null> {
    const entry = this.entries.get(key);
    return entry ? (structuredClone(entry.value) as BridgeLockPayload) : null;
  }

  async saveNewOrder(record: BridgeOrderRecord): Promise<{ ok: boolean; etag?: string }> {
    const key = buildOrderBlobKey(record.orderCode);
    if (this.entries.has(key)) {
      return { ok: false };
    }
    const version = 1;
    this.entries.set(key, { value: structuredClone(record), version });
    return { ok: true, etag: `v${version}` };
  }

  async getOrderWithEtag(orderCode: string): Promise<OrderWithEtag | null> {
    const entry = this.entries.get(buildOrderBlobKey(orderCode));
    if (!entry) return null;
    return {
      record: structuredClone(entry.value) as BridgeOrderRecord,
      etag: `v${entry.version}`
    };
  }

  async updateOrderIfMatch(
    record: BridgeOrderRecord,
    etag: string
  ): Promise<{ ok: boolean; etag?: string }> {
    const key = buildOrderBlobKey(record.orderCode);
    const existing = this.entries.get(key);
    if (!existing) {
      return { ok: false };
    }
    const currentEtag = `v${existing.version}`;
    if (currentEtag !== etag) {
      return { ok: false };
    }
    const nextVersion = existing.version + 1;
    this.entries.set(key, { value: structuredClone(record), version: nextVersion });
    return { ok: true, etag: `v${nextVersion}` };
  }

  async listOrders(limit = 50): Promise<OrderListSummary[]> {
    const items: OrderListSummary[] = [];
    for (const [key, entry] of this.entries.entries()) {
      if (key.startsWith('orders/')) {
        items.push({ key, etag: `v${entry.version}` });
      }
      if (items.length >= limit) break;
    }
    return items;
  }
}

export function createNetlifyBlobsStoreFromRuntime(): {
  store: NetlifyOrderBridgeStore;
  available: boolean;
  reason?: string;
} {
  try {
    const store = new NetlifyBlobsOrderStore();
    return { store, available: true };
  } catch {
    return {
      store: new InMemoryAsyncBridgeStore({ simulatePersistent: false, healthy: false }),
      available: false,
      reason: 'Contexto Netlify Blobs indisponível fora do runtime da Netlify.'
    };
  }
}

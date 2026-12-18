import React, { useState, useEffect, useCallback, FormEvent } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ShieldCheck,
  Lock,
  LogOut,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Mail
} from 'lucide-react';
import { auth, googleProvider } from '../firebase';

const AUTHORIZED_OWNER_EMAIL = 'lucivan.silva@gmail.com';

interface SafeOrderSummary {
  orderCode: string;
  serviceId: 'site-essencial';
  amountCents: number;
  paidAmountCents?: number;
  currency: 'BRL';
  status: string;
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

function buildClientMailtoHref(email: string, orderCode: string): string | null {
  const cleanEmail = (email || '').trim();
  if (
    !cleanEmail ||
    cleanEmail.length > 160 ||
    !/^[^\s@?#&<>'"\\/:;]+@[^\s@?#&<>'"\\/:;]+\.[^\s@?#&<>'"\\/:;]+$/.test(cleanEmail)
  ) {
    return null;
  }
  const cleanOrderCode = (orderCode || '').trim().replace(/[\r\n]/g, '').slice(0, 64);
  const subject = encodeURIComponent(`Site Essencial - Pedido ${cleanOrderCode} - ID Criações`);
  return `mailto:${cleanEmail}?subject=${subject}`;
}

function formatBRL(cents: number): string {
  return `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
}

function formatDateTime(iso?: string): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
}

function statusLabel(status: string): string {
  switch (status) {
    case 'confirmed':
      return 'Confirmado';
    case 'pending_verification':
      return 'Aguardando confirmação (até 24h)';
    case 'pending_payment':
      return 'Aguardando pagamento';
    case 'verification_mismatch':
      return 'Divergência na verificação';
    case 'awaiting_provider_link':
      return 'Aguardando link InfinitePay';
    case 'link_failed':
      return 'Falha ao gerar link';
    default:
      return status;
  }
}

export function OwnerReconciliationPanel() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState('');
  const [isSigningIn, setIsSigningIn] = useState(false);

  const [orders, setOrders] = useState<SafeOrderSummary[]>([]);
  const [isLoadingOrders, setIsLoadingOrders] = useState(false);
  const [panelError, setPanelError] = useState('');
  const [panelNotice, setPanelNotice] = useState('');

  const [manualOrderCode, setManualOrderCode] = useState('');
  const [manualTxNsu, setManualTxNsu] = useState('');
  const [manualSlug, setManualSlug] = useState('');
  const [isVerifyingKey, setIsVerifyingKey] = useState<string | null>(null);

  const [rowInputs, setRowInputs] = useState<
    Record<string, { txNsu: string; slug: string }>
  >({});

  const getFreshToken = useCallback(async (currentUser: User): Promise<string> => {
    return currentUser.getIdToken(false);
  }, []);

  const loadOrders = useCallback(
    async (currentUser: User) => {
      setIsLoadingOrders(true);
      setPanelError('');
      try {
        const token = await getFreshToken(currentUser);
        const res = await fetch('/api/infinitepay/reconcile', {
          method: 'GET',
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store'
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.ok) {
          setPanelError(data.message || 'Não foi possível carregar os pedidos.');
          setOrders([]);
          return;
        }
        const loaded = Array.isArray(data.orders) ? (data.orders as SafeOrderSummary[]) : [];
        setOrders(loaded);
        setRowInputs((prev) => {
          const next = { ...prev };
          for (const ord of loaded) {
            if (!next[ord.orderCode]) {
              next[ord.orderCode] = {
                txNsu: ord.hintTransactionNsu || ord.confirmedTransactionNsu || '',
                slug: ord.checkoutSlug || ord.hintSlug || ''
              };
            }
          }
          return next;
        });
      } catch {
        setPanelError('Erro de comunicação ao consultar o painel de pedidos.');
      } finally {
        setIsLoadingOrders(false);
      }
    },
    [getFreshToken]
  );

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!fbUser) {
        setUser(null);
        setOrders([]);
        setAuthReady(true);
        return;
      }
      const normalized = (fbUser.email || '').trim().toLowerCase();
      if (normalized !== AUTHORIZED_OWNER_EMAIL) {
        await signOut(auth);
        setUser(null);
        setOrders([]);
        setAuthError(
          `Acesso restrito. Somente ${AUTHORIZED_OWNER_EMAIL} pode acessar a conciliação de pedidos.`
        );
        setAuthReady(true);
        return;
      }
      setAuthError('');
      setUser(fbUser);
      setAuthReady(true);
      void loadOrders(fbUser);
    });
    return () => unsubscribe();
  }, [loadOrders]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setAuthError('');
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const email = (result.user.email || '').trim().toLowerCase();
      if (email !== AUTHORIZED_OWNER_EMAIL) {
        await signOut(auth);
        setAuthError(
          `Acesso negado para ${email || 'esta conta'}. Use apenas ${AUTHORIZED_OWNER_EMAIL}.`
        );
      }
    } catch (err: any) {
      if (
        err?.code !== 'auth/popup-closed-by-user' &&
        err?.code !== 'auth/cancelled-popup-request'
      ) {
        setAuthError('Falha ao autenticar com o Google.');
      }
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
    setOrders([]);
    setPanelNotice('');
    setPanelError('');
  };

  const handleConfirmOrder = async (orderCode: string, transactionNsu: string, slug: string) => {
    if (!user) return;
    const cleanOrder = orderCode.trim();
    const cleanTx = transactionNsu.trim();
    const cleanSlug = slug.trim();
    if (!cleanOrder || !cleanTx || !cleanSlug) {
      setPanelError('Informe código do pedido, transaction_nsu e slug antes de verificar.');
      return;
    }

    setIsVerifyingKey(cleanOrder);
    setPanelError('');
    setPanelNotice('');

    try {
      const token = await getFreshToken(user);
      const res = await fetch('/api/infinitepay/reconcile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          orderCode: cleanOrder,
          transactionNsu: cleanTx,
          slug: cleanSlug
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        setPanelError(data.message || 'Pagamento não confirmado na verificação oficial.');
      } else {
        setPanelNotice(
          `Pedido ${cleanOrder} confirmado com sucesso (${formatBRL(data.paidAmountCents || 35000)}). E-mail ao comprador segue manual.`
        );
        await loadOrders(user);
      }
    } catch {
      setPanelError('Falha ao consultar o endpoint oficial de conciliação.');
    } finally {
      setIsVerifyingKey(null);
    }
  };

  const handleManualSubmit = async (e: FormEvent) => {
    e.preventDefault();
    await handleConfirmOrder(manualOrderCode, manualTxNsu, manualSlug);
  };

  const pendingOrders = orders.filter((o) => o.status !== 'confirmed');
  const confirmedOrders = orders.filter((o) => o.status === 'confirmed');

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100">
      <header className="border-b border-zinc-800 bg-zinc-900/70 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-4 px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-400 border border-cyan-500/30">
              <ShieldCheck size={20} />
            </div>
            <div>
              <h1 className="text-base font-black tracking-tight text-white">
                Painel de Conciliação · Site Essencial
              </h1>
              <p className="text-xs text-zinc-400">
                Acesso exclusivo do proprietário · Contato privado visível apenas autenticado
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <a
              href="/"
              className="rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
            >
              Voltar ao site
            </a>
            {user && (
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 rounded-xl border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800 cursor-pointer"
              >
                <LogOut size={14} />
                Sair
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 space-y-6">
        {!authReady ? (
          <div className="rounded-2xl border border-zinc-800 bg-zinc-900 p-8 text-center text-sm text-zinc-400">
            Verificando sessão...
          </div>
        ) : !user ? (
          <div className="mx-auto max-w-md rounded-3xl border border-zinc-800 bg-zinc-900 p-8 text-center space-y-4">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-cyan-500/10 text-cyan-400 border border-cyan-500/30">
              <Lock size={22} />
            </div>
            <h2 className="text-xl font-black text-white">Autenticação Obrigatória</h2>
            <p className="text-xs text-zinc-400 leading-relaxed">
              Somente <strong>{AUTHORIZED_OWNER_EMAIL}</strong> pode visualizar códigos de pedidos
              pendentes, contato privado do comprador e confirmar pagamentos após consulta oficial em{' '}
              <code>/payment_check</code>.
            </p>
            {authError && (
              <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                {authError}
              </div>
            )}
            <button
              type="button"
              disabled={isSigningIn}
              onClick={handleSignIn}
              className="w-full rounded-xl bg-white px-4 py-3 text-sm font-bold text-zinc-950 hover:bg-zinc-200 disabled:opacity-50 cursor-pointer"
            >
              {isSigningIn ? 'Entrando...' : 'Entrar com Google (Proprietário)'}
            </button>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4">
              <div className="text-xs text-zinc-300 space-y-0.5">
                <p>
                  Conectado como: <strong className="text-white">{user.email}</strong>
                </p>
                <p className="text-zinc-400">
                  Confirmação exige correspondência exata: código do pedido, transação, slug e
                  valor R$ 350,00 (35000 centavos / BRL).
                </p>
                <p className="text-zinc-500">
                  Privacidade: nome e e-mail salvos no pedido aparecem somente nesta listagem
                  autenticada do proprietário (nunca em URLs, retorno ou rotas públicas). A
                  resposta ao cliente é manual via botão abaixo.
                </p>
              </div>
              <button
                type="button"
                disabled={isLoadingOrders}
                onClick={() => loadOrders(user)}
                className="inline-flex items-center gap-2 rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-4 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/20 disabled:opacity-50 cursor-pointer"
              >
                <RefreshCw size={14} className={isLoadingOrders ? 'animate-spin' : ''} />
                Atualizar pedidos
              </button>
            </div>

            {panelError && (
              <div className="flex items-start gap-2 rounded-xl border border-red-500/40 bg-red-500/10 p-3 text-xs text-red-200">
                <AlertTriangle size={16} className="shrink-0 text-red-400 mt-0.5" />
                <span>{panelError}</span>
              </div>
            )}

            {panelNotice && (
              <div className="flex items-start gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                <CheckCircle2 size={16} className="shrink-0 text-emerald-400 mt-0.5" />
                <span>{panelNotice}</span>
              </div>
            )}

            {/* Consulta / Conciliação Manual Direta (mesmo se comprador fechou a aba) */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4">
              <div className="flex items-center gap-2">
                <Search size={16} className="text-cyan-400" />
                <h2 className="text-sm font-black text-white">
                  Conciliação Manual por Código (mesmo sem retorno do navegador)
                </h2>
              </div>
              <form
                onSubmit={handleManualSubmit}
                className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
              >
                <label className="text-xs text-zinc-300 space-y-1">
                  <span>Código do pedido (order_nsu)</span>
                  <input
                    type="text"
                    required
                    value={manualOrderCode}
                    onChange={(e) => setManualOrderCode(e.target.value)}
                    placeholder="ID-20261218-XXXX"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                </label>
                <label className="text-xs text-zinc-300 space-y-1">
                  <span>Transação (transaction_nsu)</span>
                  <input
                    type="text"
                    required
                    value={manualTxNsu}
                    onChange={(e) => setManualTxNsu(e.target.value)}
                    placeholder="UUID ou NSU"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                </label>
                <label className="text-xs text-zinc-300 space-y-1">
                  <span>Slug da fatura (slug)</span>
                  <input
                    type="text"
                    required
                    value={manualSlug}
                    onChange={(e) => setManualSlug(e.target.value)}
                    placeholder="Código da fatura"
                    className="w-full rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs text-white"
                  />
                </label>
                <button
                  type="submit"
                  disabled={isVerifyingKey !== null}
                  className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-black text-zinc-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
                >
                  {isVerifyingKey ? 'Verificando...' : 'Verificar e confirmar'}
                </button>
              </form>
            </section>

            {/* Pedidos Pendentes */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Clock size={16} className="text-amber-400" />
                  <h2 className="text-sm font-black text-white">
                    Pedidos Pendentes ({pendingOrders.length})
                  </h2>
                </div>
                <span className="text-[11px] text-zinc-400">
                  Valor oficial fixo: R$ 350,00 (BRL)
                </span>
              </div>

              {pendingOrders.length === 0 ? (
                <p className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 text-xs text-zinc-400">
                  Nenhum pedido pendente registrado no armazenamento privado.
                </p>
              ) : (
                <div className="space-y-3">
                  {pendingOrders.map((ord) => {
                    const row = rowInputs[ord.orderCode] || {
                      txNsu: ord.hintTransactionNsu || '',
                      slug: ord.checkoutSlug || ord.hintSlug || ''
                    };
                    const mailtoHref = buildClientMailtoHref(ord.customerEmail, ord.orderCode);
                    return (
                      <div
                        key={ord.orderCode}
                        className="rounded-xl border border-zinc-800 bg-zinc-950 p-4 space-y-3"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2 text-xs">
                          <div className="space-y-1">
                            <div>
                              <span className="font-mono font-bold text-white">{ord.orderCode}</span>
                              <span className="ml-2 rounded-md bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-300">
                                {statusLabel(ord.status)}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-200">
                              Cliente: <strong className="text-white">{ord.customerName || '—'}</strong>
                              {' · '}
                              <span className="text-cyan-300">{ord.customerEmail || '—'}</span>
                            </p>
                            <p className="text-[11px] text-zinc-400">
                              Criado em {formatDateTime(ord.createdAt)} · Atualizado em{' '}
                              {formatDateTime(ord.updatedAt)}
                              {ord.lastHintSource
                                ? ` · Último aviso: ${ord.lastHintSource} (não confirmado)`
                                : ''}
                            </p>
                          </div>
                          <div className="flex items-center gap-2">
                            {mailtoHref && (
                              <a
                                href={mailtoHref}
                                className="inline-flex items-center gap-1.5 rounded-lg border border-cyan-500/40 bg-cyan-500/10 px-3 py-1.5 text-[11px] font-bold text-cyan-300 hover:bg-cyan-500/20"
                              >
                                <Mail size={13} />
                                Responder cliente
                              </a>
                            )}
                            <span className="font-bold text-emerald-400">
                              {formatBRL(ord.amountCents)}
                            </span>
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <input
                            type="text"
                            value={row.txNsu}
                            onChange={(e) =>
                              setRowInputs((prev) => ({
                                ...prev,
                                [ord.orderCode]: { ...row, txNsu: e.target.value }
                              }))
                            }
                            placeholder="transaction_nsu da InfinitePay"
                            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white"
                          />
                          <input
                            type="text"
                            value={row.slug}
                            onChange={(e) =>
                              setRowInputs((prev) => ({
                                ...prev,
                                [ord.orderCode]: { ...row, slug: e.target.value }
                              }))
                            }
                            placeholder="slug da fatura"
                            className="rounded-lg border border-zinc-700 bg-zinc-900 px-3 py-2 text-xs text-white"
                          />
                          <button
                            type="button"
                            disabled={isVerifyingKey !== null}
                            onClick={() => handleConfirmOrder(ord.orderCode, row.txNsu, row.slug)}
                            className="rounded-lg bg-cyan-500 px-3 py-2 text-xs font-black text-zinc-950 hover:bg-cyan-400 disabled:opacity-50 cursor-pointer"
                          >
                            {isVerifyingKey === ord.orderCode
                              ? 'Consultando...'
                              : 'Confirmar via payment_check'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Pedidos Confirmados */}
            <section className="rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-400" />
                <h2 className="text-sm font-black text-white">
                  Pedidos Confirmados ({confirmedOrders.length})
                </h2>
              </div>
              {confirmedOrders.length === 0 ? (
                <p className="text-xs text-zinc-400">Nenhum pedido confirmado ainda.</p>
              ) : (
                <div className="space-y-2">
                  {confirmedOrders.map((ord) => {
                    const mailtoHref = buildClientMailtoHref(ord.customerEmail, ord.orderCode);
                    return (
                      <div
                        key={ord.orderCode}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/20 bg-emerald-500/5 px-4 py-3 text-xs"
                      >
                        <div className="space-y-0.5">
                          <div>
                            <span className="font-mono font-bold text-white">{ord.orderCode}</span>
                            <span className="ml-2 text-emerald-300">
                              {formatBRL(ord.paidAmountCents || ord.amountCents)}
                            </span>
                          </div>
                          <p className="text-[11px] text-zinc-200">
                            Cliente: <strong className="text-white">{ord.customerName || '—'}</strong>
                            {' · '}
                            <span className="text-cyan-300">{ord.customerEmail || '—'}</span>
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            Confirmado em {formatDateTime(ord.confirmedAt)} · Transação:{' '}
                            <span className="font-mono">{ord.confirmedTransactionNsu || '—'}</span>
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          {mailtoHref && (
                            <a
                              href={mailtoHref}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3 py-1.5 text-[11px] font-bold text-emerald-200 hover:bg-emerald-500/20"
                            >
                              <Mail size={13} />
                              Responder cliente
                            </a>
                          )}
                          <span className="text-[11px] text-zinc-400">
                            E-mail ao comprador: manual
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}

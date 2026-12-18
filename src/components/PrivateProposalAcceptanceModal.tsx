import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShieldCheck, Lock, CheckCircle2, AlertTriangle, FileText, X, Check, ArrowRight, Bot } from 'lucide-react';
import { ThemeConfig } from '../theme';
import { OFFICIAL_SERVICE_CATALOG, OFFICIAL_SUPPLIER_IDENTITY, CatalogServiceEntry } from '../payments/infinitePayCheckout';

interface PrivateProposalAcceptanceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTheme: ThemeConfig;
}

interface BridgeStatusState {
  ready: boolean;
  approvedDeadlineText?: string | null;
  emailAutomatedActive?: boolean;
  deliveryFunctionActive?: boolean;
  blockers?: string[];
}

export function PrivateProposalAcceptanceModal({
  isOpen,
  onClose,
  activeTheme
}: PrivateProposalAcceptanceModalProps) {
  // Check if private preview environment
  const [isPrivate, setIsPrivate] = useState<boolean>(false);
  const [selectedServiceId, setSelectedServiceId] = useState<string>('site-essencial');
  const [accepted, setAccepted] = useState<boolean>(false);
  const [customerName, setCustomerName] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [bridgeStatus, setBridgeStatus] = useState<BridgeStatusState | null>(null);
  const [isStartingCheckout, setIsStartingCheckout] = useState<boolean>(false);
  const [checkoutFeedback, setCheckoutFeedback] = useState<string>('');

  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hostname = window.location.hostname.toLowerCase();
      const isLocal = hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '0.0.0.0';
      const isDevPreview = hostname.startsWith('ais-dev-') || hostname.includes('.run.app') || window.location.search.includes('preview=proposta');
      setIsPrivate(isLocal || isDevPreview);
    }
  }, []);

  useEffect(() => {
    if (!isOpen || !isPrivate) return;
    let active = true;
    fetch('/api/infinitepay/status', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && typeof data.ready === 'boolean') {
          setBridgeStatus(data as BridgeStatusState);
        } else if (active) {
          setBridgeStatus({ ready: false, blockers: ['Prontidão indisponível neste ambiente de prévia.'] });
        }
      })
      .catch(() => {
        if (active) {
          setBridgeStatus({ ready: false, blockers: ['Prontidão indisponível neste ambiente de prévia.'] });
        }
      });
    return () => {
      active = false;
    };
  }, [isOpen, isPrivate]);

  // Auto-uncheck acceptance whenever selected service or customer details change
  useEffect(() => {
    setAccepted(false);
    setCheckoutFeedback('');
  }, [selectedServiceId, customerName, customerEmail]);

  if (!isOpen) return null;

  const isSiteEssencialSelected = selectedServiceId === 'site-essencial';
  const customerDataValid =
    customerName.trim().length >= 2 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail.trim());
  const canStartSiteEssencialCheckout =
    isSiteEssencialSelected &&
    Boolean(bridgeStatus?.ready) &&
    accepted &&
    customerDataValid &&
    !isStartingCheckout;

  const handleStartSiteEssencialPurchase = async () => {
    if (!canStartSiteEssencialCheckout) return;
    setIsStartingCheckout(true);
    setCheckoutFeedback('');
    try {
      const randId =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(16).slice(2)}`;
      const res = await fetch('/api/infinitepay/create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: 'site-essencial',
          proposalId: `prop-${randId}`,
          idempotencyKey: `idem-${randId}`,
          clientExpectedAmountCents: 35000,
          customer: {
            name: customerName.trim(),
            email: customerEmail.trim()
          },
          acceptance: {
            contractAccepted: accepted,
            totalAccepted: accepted,
            conditionsReviewed: accepted,
            supplierIdentityConfirmed: accepted,
            acceptedTotalCents: 35000,
            acceptedAt: new Date().toISOString()
          }
        })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.ok && typeof data.checkoutUrl === 'string') {
        const parsed = new URL(data.checkoutUrl);
        if (parsed.protocol === 'https:' && parsed.hostname.toLowerCase() === 'checkout.infinitepay.io') {
          window.location.assign(parsed.toString());
          return;
        }
      }
      setCheckoutFeedback(data.message || 'Compra bloqueada até atender às condições do servidor.');
    } catch {
      setCheckoutFeedback('Não foi possível iniciar o pagamento neste ambiente.');
    } finally {
      setIsStartingCheckout(false);
    }
  };

  const currentService: CatalogServiceEntry | undefined = OFFICIAL_SERVICE_CATALOG.find(
    (s) => s.serviceId === selectedServiceId
  );

  const isQuoteOnly =
    !currentService ||
    currentService.onlineCheckoutEligible !== true ||
    currentService.oneTimePriceCents === null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 20 }}
        className={`w-full max-w-3xl rounded-[32px] ${activeTheme.cardBg} border-2 ${activeTheme.accentBorder} p-6 sm:p-8 shadow-2xl relative max-h-[90vh] overflow-y-auto text-zinc-100`}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-6 right-6 p-2 rounded-xl bg-zinc-800/60 hover:bg-zinc-700 text-zinc-400 hover:text-white transition-colors cursor-pointer"
        >
          <X size={20} />
        </button>

        {!isPrivate ? (
          <div className="text-center py-12 space-y-4">
            <AlertTriangle size={48} className="mx-auto text-amber-400" />
            <h3 className="text-2xl font-black text-zinc-100">Acesso Restrito</h3>
            <p className="text-sm text-zinc-400 max-w-md mx-auto">
              Acesso restrito à prévia privada. Esta tela de proposta e aceite não está disponível no modo público.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2.5 rounded-xl bg-zinc-800 text-white font-bold text-xs"
            >
              Fechar
            </button>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Header */}
            <div className="border-b border-zinc-800 pb-4 pr-12">
              <div className="flex items-center gap-2 mb-1">
                <span className="px-3 py-1 bg-cyan-500/10 text-cyan-400 rounded-full text-xs font-black uppercase tracking-wider border border-cyan-500/30 flex items-center gap-1.5">
                  <ShieldCheck size={14} />
                  Prévia Privada de Proposta & Aceite
                </span>
                <span className="text-[11px] text-zinc-400">Fornecedor: {OFFICIAL_SUPPLIER_IDENTITY.tradeName}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black text-zinc-100 tracking-tight">
                Módulo Oficial de Proposta Comercial
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                Selecione um serviço do catálogo oficial para revisar preços, prazos e condições reais antes do aceite.
              </p>
            </div>

            {/* Service Selector */}
            <div className="space-y-2">
              <label className="text-xs font-bold text-zinc-300 uppercase tracking-wider block">
                Selecione o Serviço do Catálogo Oficial:
              </label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full px-4 py-3 rounded-2xl bg-zinc-900 border border-zinc-700 text-zinc-100 font-semibold text-sm outline-none focus:border-cyan-500 transition-colors"
              >
                {OFFICIAL_SERVICE_CATALOG.map((svc) => (
                  <option key={svc.serviceId} value={svc.serviceId}>
                    {svc.name} ({svc.displaySetupLabel})
                  </option>
                ))}
              </select>
            </div>

            {currentService && (
              <div className="p-5 rounded-2xl bg-zinc-900/90 border border-zinc-800 space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-zinc-800 pb-3">
                  <div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                      Serviço Oficial
                    </span>
                    <h3 className="text-lg font-black text-white">{currentService.name}</h3>
                  </div>
                  <div className="text-left sm:text-right">
                    <span className="text-xl font-black text-emerald-400 block">{currentService.displaySetupLabel}</span>
                    <span className="text-xs text-zinc-400 block">{currentService.displayMonthlyLabel}</span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <span className="font-bold text-zinc-400 uppercase tracking-wider">Prazo Oficial de Entrega:</span>
                    <p className="text-zinc-200 font-medium">{currentService.officialDeadlineText}</p>
                  </div>
                  <div className="space-y-1">
                    <span className="font-bold text-zinc-400 uppercase tracking-wider">Condições de Hospedagem:</span>
                    <p className="text-zinc-200 font-medium">{currentService.domainAndHostingTerms}</p>
                  </div>
                </div>

                <div className="space-y-1 pt-1">
                  <span className="font-bold text-zinc-400 uppercase tracking-wider text-xs">Resumo do Escopo:</span>
                  <p className="text-xs text-zinc-300 leading-relaxed bg-zinc-950/60 p-3 rounded-xl border border-zinc-800/60">
                    {currentService.officialScopeSummary}
                  </p>
                </div>
              </div>
            )}

            {/* Customer Minimal Data (Outside AI) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-300">Nome / Empresa do Cliente:</label>
                <input
                  type="text"
                  placeholder="Ex: Empresa Exemplo Ltda"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white outline-none focus:border-cyan-500"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-zinc-300">E-mail Profissional (obrigatório):</label>
                <input
                  type="email"
                  placeholder="contato@empresa.com.br"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl bg-zinc-900 border border-zinc-700 text-xs text-white outline-none focus:border-cyan-500"
                />
              </div>
              <p className="sm:col-span-2 text-[11px] text-zinc-400">
                Sem criação de conta e sem telefone obrigatório. Nome e e-mail ficam restritos ao painel autenticado do proprietário para contato manual (sem notificação automática), nunca em URLs, retorno ou dados públicos.
              </p>
            </div>

            {/* Conditional Flow: Quote Only vs Online Eligible (Site Essencial R$ 350, Landing Page R$ 800, Catálogo R$ 1.500) */}
            {isQuoteOnly ? (
              <div className="p-6 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-center space-y-3">
                <AlertTriangle size={28} className="mx-auto text-amber-400" />
                <h4 className="text-base font-bold text-amber-300">Serviço com Valor Variável ou Sob Orçamento</h4>
                <p className="text-xs text-zinc-300 max-w-md mx-auto leading-relaxed">
                  Este item requer levantamento de escopo e proposta personalizada. Não há preço fixo imediato online nem opção de pagamento automático nesta prévia.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    window.dispatchEvent(new CustomEvent('open-global-maia', {
                      detail: { service: currentService?.name || 'Site Institucional' }
                    }));
                  }}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-amber-500 hover:bg-amber-400 text-zinc-950 font-black rounded-xl text-xs transition-all shadow-lg cursor-pointer"
                >
                  <Bot size={16} />
                  <span>Pedir Orçamento com a Maia</span>
                </button>
              </div>
            ) : (
              <div className="space-y-5 p-5 rounded-2xl bg-zinc-900 border border-zinc-800">
                {/* Acceptance Checkbox */}
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    id="accept-terms"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded accent-cyan-500 cursor-pointer"
                  />
                  <label htmlFor="accept-terms" className="text-xs text-zinc-300 leading-relaxed cursor-pointer">
                    Declaro que li e concordo com o escopo, prazo oficial, identidade do fornecedor (<strong>{OFFICIAL_SUPPLIER_IDENTITY.tradeName}</strong> · {OFFICIAL_SUPPLIER_IDENTITY.officialEmail}) e condições acima. (<em>Nota: alterar o serviço desmarca este aceite automaticamente.</em>)
                  </label>
                </div>

                {/* Post-Acceptance State */}
                {accepted ? (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="p-5 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 space-y-3 text-center"
                  >
                    <div className="flex items-center justify-center gap-2 text-emerald-400 font-black text-sm">
                      <CheckCircle2 size={20} />
                      <span>Aceite Registrado na Proposta</span>
                    </div>
                    {isSiteEssencialSelected ? (
                      <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800 text-xs text-zinc-300 space-y-3 text-left">
                        <p className="font-bold text-cyan-400 text-center uppercase tracking-wider">
                          {bridgeStatus?.ready
                            ? 'Site Essencial (R$ 350,00) pronto no servidor'
                            : 'Pagamento desativado até prontidão do servidor'}
                        </p>
                        <ul className="list-disc pl-5 space-y-1 text-zinc-400">
                          <li>Escopo exclusivo para checkout online: Site Essencial (35000 centavos / BRL).</li>
                          <li>Prazo aprovado: primeira versão em até 5 dias úteis após confirmação do pagamento e recebimento do material completo.</li>
                          <li>E-mail ao comprador: manual nesta fase (não bloqueia cobrança).</li>
                          <li>Retorno do navegador exibe “Aguardando confirmação em até 24 horas”; somente Lucivan no painel autenticado confirma após verificação oficial.</li>
                          {bridgeStatus?.blockers?.map((blocker, idx) => (
                            <li key={idx} className="text-amber-300">{blocker}</li>
                          ))}
                        </ul>
                        {checkoutFeedback && (
                          <p className="text-amber-300 text-center font-semibold">{checkoutFeedback}</p>
                        )}
                        <div className="pt-1 flex justify-center">
                          <button
                            type="button"
                            disabled={!canStartSiteEssencialCheckout}
                            onClick={handleStartSiteEssencialPurchase}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-zinc-700 disabled:text-zinc-400 disabled:cursor-not-allowed text-zinc-950 font-black text-xs transition-colors cursor-pointer"
                          >
                            <Lock size={14} />
                            <span>
                              {isStartingCheckout
                                ? 'Iniciando checkout...'
                                : 'Comprar Site Essencial (R$ 350)'}
                            </span>
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="p-4 rounded-xl bg-zinc-950/80 border border-zinc-800 text-xs text-zinc-300 space-y-2 text-left">
                        <p className="font-bold text-cyan-400 text-center uppercase tracking-wider">
                          Pagamento desativado para este plano
                        </p>
                        <p className="text-zinc-400 text-center">
                          A ponte InfinitePay ativa processa exclusivamente o Site Essencial (R$ 350,00). Para este serviço, utilize o botão de orçamento.
                        </p>
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <div className="p-4 rounded-xl bg-zinc-950/50 border border-zinc-800 text-center text-xs text-zinc-400">
                    Marque a caixa de aceite acima para revisar a disponibilidade de compra.
                  </div>
                )}
              </div>
            )}

            {/* Footer actions */}
            <div className="flex items-center justify-end pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Fechar Prévia
              </button>
            </div>
          </div>
        )}
      </motion.div>
    </div>
  );
}

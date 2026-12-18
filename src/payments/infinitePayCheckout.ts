import crypto from 'node:crypto';

export const COMPANY_TENANT_ID = 'id-criacoes';
export const OFFICIAL_SUPPLIER_IDENTITY = {
  tradeName: 'ID Criações',
  officialEmail: 'idcriacoes7@gmail.com',
  serviceChannel: 'Atendimento online (sem WhatsApp pessoal no checkout)',
  siteUrl: 'https://idcriacoes.netlify.app'
} as const;

export const INFINITEPAY_API_BASE_URL = 'https://api.checkout.infinitepay.io';
export const INFINITEPAY_ALLOWED_CHECKOUT_HOSTS = ['checkout.infinitepay.io'] as const;

export type ServicePricingCategory =
  | 'fixed_one_time'
  | 'setup_plus_monthly'
  | 'monthly_recurring'
  | 'starting_from_plus_monthly'
  | 'quote_only';

export type InfinitePayCheckoutStatus =
  | 'disabled'
  | 'returned_to_quote'
  | 'awaiting_acceptance'
  | 'pending_payment'
  | 'pending_verification'
  | 'verification_mismatch'
  | 'confirmed'
  | 'expired'
  | 'canceled';

export interface CatalogServiceEntry {
  serviceId: string;
  aliases?: string[];
  name: string;
  sourcePage: string;
  pricingCategory: ServicePricingCategory;
  oneTimePriceCents: number | null;
  monthlyMaintenanceCents: number | null;
  startingFromSetupCents?: number;
  startingFromMonthlyCents?: number;
  displaySetupLabel: string;
  displayMonthlyLabel: string;
  officialDeadlineText: string;
  officialScopeSummary: string;
  domainAndHostingTerms: string;
  onlineCheckoutEligible: boolean;
  recurringBillingApproved: boolean;
  mayaQuoteFlowRequired: boolean;
}

/**
 * Fonte autoritativa de preços no servidor derivada do site público oficial
 * (https://idcriacoes.netlify.app/, /servicos e /cardapio-digital/).
 */
export const OFFICIAL_SERVICE_CATALOG: readonly CatalogServiceEntry[] = [
  {
    serviceId: 'site-essencial',
    name: 'Site Essencial / Cartão Digital',
    sourcePage: '/ e /servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 35000,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 350 (valor único)',
    displayMonthlyLabel: 'Sem mensalidade fixa obrigatória',
    officialDeadlineText:
      '48h a 72h úteis após o envio das informações básicas (textos, logo e fotos)',
    officialScopeSummary:
      'Página única responsiva (Mobile First), botão de contato direto, links para redes sociais e portfólio, hospedagem inclusa e certificado SSL (HTTPS). Não inclui carrinho de compras nem integração de estoque.',
    domainAndHostingTerms: 'Hospedagem inclusa com SSL (HTTPS). Domínio próprio à parte.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'landing-page',
    name: 'Landing Page Profissional',
    sourcePage: '/ e /servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 80000,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 800 (valor único)',
    displayMonthlyLabel: 'Sem mensalidade fixa obrigatória',
    officialDeadlineText:
      '48h a 72h úteis após o envio das informações básicas (textos, logo e fotos)',
    officialScopeSummary:
      'Página única one-page focada em conversão para anúncios (Google Ads e Meta Ads), formulário inteligente para leads, botão de contato, hospedagem inclusa e certificado SSL (HTTPS).',
    domainAndHostingTerms: 'Hospedagem inclusa com SSL (HTTPS). Domínio próprio à parte.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'catalogo-delivery',
    aliases: ['cardapio-digital'],
    name: 'Catálogo Digital & Delivery (Cardápio Digital)',
    sourcePage: '/, /servicos e /cardapio-digital/',
    pricingCategory: 'setup_plus_monthly',
    oneTimePriceCents: 150000,
    monthlyMaintenanceCents: 15000,
    displaySetupLabel: 'R$ 1.500 (criação única)',
    displayMonthlyLabel: 'R$ 150/mês (manutenção separada)',
    officialDeadlineText: '4 a 7 dias úteis após o envio das informações básicas',
    officialScopeSummary:
      'Catálogo ou cardápio interativo com carrinho, envio do pedido detalhado ao WhatsApp do negócio, 0% de comissão por venda da ID Criações e QR Code. Entregue com os produtos cadastrados; após a entrega, o cliente pode alterar os preços por conta própria. Não inclui checkout online nem integração de estoque.',
    domainAndHostingTerms:
      'Hospedagem inclusa na manutenção mensal (R$ 150/mês cobrada separadamente; não cobrada automaticamente como recorrência sem solução e termos aprovados). Domínio próprio à parte.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'institucional',
    name: 'Site Institucional Completo',
    sourcePage: '/ e /servicos',
    pricingCategory: 'starting_from_plus_monthly',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: null,
    startingFromSetupCents: 350000,
    startingFromMonthlyCents: 60000,
    displaySetupLabel: 'A partir de R$ 3.500 (ou sob orçamento)',
    displayMonthlyLabel: 'A partir de R$ 600/mês (manutenção separada)',
    officialDeadlineText: 'Definido na proposta comercial aprovada',
    officialScopeSummary:
      'Estrutura multi-páginas corporativa com painel de gestão, blog corporativo, SEO avançado, backups, segurança avançada e contas de e-mail profissional. O escopo e o valor final dependem de orçamento.',
    domainAndHostingTerms:
      'Hospedagem corporativa inclusa na manutenção mensal. Domínio próprio à parte. Nunca usa o menor valor de "a partir de" como total fechado automático.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'artes-essencial',
    name: 'Artes para Redes Sociais - Plano Essencial',
    sourcePage: '/servicos',
    pricingCategory: 'monthly_recurring',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: 40000,
    displaySetupLabel: 'Sem taxa de adesão',
    displayMonthlyLabel: 'R$ 400/mês (mensal recorrente)',
    officialDeadlineText: 'Definido na proposta aprovada',
    officialScopeSummary:
      'Criação de artes para Feed e Stories (serviços, avisos, datas comemorativas e promoções). Os planos não incluem publicação nem gerenciamento de perfis.',
    domainAndHostingTerms:
      'Plano mensal contínuo sem fidelidade; requer solução recorrente e termos aprovados antes de qualquer cobrança recorrente automática.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'artes-intermediario',
    name: 'Artes para Redes Sociais - Plano Intermediário',
    sourcePage: '/servicos',
    pricingCategory: 'monthly_recurring',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: 80000,
    displaySetupLabel: 'Sem taxa de adesão',
    displayMonthlyLabel: 'R$ 800/mês (mensal recorrente)',
    officialDeadlineText: 'Definido na proposta aprovada',
    officialScopeSummary:
      '15 a 20 artes por mês (posts estáticos, carrosséis e conteúdos educativos) com padronização visual. Não inclui publicação nem gerenciamento de perfis.',
    domainAndHostingTerms:
      'Plano mensal contínuo; requer solução recorrente e termos aprovados antes de qualquer cobrança recorrente automática.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'artes-avancado',
    name: 'Artes para Redes Sociais - Plano Avançado',
    sourcePage: '/servicos',
    pricingCategory: 'monthly_recurring',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: 120000,
    displaySetupLabel: 'Sem taxa de adesão',
    displayMonthlyLabel: 'R$ 1.200/mês (mensal recorrente)',
    officialDeadlineText: 'Definido na proposta aprovada',
    officialScopeSummary:
      'Sem limite de artes conforme a demanda da empresa (carrosséis, infográficos educativos, avisos, campanhas e prioridade). Não inclui publicação nem gerenciamento de perfis.',
    domainAndHostingTerms:
      'Plano mensal contínuo; requer solução recorrente e termos aprovados antes de qualquer cobrança recorrente automática.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'logomarca-identidade',
    name: 'Criação de Logomarca & Identidade Visual',
    sourcePage: '/servicos',
    pricingCategory: 'quote_only',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'Sob orçamento',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: 'Definido na proposta comercial aprovada',
    officialScopeSummary:
      'Logotipo principal e variações, arquivos em alta resolução (Vetor/PDF/PNG transparente) para web e impressão, paleta de cores, tipografia oficial e ícone para perfil.',
    domainAndHostingTerms: 'Escopo fechado sob orçamento antes de qualquer cobrança.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'google-meu-negocio',
    name: 'Otimização de Google Meu Negócio',
    sourcePage: '/servicos',
    pricingCategory: 'quote_only',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'Sob orçamento',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: 'Definido na proposta comercial aprovada',
    officialScopeSummary:
      'Estruturação completa do Perfil da Empresa para melhorar visibilidade em busca local do Google e Google Maps.',
    domainAndHostingTerms: 'Escopo fechado sob orçamento antes de qualquer cobrança.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'convites-interativos',
    name: 'Convites Interativos para WhatsApp',
    sourcePage: '/servicos',
    pricingCategory: 'quote_only',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'Sob orçamento',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: 'Definido na proposta comercial aprovada',
    officialScopeSummary:
      'Convites digitais clicáveis em alta resolução com botões de confirmação de presença (RSVP) e rota no Waze / Google Maps.',
    domainAndHostingTerms: 'Escopo fechado sob orçamento antes de qualquer cobrança.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'hospedagem-emails',
    name: 'Hospedagem & E-mails Profissionais',
    sourcePage: '/servicos',
    pricingCategory: 'quote_only',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'Sob orçamento',
    displayMonthlyLabel: 'Conforme proposta aprovada',
    officialDeadlineText: 'Definido na proposta comercial aprovada',
    officialScopeSummary:
      'Infraestrutura de nuvem com SSL grátis (HTTPS) e contas de e-mail corporativas no domínio próprio da empresa.',
    domainAndHostingTerms: 'Escopo e periodicidade definidos sob orçamento.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'pacote-sob-medida',
    name: 'Pacote Sob Medida (Site + Logomarca + Artes)',
    sourcePage: '/servicos',
    pricingCategory: 'quote_only',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'Sob orçamento',
    displayMonthlyLabel: 'Conforme proposta aprovada',
    officialDeadlineText: 'Definido na proposta comercial aprovada',
    officialScopeSummary:
      'Combinação personalizada de criação de site, logomarca e artes para redes sociais conforme proposta aprovada.',
    domainAndHostingTerms: 'Escopo e valores definidos exclusivamente em proposta aprovada.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'modelos-vitrine',
    name: 'Modelos Prontos da Vitrine (Personalização)',
    sourcePage: '/ e /modelos',
    pricingCategory: 'quote_only',
    oneTimePriceCents: null,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'Conforme plano de site escolhido',
    displayMonthlyLabel: 'Conforme plano de site escolhido',
    officialDeadlineText: '48h a 72h úteis para modelos de landing/site simples; 4 a 7 dias úteis para delivery',
    officialScopeSummary:
      '14 modelos demonstrativos personalizáveis (energia solar, eventos, tecnologia, institucional, financeiro, hotelaria, advocacia, contabilidade, delivery, odontologia, pizzaria, estética, comunicação visual) vinculados ao plano contratado.',
    domainAndHostingTerms: 'Seleção de modelo requer enquadramento no plano correspondente ou orçamento pela Maya.',
    onlineCheckoutEligible: false,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: true
  },
  {
    serviceId: 'logomarca-avulsa',
    name: 'Criação de Logomarca Avulsa',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 24900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 249 (valor único)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: '3 a 5 dias úteis após briefing',
    officialScopeSummary: '1 conceito exclusivo, 2 rodadas de revisão, arquivos em PNG/SVG alta definição. Sem registro de marca no INPI.',
    domainAndHostingTerms: 'Não se aplica.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'identidade-basica',
    name: 'Identidade Visual Básica',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 44900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 449 (valor único)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: '5 a 7 dias úteis após briefing',
    officialScopeSummary: 'Logomarca + paleta de cores + tipografia oficial + guia básico de aplicação.',
    domainAndHostingTerms: 'Não se aplica.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'arte-estatica',
    name: 'Arte Estática Avulsa',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 4900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 49 (por peça)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: '24h a 48h úteis após envio do conteúdo',
    officialScopeSummary: '1 formato por peça (Feed ou Stories), apenas criação visual; não inclui postagem nem gestão de redes sociais.',
    domainAndHostingTerms: 'Não se aplica.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'pacote-4-artes',
    name: 'Pacote com 4 Artes Estáticas',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 14900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 149 (pacote)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: '3 a 5 dias úteis após envio dos conteúdos',
    officialScopeSummary: '4 artes em 1 formato por peça, 1 revisão agrupada, apenas criação visual; não inclui postagem nem gestão de redes sociais.',
    domainAndHostingTerms: 'Não se aplica.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'combo-comece-online',
    name: 'Combo Comece Online (Site + Logo + 4 Artes)',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 69900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 699 (valor promocional)',
    displayMonthlyLabel: 'Sem mensalidade fixa',
    officialDeadlineText: '5 a 7 dias úteis após envio dos dados',
    officialScopeSummary: 'Site Essencial em modelo com hospedagem inclusa + Criação de Logomarca + Pacote de 4 Artes estáticas (Separados: R$ 748. No combo: R$ 699. Economia: R$ 49). Domínio à parte.',
    domainAndHostingTerms: 'Hospedagem padrão inclusa com SSL. Domínio próprio à parte.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'convite-interativo',
    name: 'Convite Interativo Digital',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 9900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 99 (por evento)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: '24h a 48h úteis após envio das informações',
    officialScopeSummary: '1 evento, 1 revisão, botões para localização e confirmação RSVP quando suportados pelo modelo, sem painel administrativo.',
    domainAndHostingTerms: 'Não se aplica.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'perfil-google',
    name: 'Configuração do Perfil da Empresa no Google',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 24900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 249 (1 unidade elegível)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: '3 a 5 dias úteis',
    officialScopeSummary: 'Configuração estruturada de 1 unidade elegível. A verificação depende do Google e do titular da empresa; sem garantia de aprovação/ranking, sem solicitação de senhas pessoais.',
    domainAndHostingTerms: 'Não se aplica.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'adicional-pagina-extra',
    name: 'Adicional: Página Simples Extra',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 14900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 149 (por página)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: 'Integrado ao prazo do site',
    officialScopeSummary: '1 página simples complementar estruturada com conteúdo fornecido.',
    domainAndHostingTerms: 'Integrado à hospedagem do site.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'adicional-lote-10-produtos',
    name: 'Adicional: Lote de 10 Produtos',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 9900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 99 (lote de 10)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: 'Integrado ao prazo do catálogo',
    officialScopeSummary: 'Cadastro de até 10 produtos adicionais com dados e fotos fornecidos prontos pelo cliente.',
    domainAndHostingTerms: 'Integrado ao plano de catálogo/delivery.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'adicional-caixa-email',
    name: 'Adicional: Configuração de 1 Caixa de E-mail',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 7900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 79 (por caixa)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: '24h a 48h úteis',
    officialScopeSummary: 'Configuração técnica de 1 caixa de e-mail corporativo no domínio do cliente (sem licença incluída).',
    domainAndHostingTerms: 'Licença e provedor de e-mail pagos pelo cliente se aplicável.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  },
  {
    serviceId: 'adicional-manutencao-1h',
    name: 'Adicional: Manutenção Avulsa Simples (até 1h)',
    sourcePage: '/servicos',
    pricingCategory: 'fixed_one_time',
    oneTimePriceCents: 8900,
    monthlyMaintenanceCents: null,
    displaySetupLabel: 'R$ 89 (até 1h)',
    displayMonthlyLabel: 'Não se aplica',
    officialDeadlineText: 'Definido após avaliação do escopo',
    officialScopeSummary: 'Até 1 hora de ajustes pontuais e correções simples em site existente após verificação prévia de escopo.',
    domainAndHostingTerms: 'Não se aplica.',
    onlineCheckoutEligible: true,
    recurringBillingApproved: false,
    mayaQuoteFlowRequired: false
  }
];

export function resolveCatalogService(serviceIdOrAlias: string): CatalogServiceEntry | null {
  const normalized = (serviceIdOrAlias || '').trim().toLowerCase();
  if (!normalized) return null;
  return (
    OFFICIAL_SERVICE_CATALOG.find(
      (entry) =>
        entry.serviceId === normalized ||
        (entry.aliases && entry.aliases.includes(normalized))
    ) || null
  );
}

export interface InfinitePayAdvancedOptions {
  expirationMinutes?: number;
  singlePaymentOnly?: boolean;
}

export interface InfinitePayCheckoutConfig {
  enabled: boolean;
  handle?: string;
  apiKey?: string;
  webhookSecret?: string;
  redirectUrl?: string;
  webhookUrl?: string;
  hostingRuntime?: 'netlify' | 'node' | 'test';
  emailTransportConfigured?: boolean;
  advancedOptions?: InfinitePayAdvancedOptions;
}

export interface CustomerMinimalData {
  name: string;
  email: string;
}

export interface ApprovedProposal {
  proposalId: string;
  companyTenantId: string;
  serviceId: string;
  scopeSummary: string;
  approvedDeadlineText: string;
  amountCents: number;
  separateMonthlyCents?: number | null;
  chargeRecurringMonthlyNow?: boolean;
  priceLocked: boolean;
  termsApproved: boolean;
}

export interface ExplicitAcceptance {
  contractAccepted: boolean;
  totalAccepted: boolean;
  conditionsReviewed: boolean;
  supplierIdentityConfirmed: boolean;
  acceptedTotalCents: number;
  acceptedSeparateMonthlyCents?: number | null;
  acceptedAt: string;
}

export interface CheckoutReviewSnapshot {
  companyTenantId: string;
  proposalId: string;
  serviceId: string;
  serviceName: string;
  pricingCategory: ServicePricingCategory;
  supplierIdentity: typeof OFFICIAL_SUPPLIER_IDENTITY;
  scopeSummary: string;
  approvedDeadlineText: string;
  upfrontTotalCents: number;
  separateMonthlyCents: number | null;
  monthlyIncludedInOnlineCharge: false;
  feesAndConditions: string[];
  installmentDisclaimer: string;
  customer: CustomerMinimalData;
  editableBeforeAcceptance: true;
}

export interface EmailConfirmationDraft {
  toCustomerEmail: string;
  copyToSupplierEmail: string;
  subject: string;
  bodyText: string;
  deliveryStatus: 'draft_only_sending_disabled';
}

export interface CreateInfinitePayLinkPayload {
  handle?: string;
  order_nsu: string;
  redirect_url?: string;
  webhook_url?: string;
  payment_methods_enabled: Array<'pix' | 'credit_card'>;
  valid_until?: string;
  single_payment?: boolean;
  items: Array<{
    quantity: number;
    price: number;
    description: string;
  }>;
}

export interface CreateInfinitePayLinkResponse {
  url: string;
  slug: string;
  accountHandle?: string;
}

export interface PaymentCheckPayload {
  handle?: string;
  order_nsu: string;
  transaction_nsu: string;
  slug: string;
}

export interface PaymentCheckResponse {
  paid: boolean;
  amount: number;
  paid_amount: number;
  order_nsu?: string;
  slug?: string;
  transaction_nsu?: string;
  capture_method?: 'pix' | 'credit_card';
  accountHandle?: string;
}

export interface InfinitePayTransport {
  createLink(
    payload: CreateInfinitePayLinkPayload,
    apiKey?: string
  ): Promise<CreateInfinitePayLinkResponse>;
  checkPaymentStatus(
    payload: PaymentCheckPayload,
    apiKey?: string
  ): Promise<PaymentCheckResponse>;
}

export interface CheckoutOrderRecord {
  orderCode: string;
  companyTenantId: string;
  proposalId: string;
  idempotencyKey: string;
  serviceId: string;
  serviceName: string;
  pricingCategory: ServicePricingCategory;
  scopeSummary: string;
  approvedDeadlineText: string;
  amountCents: number;
  separateMonthlyCents: number | null;
  monthlyBillingNotice: string;
  customerName: string;
  customerEmail: string;
  supplierIdentity: typeof OFFICIAL_SUPPLIER_IDENTITY;
  status: InfinitePayCheckoutStatus;
  providerHost: string;
  providerHandle: string;
  checkoutUrl: string;
  checkoutSlug: string;
  paymentMethodsEnabled: Array<'pix' | 'credit_card'>;
  validUntil?: string;
  singlePaymentOnly?: boolean;
  createdAt: string;
  lastHintSource?: 'redirect' | 'webhook';
  lastHintAt?: string;
  confirmedTransactionNsu?: string;
  confirmedAt?: string;
  effectTriggeredCount: number;
  postPaymentMessageDraft?: string;
  emailConfirmationDraft?: EmailConfirmationDraft;
}

export interface OrderPersistenceStore {
  readonly isDurableShared: boolean;
  readonly storageKind: 'in_memory_test_only' | 'sqlite_ephemeral' | 'external_shared_db';
  getOrderByCode(companyTenantId: string, orderCode: string): CheckoutOrderRecord | null;
  listOrders(companyTenantId: string): CheckoutOrderRecord[];
  findOrderCodeByProposal(companyTenantId: string, proposalId: string): string | undefined;
  findOrderCodeByIdempotencyKey(companyTenantId: string, idempotencyKey: string): string | undefined;
  findOrderCodeByTransaction(companyTenantId: string, transactionNsu: string): string | undefined;
  saveNewOrder(record: CheckoutOrderRecord): void;
  updateOrder(record: CheckoutOrderRecord): void;
  bindConfirmedTransaction(companyTenantId: string, transactionNsu: string, orderCode: string): void;
}

export class InMemoryOrderStore implements OrderPersistenceStore {
  public readonly isDurableShared = false;
  public readonly storageKind = 'in_memory_test_only' as const;
  private readonly ordersByCode = new Map<string, CheckoutOrderRecord>();
  private readonly orderCodeByProposalKey = new Map<string, string>();
  private readonly orderCodeByIdempotencyKey = new Map<string, string>();
  private readonly orderCodeByConfirmedTransaction = new Map<string, string>();

  getOrderByCode(companyTenantId: string, orderCode: string): CheckoutOrderRecord | null {
    const found = this.ordersByCode.get(orderCode);
    if (!found || found.companyTenantId !== companyTenantId) return null;
    return { ...found };
  }

  listOrders(companyTenantId: string): CheckoutOrderRecord[] {
    return Array.from(this.ordersByCode.values())
      .filter((o) => o.companyTenantId === companyTenantId)
      .map((o) => ({ ...o }));
  }

  findOrderCodeByProposal(companyTenantId: string, proposalId: string): string | undefined {
    return this.orderCodeByProposalKey.get(`${companyTenantId}:${proposalId}`);
  }

  findOrderCodeByIdempotencyKey(
    companyTenantId: string,
    idempotencyKey: string
  ): string | undefined {
    return this.orderCodeByIdempotencyKey.get(`${companyTenantId}:${idempotencyKey}`);
  }

  findOrderCodeByTransaction(
    companyTenantId: string,
    transactionNsu: string
  ): string | undefined {
    return this.orderCodeByConfirmedTransaction.get(`${companyTenantId}:${transactionNsu}`);
  }

  saveNewOrder(record: CheckoutOrderRecord): void {
    this.ordersByCode.set(record.orderCode, { ...record });
    this.orderCodeByProposalKey.set(
      `${record.companyTenantId}:${record.proposalId}`,
      record.orderCode
    );
    this.orderCodeByIdempotencyKey.set(
      `${record.companyTenantId}:${record.idempotencyKey}`,
      record.orderCode
    );
  }

  updateOrder(record: CheckoutOrderRecord): void {
    this.ordersByCode.set(record.orderCode, { ...record });
  }

  bindConfirmedTransaction(
    companyTenantId: string,
    transactionNsu: string,
    orderCode: string
  ): void {
    this.orderCodeByConfirmedTransaction.set(`${companyTenantId}:${transactionNsu}`, orderCode);
  }
}

export interface ProductionReadinessReport {
  ready: boolean;
  enabled: boolean;
  hostingRuntime: 'netlify' | 'node' | 'test';
  blockers: string[];
}

export interface CreateCheckoutOrderInput {
  proposal: ApprovedProposal;
  acceptance: ExplicitAcceptance;
  customer: CustomerMinimalData;
  idempotencyKey: string;
  clientExpectedAmountCents?: number;
  now?: Date;
}

export type CheckoutFailureCode =
  | 'CHECKOUT_DISABLED'
  | 'TENANT_MISMATCH'
  | 'UNKNOWN_SERVICE'
  | 'QUOTE_ONLY_VIA_MAYA'
  | 'RECURRING_SOLUTION_NOT_APPROVED'
  | 'QUOTE_TERMS_INCOMPLETE'
  | 'CUSTOMER_DATA_REQUIRED'
  | 'INVALID_PRICE'
  | 'PRICE_MISMATCH'
  | 'ACCEPTANCE_REQUIRED'
  | 'DUPLICATE_ORDER_BLOCKED'
  | 'MISSING_SERVER_CREDENTIALS'
  | 'INVALID_CALLBACK_URLS'
  | 'INVALID_PROVIDER_LINK';

export type CreateCheckoutOrderResult =
  | {
      ok: true;
      order: CheckoutOrderRecord;
      reviewSnapshot: CheckoutReviewSnapshot;
    }
  | {
      ok: false;
      status: InfinitePayCheckoutStatus;
      code: CheckoutFailureCode;
      message: string;
      routeToMayaQuote: boolean;
      existingOrderCode?: string;
    };

export interface HintResult {
  ok: boolean;
  status: InfinitePayCheckoutStatus;
  code:
    | 'CHECKOUT_DISABLED'
    | 'TENANT_MISMATCH'
    | 'ORDER_NOT_FOUND'
    | 'WEBHOOK_SECRET_NOT_CONFIGURED'
    | 'WEBHOOK_SIGNATURE_INVALID'
    | 'AWAITING_OFFICIAL_VERIFICATION'
    | 'ALREADY_CONFIRMED';
  message: string;
}

export type ConfirmPaymentResult =
  | {
      ok: true;
      alreadyConfirmed: boolean;
      status: 'confirmed';
      orderCode: string;
      effectTriggeredCount: number;
      postPaymentMessageDraft: string;
      emailConfirmationDraft: EmailConfirmationDraft;
    }
  | {
      ok: false;
      status: InfinitePayCheckoutStatus;
      code:
        | 'CHECKOUT_DISABLED'
        | 'TENANT_MISMATCH'
        | 'ORDER_NOT_FOUND'
        | 'MISSING_SERVER_CREDENTIALS'
        | 'PAYMENT_NOT_CONFIRMED'
        | 'VERIFICATION_MISMATCH'
        | 'INVALID_PROVIDER_LINK'
        | 'TRANSACTION_ALREADY_USED';
      message: string;
    };

export function createInfinitePayServerConfigFromEnv(): InfinitePayCheckoutConfig {
  const enabled = process.env.INFINITEPAY_CHECKOUT_ENABLED === 'true';
  const expRaw = process.env.INFINITEPAY_EXPIRATION_MINUTES;
  const expirationMinutes = expRaw ? Number(expRaw) : undefined;
  const singlePaymentOnly = process.env.INFINITEPAY_SINGLE_PAYMENT_ONLY === 'true';
  const runtimeRaw = (process.env.HOSTING_RUNTIME || 'netlify').toLowerCase();
  const hostingRuntime: 'netlify' | 'node' | 'test' =
    runtimeRaw === 'node' ? 'node' : runtimeRaw === 'test' ? 'test' : 'netlify';

  return {
    enabled,
    handle: process.env.INFINITEPAY_HANDLE || undefined,
    apiKey: process.env.INFINITEPAY_API_KEY || undefined,
    webhookSecret: process.env.INFINITEPAY_WEBHOOK_SECRET || undefined,
    redirectUrl: process.env.INFINITEPAY_REDIRECT_URL || undefined,
    webhookUrl: process.env.INFINITEPAY_WEBHOOK_URL || undefined,
    hostingRuntime,
    emailTransportConfigured: process.env.EMAIL_TRANSPORTER_APPROVED === 'true',
    advancedOptions:
      expirationMinutes && Number.isFinite(expirationMinutes) && expirationMinutes > 0
        ? { expirationMinutes, singlePaymentOnly }
        : singlePaymentOnly
        ? { singlePaymentOnly: true }
        : undefined
  };
}

function isValidEmail(email: string): boolean {
  const trimmed = (email || '').trim();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) && trimmed.length <= 160;
}

function isValidHttpsUrl(urlStr?: string): boolean {
  if (!urlStr) return false;
  try {
    const parsed = new URL(urlStr);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

function validateProviderCheckoutUrl(rawUrl: string): { valid: boolean; host: string } {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    const isAllowedHost = (INFINITEPAY_ALLOWED_CHECKOUT_HOSTS as readonly string[]).includes(host);
    return {
      valid: parsed.protocol === 'https:' && isAllowedHost,
      host
    };
  } catch {
    return { valid: false, host: '' };
  }
}

export function signWebhookPayloadHmac(rawPayload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(rawPayload, 'utf8').digest('hex');
}

export function verifyWebhookSignatureHmac(
  rawPayload: string,
  providedSignature: string,
  secret: string
): boolean {
  const cleanSig = (providedSignature || '').trim().replace(/^sha256=/i, '');
  if (!cleanSig || !secret) return false;
  const expected = signWebhookPayloadHmac(rawPayload, secret);
  const sigBuf = Buffer.from(cleanSig, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function buildPostPaymentMessageDraft(
  order: Pick<
    CheckoutOrderRecord,
    'orderCode' | 'serviceName' | 'amountCents' | 'separateMonthlyCents' | 'approvedDeadlineText'
  >
): string {
  const formattedTotal = `R$ ${(order.amountCents / 100).toFixed(2).replace('.', ',')}`;
  const monthlyNote = order.separateMonthlyCents
    ? ` Manutenção mensal separada (${`R$ ${(order.separateMonthlyCents / 100).toFixed(2).replace('.', ',')}/mês`}) não cobrada neste pagamento único.`
    : '';
  return [
    `[RASCUNHO - ENVIO DESATIVADO]`,
    `Pagamento confirmado para o pedido ${order.orderCode} (${order.serviceName} - ${formattedTotal}).`,
    `Prazo aprovado na proposta: ${order.approvedDeadlineText}.${monthlyNote}`,
    `Fornecedor: ${OFFICIAL_SUPPLIER_IDENTITY.tradeName} (${OFFICIAL_SUPPLIER_IDENTITY.officialEmail}).`
  ].join(' ');
}

export function buildEmailConfirmationDraft(
  order: Pick<
    CheckoutOrderRecord,
    | 'orderCode'
    | 'serviceName'
    | 'scopeSummary'
    | 'approvedDeadlineText'
    | 'amountCents'
    | 'separateMonthlyCents'
    | 'customerName'
    | 'customerEmail'
  >
): EmailConfirmationDraft {
  const formattedTotal = `R$ ${(order.amountCents / 100).toFixed(2).replace('.', ',')}`;
  const monthlyLine = order.separateMonthlyCents
    ? `Manutenção mensal (separada e não cobrada automaticamente nesta etapa): R$ ${(order.separateMonthlyCents / 100).toFixed(2).replace('.', ',')}/mês.`
    : 'Manutenção mensal: sem mensalidade fixa obrigatória.';

  return {
    toCustomerEmail: order.customerEmail,
    copyToSupplierEmail: OFFICIAL_SUPPLIER_IDENTITY.officialEmail,
    subject: `Confirmação do pedido ${order.orderCode} - ${OFFICIAL_SUPPLIER_IDENTITY.tradeName}`,
    bodyText: [
      `Olá, ${order.customerName}.`,
      `Confirmamos o pagamento do pedido ${order.orderCode} referente a: ${order.serviceName}.`,
      `Valor pago nesta etapa: ${formattedTotal}.`,
      monthlyLine,
      `Escopo aprovado: ${order.scopeSummary}`,
      `Prazo aprovado: ${order.approvedDeadlineText}.`,
      `Observação: eventual parcelamento no cartão refere-se exclusivamente ao pagamento único acima e não corresponde a mensalidade do serviço.`,
      `Fornecedor: ${OFFICIAL_SUPPLIER_IDENTITY.tradeName} | E-mail oficial: ${OFFICIAL_SUPPLIER_IDENTITY.officialEmail} | ${OFFICIAL_SUPPLIER_IDENTITY.siteUrl}`
    ].join('\n'),
    deliveryStatus: 'draft_only_sending_disabled'
  };
}

export class LiveInfinitePayHttpTransport implements InfinitePayTransport {
  async createLink(
    payload: CreateInfinitePayLinkPayload,
    apiKey?: string
  ): Promise<CreateInfinitePayLinkResponse> {
    if (!apiKey) {
      throw new Error('INFINITEPAY_API_KEY ausente no servidor.');
    }
    const response = await fetch(`${INFINITEPAY_API_BASE_URL}/links`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': apiKey
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`InfinitePay /links falhou com status ${response.status}`);
    }

    const data = (await response.json()) as Partial<CreateInfinitePayLinkResponse>;
    if (!data.url || !data.slug) {
      throw new Error('Resposta inválida da InfinitePay ao criar link.');
    }
    return { url: data.url, slug: data.slug, accountHandle: data.accountHandle };
  }

  async checkPaymentStatus(
    payload: PaymentCheckPayload,
    apiKey?: string
  ): Promise<PaymentCheckResponse> {
    if (!apiKey) {
      throw new Error('INFINITEPAY_API_KEY ausente no servidor.');
    }
    const response = await fetch(`${INFINITEPAY_API_BASE_URL}/payment_check`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Api-Key': apiKey
      },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      throw new Error(`InfinitePay /payment_check falhou com status ${response.status}`);
    }

    return (await response.json()) as PaymentCheckResponse;
  }
}

export class InfinitePayCheckoutService {
  private readonly config: InfinitePayCheckoutConfig;
  private readonly transport: InfinitePayTransport;
  private readonly store: OrderPersistenceStore;

  constructor(
    config: InfinitePayCheckoutConfig,
    transport?: InfinitePayTransport,
    store?: OrderPersistenceStore
  ) {
    this.config = { ...config };
    this.transport = transport || new LiveInfinitePayHttpTransport();
    this.store = store || new InMemoryOrderStore();
  }

  isEnabled(): boolean {
    return this.config.enabled === true;
  }

  /**
   * Avalia pré-requisitos reais de produção (especialmente Netlify, sem servidor persistente local).
   * Não oferece memória local ou SQLite efêmero como banco de produção Netlify.
   */
  evaluateProductionReadiness(): ProductionReadinessReport {
    const blockers: string[] = [];
    const runtime = this.config.hostingRuntime || 'netlify';

    if (!this.isEnabled()) {
      blockers.push('Flag INFINITEPAY_CHECKOUT_ENABLED desligada por padrão (false).');
    }
    if (!this.config.handle || !this.config.apiKey) {
      blockers.push('Credenciais do servidor InfinitePay (INFINITEPAY_HANDLE e INFINITEPAY_API_KEY) não configuradas.');
    }
    if (!this.store.isDurableShared || this.store.storageKind !== 'external_shared_db') {
      blockers.push(
        'Falta banco persistente compartilhado aprovado para produção em Netlify (memória local e SQLite efêmero não são válidos).'
      );
    }
    if (!this.config.webhookSecret) {
      blockers.push('Segredo de assinatura de webhook (INFINITEPAY_WEBHOOK_SECRET) não configurado no servidor.');
    }
    if (!isValidHttpsUrl(this.config.webhookUrl) || !isValidHttpsUrl(this.config.redirectUrl)) {
      blockers.push('URLs HTTPS aprovadas de retorno e aviso ao servidor (redirect_url e webhook_url) não configuradas.');
    }
    if (!this.config.emailTransportConfigured) {
      blockers.push('Meio aprovado de envio de confirmação/cópia por e-mail ainda não configurado.');
    }

    return {
      ready: blockers.length === 0,
      enabled: this.isEnabled(),
      hostingRuntime: runtime,
      blockers
    };
  }

  getSafePublicConfigStatus() {
    const readiness = this.evaluateProductionReadiness();
    return {
      enabled: this.isEnabled(),
      productionReady: readiness.ready,
      blockers: readiness.blockers,
      supplierIdentity: OFFICIAL_SUPPLIER_IDENTITY,
      paymentMethodsEnabled: ['pix', 'credit_card'] as const,
      catalogCount: OFFICIAL_SERVICE_CATALOG.length,
      onlineCheckoutServiceIds: OFFICIAL_SERVICE_CATALOG.filter((s) => s.onlineCheckoutEligible).map(
        (s) => s.serviceId
      ),
      mayaQuoteOnlyServiceIds: OFFICIAL_SERVICE_CATALOG.filter((s) => s.mayaQuoteFlowRequired).map(
        (s) => s.serviceId
      ),
      hasServerHandleConfigured: Boolean(this.config.handle),
      hasServerApiKeyConfigured: Boolean(this.config.apiKey),
      hasWebhookSecretConfigured: Boolean(this.config.webhookSecret),
      durableSharedPersistenceConfigured: this.store.isDurableShared
    };
  }

  getOfficialCatalog(): readonly CatalogServiceEntry[] {
    return OFFICIAL_SERVICE_CATALOG;
  }

  /**
   * Permite que o cliente revise e corrija escopo/dados antes do aceite,
   * preservando o preço oficial do servidor e a identidade real do fornecedor.
   */
  reviseProposalBeforeAcceptance(params: {
    proposal: ApprovedProposal;
    customer: CustomerMinimalData;
    updatedScopeSummary?: string;
    updatedCustomerName?: string;
    updatedCustomerEmail?: string;
  }):
    | { ok: true; proposal: ApprovedProposal; customer: CustomerMinimalData; reviewSnapshot: CheckoutReviewSnapshot }
    | { ok: false; status: InfinitePayCheckoutStatus; code: CheckoutFailureCode; message: string; routeToMayaQuote: boolean } {
    const revisedProposal: ApprovedProposal = {
      ...params.proposal,
      scopeSummary:
        typeof params.updatedScopeSummary === 'string' && params.updatedScopeSummary.trim()
          ? params.updatedScopeSummary.trim()
          : params.proposal.scopeSummary
    };

    const revisedCustomer: CustomerMinimalData = {
      name:
        typeof params.updatedCustomerName === 'string' && params.updatedCustomerName.trim()
          ? params.updatedCustomerName.trim()
          : params.customer.name,
      email:
        typeof params.updatedCustomerEmail === 'string' && params.updatedCustomerEmail.trim()
          ? params.updatedCustomerEmail.trim()
          : params.customer.email
    };

    const snapshot = this.buildCheckoutReviewSnapshot(revisedProposal, revisedCustomer);
    if (snapshot.ok === false) return snapshot;

    return {
      ok: true,
      proposal: revisedProposal,
      customer: revisedCustomer,
      reviewSnapshot: snapshot.reviewSnapshot
    };
  }

  buildCheckoutReviewSnapshot(
    proposal: ApprovedProposal,
    customer: CustomerMinimalData
  ):
    | { ok: true; service: CatalogServiceEntry; reviewSnapshot: CheckoutReviewSnapshot }
    | { ok: false; status: InfinitePayCheckoutStatus; code: CheckoutFailureCode; message: string; routeToMayaQuote: boolean } {
    if (!proposal || proposal.companyTenantId !== COMPANY_TENANT_ID) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'TENANT_MISMATCH',
        message: 'Registro pertence a outra empresa e foi isolado.',
        routeToMayaQuote: false
      };
    }

    const service = resolveCatalogService(proposal.serviceId);
    if (!service) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'UNKNOWN_SERVICE',
        message: 'Serviço não reconhecido no catálogo oficial do servidor.',
        routeToMayaQuote: true
      };
    }

    if (proposal.chargeRecurringMonthlyNow === true && !service.recurringBillingApproved) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'RECURRING_SOLUTION_NOT_APPROVED',
        message:
          'Mensalidade não pode ser cobrada automaticamente como recorrência sem solução recorrente e termos aprovados.',
        routeToMayaQuote: true
      };
    }

    if (!service.onlineCheckoutEligible || service.oneTimePriceCents === null) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'QUOTE_ONLY_VIA_MAYA',
        message:
          'Este serviço não possui preço único fechável automaticamente (ou é recorrente/sob orçamento/a partir de) e deve seguir pelo fluxo de orçamento da Maya.',
        routeToMayaQuote: true
      };
    }

    if (
      !proposal.proposalId?.trim() ||
      !proposal.scopeSummary?.trim() ||
      !proposal.approvedDeadlineText?.trim() ||
      proposal.termsApproved !== true ||
      proposal.priceLocked !== true
    ) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'QUOTE_TERMS_INCOMPLETE',
        message:
          'Proposta sem escopo, prazo aprovado ou termos fechados. Retornando ao orçamento sem cobrança.',
        routeToMayaQuote: true
      };
    }

    if (!customer || !customer.name?.trim() || !isValidEmail(customer.email)) {
      return {
        ok: false,
        status: 'awaiting_acceptance',
        code: 'CUSTOMER_DATA_REQUIRED',
        message:
          'Informe nome e e-mail válido fora da IA para identificar o pedido e preparar o comprovante.',
        routeToMayaQuote: false
      };
    }

    if (
      !Number.isInteger(proposal.amountCents) ||
      proposal.amountCents !== service.oneTimePriceCents
    ) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'INVALID_PRICE',
        message: `Valor da proposta diverge do preço oficial em centavos no servidor (${service.oneTimePriceCents}).`,
        routeToMayaQuote: true
      };
    }

    const expectedMonthly = service.monthlyMaintenanceCents;
    const providedMonthly =
      proposal.separateMonthlyCents === undefined ? expectedMonthly : proposal.separateMonthlyCents;
    if (providedMonthly !== expectedMonthly) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'INVALID_PRICE',
        message: 'Valor da manutenção mensal separada diverge do catálogo oficial.',
        routeToMayaQuote: true
      };
    }

    const installmentDisclaimer =
      'Parcelamento no cartão pelo provedor refere-se exclusivamente ao pagamento único inicial e não corresponde nem substitui mensalidade do serviço.';

    const feesAndConditions = [
      service.domainAndHostingTerms,
      expectedMonthly
        ? `Manutenção mensal separada: R$ ${(expectedMonthly / 100).toFixed(2).replace('.', ',')}/mês (não incluída nem cobrada automaticamente nesta etapa).`
        : 'Sem mensalidade fixa obrigatória para este serviço.',
      installmentDisclaimer
    ];

    return {
      ok: true,
      service,
      reviewSnapshot: {
        companyTenantId: COMPANY_TENANT_ID,
        proposalId: proposal.proposalId,
        serviceId: service.serviceId,
        serviceName: service.name,
        pricingCategory: service.pricingCategory,
        supplierIdentity: OFFICIAL_SUPPLIER_IDENTITY,
        scopeSummary: proposal.scopeSummary.trim(),
        approvedDeadlineText: proposal.approvedDeadlineText.trim(),
        upfrontTotalCents: service.oneTimePriceCents,
        separateMonthlyCents: expectedMonthly,
        monthlyIncludedInOnlineCharge: false,
        feesAndConditions,
        installmentDisclaimer,
        customer: {
          name: customer.name.trim(),
          email: customer.email.trim().toLowerCase()
        },
        editableBeforeAcceptance: true
      }
    };
  }

  getOrderForTenant(companyTenantId: string, orderCode: string): CheckoutOrderRecord | null {
    if (companyTenantId !== COMPANY_TENANT_ID) return null;
    return this.store.getOrderByCode(companyTenantId, orderCode);
  }

  listOrdersForTenant(companyTenantId: string): CheckoutOrderRecord[] {
    if (companyTenantId !== COMPANY_TENANT_ID) return [];
    return this.store.listOrders(companyTenantId);
  }

  private generateUniqueOrderCode(now: Date): string {
    const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
    let candidate = '';
    do {
      const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
      candidate = `ID-${datePart}-${rand}`;
    } while (this.store.getOrderByCode(COMPANY_TENANT_ID, candidate) !== null);
    return candidate;
  }

  async createOrderAndCheckoutLink(
    input: CreateCheckoutOrderInput
  ): Promise<CreateCheckoutOrderResult> {
    if (!this.isEnabled()) {
      return {
        ok: false,
        status: 'disabled',
        code: 'CHECKOUT_DISABLED',
        message: 'Checkout InfinitePay está desabilitado por padrão.',
        routeToMayaQuote: false
      };
    }

    const { proposal, acceptance, customer, idempotencyKey, clientExpectedAmountCents } = input;
    const now = input.now || new Date();

    const review = this.buildCheckoutReviewSnapshot(proposal, customer);
    if (review.ok === false) {
      return review;
    }

    const { service, reviewSnapshot } = review;

    if (
      typeof clientExpectedAmountCents === 'number' &&
      clientExpectedAmountCents !== reviewSnapshot.upfrontTotalCents
    ) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'PRICE_MISMATCH',
        message: 'Preço informado pelo cliente não confere com o valor oficial no servidor.',
        routeToMayaQuote: true
      };
    }

    const expectedMonthly = reviewSnapshot.separateMonthlyCents;
    const acceptedMonthlyValid =
      expectedMonthly === null
        ? acceptance?.acceptedSeparateMonthlyCents == null
        : acceptance?.acceptedSeparateMonthlyCents === expectedMonthly;

    if (
      !acceptance ||
      acceptance.contractAccepted !== true ||
      acceptance.totalAccepted !== true ||
      acceptance.conditionsReviewed !== true ||
      acceptance.supplierIdentityConfirmed !== true ||
      acceptance.acceptedTotalCents !== reviewSnapshot.upfrontTotalCents ||
      !acceptedMonthlyValid ||
      !acceptance.acceptedAt?.trim()
    ) {
      return {
        ok: false,
        status: 'awaiting_acceptance',
        code: 'ACCEPTANCE_REQUIRED',
        message:
          'Revisão das condições, confirmação da identidade do fornecedor e aceite explícito de contrato e total são obrigatórios antes da cobrança.',
        routeToMayaQuote: false
      };
    }

    const existingByProposal = this.store.findOrderCodeByProposal(
      COMPANY_TENANT_ID,
      proposal.proposalId
    );
    if (existingByProposal) {
      return {
        ok: false,
        status: 'pending_payment',
        code: 'DUPLICATE_ORDER_BLOCKED',
        message: 'Já existe pedido gerado para esta proposta aceita.',
        routeToMayaQuote: false,
        existingOrderCode: existingByProposal
      };
    }

    const cleanIdempotencyKey = (idempotencyKey || '').trim();
    const existingByIdem = cleanIdempotencyKey
      ? this.store.findOrderCodeByIdempotencyKey(COMPANY_TENANT_ID, cleanIdempotencyKey)
      : undefined;
    if (existingByIdem) {
      return {
        ok: false,
        status: 'pending_payment',
        code: 'DUPLICATE_ORDER_BLOCKED',
        message: 'Pedido repetido bloqueado pela proteção de idempotência.',
        routeToMayaQuote: false,
        existingOrderCode: existingByIdem
      };
    }

    if (!this.config.apiKey || !this.config.handle) {
      return {
        ok: false,
        status: 'disabled',
        code: 'MISSING_SERVER_CREDENTIALS',
        message: 'Credenciais da InfinitePay ausentes no servidor.',
        routeToMayaQuote: false
      };
    }

    if (
      (this.config.redirectUrl && !isValidHttpsUrl(this.config.redirectUrl)) ||
      (this.config.webhookUrl && !isValidHttpsUrl(this.config.webhookUrl))
    ) {
      return {
        ok: false,
        status: 'returned_to_quote',
        code: 'INVALID_CALLBACK_URLS',
        message: 'Endereços de retorno ou aviso ao servidor inválidos (exigem HTTPS).',
        routeToMayaQuote: false
      };
    }

    const orderCode = this.generateUniqueOrderCode(now);
    const paymentMethodsEnabled: Array<'pix' | 'credit_card'> = ['pix', 'credit_card'];

    let validUntil: string | undefined;
    if (
      this.config.advancedOptions?.expirationMinutes &&
      this.config.advancedOptions.expirationMinutes > 0
    ) {
      const expiresAt = new Date(
        now.getTime() + this.config.advancedOptions.expirationMinutes * 60_000
      );
      validUntil = expiresAt.toISOString();
    }

    const payload: CreateInfinitePayLinkPayload = {
      handle: this.config.handle,
      order_nsu: orderCode,
      ...(this.config.redirectUrl ? { redirect_url: this.config.redirectUrl } : {}),
      ...(this.config.webhookUrl ? { webhook_url: this.config.webhookUrl } : {}),
      payment_methods_enabled: paymentMethodsEnabled,
      ...(validUntil ? { valid_until: validUntil } : {}),
      ...(this.config.advancedOptions?.singlePaymentOnly
        ? { single_payment: true }
        : {}),
      items: [
        {
          quantity: 1,
          price: reviewSnapshot.upfrontTotalCents,
          description: `${service.name} - ID Criações`
        }
      ]
    };

    const linkResult = await this.transport.createLink(payload, this.config.apiKey);

    const urlValidation = validateProviderCheckoutUrl(linkResult.url);
    const handleMismatch =
      Boolean(linkResult.accountHandle) && linkResult.accountHandle !== this.config.handle;

    if (!urlValidation.valid || !linkResult.slug?.trim() || handleMismatch) {
      return {
        ok: false,
        status: 'verification_mismatch',
        code: 'INVALID_PROVIDER_LINK',
        message:
          'O link retornado não pertence ao domínio oficial do provedor ou à conta configurada.',
        routeToMayaQuote: false
      };
    }

    const record: CheckoutOrderRecord = {
      orderCode,
      companyTenantId: COMPANY_TENANT_ID,
      proposalId: proposal.proposalId,
      idempotencyKey: cleanIdempotencyKey || orderCode,
      serviceId: service.serviceId,
      serviceName: service.name,
      pricingCategory: service.pricingCategory,
      scopeSummary: reviewSnapshot.scopeSummary,
      approvedDeadlineText: reviewSnapshot.approvedDeadlineText,
      amountCents: reviewSnapshot.upfrontTotalCents,
      separateMonthlyCents: reviewSnapshot.separateMonthlyCents,
      monthlyBillingNotice: reviewSnapshot.installmentDisclaimer,
      customerName: reviewSnapshot.customer.name,
      customerEmail: reviewSnapshot.customer.email,
      supplierIdentity: OFFICIAL_SUPPLIER_IDENTITY,
      status: 'pending_payment',
      providerHost: urlValidation.host,
      providerHandle: this.config.handle,
      checkoutUrl: linkResult.url,
      checkoutSlug: linkResult.slug,
      paymentMethodsEnabled,
      ...(validUntil ? { validUntil } : {}),
      ...(this.config.advancedOptions?.singlePaymentOnly
        ? { singlePaymentOnly: true }
        : {}),
      createdAt: now.toISOString(),
      effectTriggeredCount: 0
    };

    this.store.saveNewOrder(record);

    return {
      ok: true,
      order: { ...record },
      reviewSnapshot
    };
  }

  /**
   * Retorno de redirecionamento apenas exibe status pendente até consulta oficial.
   */
  recordRedirectReturnHint(params: {
    companyTenantId: string;
    orderCode: string;
    now?: Date;
  }): HintResult {
    if (!this.isEnabled()) {
      return {
        ok: false,
        status: 'disabled',
        code: 'CHECKOUT_DISABLED',
        message: 'Checkout InfinitePay está desabilitado.'
      };
    }

    if (params.companyTenantId !== COMPANY_TENANT_ID) {
      return {
        ok: false,
        status: 'disabled',
        code: 'TENANT_MISMATCH',
        message: 'Acesso negado para empresa diferente.'
      };
    }

    const order = this.store.getOrderByCode(COMPANY_TENANT_ID, params.orderCode);
    if (!order) {
      return {
        ok: false,
        status: 'pending_verification',
        code: 'ORDER_NOT_FOUND',
        message: 'Pedido não encontrado.'
      };
    }

    if (order.status === 'confirmed') {
      return {
        ok: true,
        status: 'confirmed',
        code: 'ALREADY_CONFIRMED',
        message: 'Pedido já confirmado oficialmente.'
      };
    }

    order.status = 'pending_verification';
    order.lastHintSource = 'redirect';
    order.lastHintAt = (params.now || new Date()).toISOString();
    this.store.updateOrder(order);

    return {
      ok: true,
      status: 'pending_verification',
      code: 'AWAITING_OFFICIAL_VERIFICATION',
      message:
        'Retorno recebido como pendente. Confirmação depende exclusivamente da consulta oficial payment_check.'
    };
  }

  /**
   * Aviso de webhook NÃO é confiado sem assinatura válida nem confirma sem payment_check.
   */
  handleSignedWebhookHint(params: {
    companyTenantId: string;
    orderCode: string;
    rawPayload: string;
    signatureHeader?: string;
    now?: Date;
  }): HintResult {
    if (!this.isEnabled()) {
      return {
        ok: false,
        status: 'disabled',
        code: 'CHECKOUT_DISABLED',
        message: 'Checkout InfinitePay está desabilitado.'
      };
    }

    if (params.companyTenantId !== COMPANY_TENANT_ID) {
      return {
        ok: false,
        status: 'disabled',
        code: 'TENANT_MISMATCH',
        message: 'Acesso negado para empresa diferente.'
      };
    }

    if (!this.config.webhookSecret) {
      return {
        ok: false,
        status: 'pending_verification',
        code: 'WEBHOOK_SECRET_NOT_CONFIGURED',
        message: 'Segredo de assinatura de webhook ausente; aviso ignorado.'
      };
    }

    if (
      !params.signatureHeader ||
      !verifyWebhookSignatureHmac(
        params.rawPayload,
        params.signatureHeader,
        this.config.webhookSecret
      )
    ) {
      return {
        ok: false,
        status: 'pending_verification',
        code: 'WEBHOOK_SIGNATURE_INVALID',
        message: 'Assinatura de webhook ausente ou inválida; aviso rejeitado.'
      };
    }

    const order = this.store.getOrderByCode(COMPANY_TENANT_ID, params.orderCode);
    if (!order) {
      return {
        ok: false,
        status: 'pending_verification',
        code: 'ORDER_NOT_FOUND',
        message: 'Pedido não encontrado.'
      };
    }

    if (order.status === 'confirmed') {
      return {
        ok: true,
        status: 'confirmed',
        code: 'ALREADY_CONFIRMED',
        message: 'Pedido já confirmado oficialmente.'
      };
    }

    order.status = 'pending_verification';
    order.lastHintSource = 'webhook';
    order.lastHintAt = (params.now || new Date()).toISOString();
    this.store.updateOrder(order);

    return {
      ok: true,
      status: 'pending_verification',
      code: 'AWAITING_OFFICIAL_VERIFICATION',
      message:
        'Aviso assinado recebido. Aguardando consulta oficial payment_check para confirmar pagamento.'
    };
  }

  async confirmPaymentViaOfficialCheck(params: {
    companyTenantId: string;
    orderCode: string;
    transactionNsu: string;
    slug: string;
    now?: Date;
  }): Promise<ConfirmPaymentResult> {
    if (!this.isEnabled()) {
      return {
        ok: false,
        status: 'disabled',
        code: 'CHECKOUT_DISABLED',
        message: 'Checkout InfinitePay está desabilitado.'
      };
    }

    if (params.companyTenantId !== COMPANY_TENANT_ID) {
      return {
        ok: false,
        status: 'disabled',
        code: 'TENANT_MISMATCH',
        message: 'Acesso negado para empresa diferente.'
      };
    }

    const order = this.store.getOrderByCode(COMPANY_TENANT_ID, params.orderCode);
    if (!order) {
      return {
        ok: false,
        status: 'pending_verification',
        code: 'ORDER_NOT_FOUND',
        message: 'Pedido não encontrado.'
      };
    }

    if (order.status === 'confirmed' || order.effectTriggeredCount > 0) {
      return {
        ok: true,
        alreadyConfirmed: true,
        status: 'confirmed',
        orderCode: order.orderCode,
        effectTriggeredCount: order.effectTriggeredCount,
        postPaymentMessageDraft:
          order.postPaymentMessageDraft || buildPostPaymentMessageDraft(order),
        emailConfirmationDraft:
          order.emailConfirmationDraft || buildEmailConfirmationDraft(order)
      };
    }

    const cleanTx = (params.transactionNsu || '').trim();
    const existingOrderForTx = cleanTx
      ? this.store.findOrderCodeByTransaction(COMPANY_TENANT_ID, cleanTx)
      : undefined;
    if (existingOrderForTx && existingOrderForTx !== order.orderCode) {
      return {
        ok: false,
        status: 'verification_mismatch',
        code: 'TRANSACTION_ALREADY_USED',
        message:
          'Transação já utilizada anteriormente; nenhum link avulso ou pagamento repetido pode dar baixa neste pedido.'
      };
    }

    if (!this.config.apiKey || !this.config.handle) {
      return {
        ok: false,
        status: 'disabled',
        code: 'MISSING_SERVER_CREDENTIALS',
        message: 'Credenciais da InfinitePay ausentes no servidor.'
      };
    }

    const linkValid = validateProviderCheckoutUrl(order.checkoutUrl);
    if (!linkValid.valid || order.providerHandle !== this.config.handle) {
      return {
        ok: false,
        status: 'verification_mismatch',
        code: 'INVALID_PROVIDER_LINK',
        message: 'Link do pedido não corresponde ao provedor oficial ou à conta configurada.'
      };
    }

    if (!cleanTx || !params.slug?.trim() || params.slug !== order.checkoutSlug) {
      order.status = 'verification_mismatch';
      this.store.updateOrder(order);
      return {
        ok: false,
        status: 'verification_mismatch',
        code: 'VERIFICATION_MISMATCH',
        message: 'Identificador da fatura (slug) ou transação divergente do pedido.'
      };
    }

    const checkResponse = await this.transport.checkPaymentStatus(
      {
        handle: this.config.handle,
        order_nsu: order.orderCode,
        transaction_nsu: cleanTx,
        slug: params.slug
      },
      this.config.apiKey
    );

    if (checkResponse.paid !== true) {
      order.status = 'pending_verification';
      this.store.updateOrder(order);
      return {
        ok: false,
        status: 'pending_verification',
        code: 'PAYMENT_NOT_CONFIRMED',
        message: 'Pagamento ainda pendente na consulta oficial; saldo permanece pendente.'
      };
    }

    // Cross-check estrito: nenhum link avulso ou divergente pode dar baixa no pedido.
    const orderMatches = checkResponse.order_nsu === order.orderCode;
    const slugMatches = checkResponse.slug === order.checkoutSlug;
    const txMatches = checkResponse.transaction_nsu === cleanTx;
    const handleMatches =
      !checkResponse.accountHandle || checkResponse.accountHandle === this.config.handle;
    const amountMatches =
      Number.isInteger(checkResponse.amount) &&
      Number.isInteger(checkResponse.paid_amount) &&
      checkResponse.amount === order.amountCents &&
      checkResponse.paid_amount === order.amountCents;

    if (!orderMatches || !slugMatches || !txMatches || !handleMatches || !amountMatches) {
      order.status = 'verification_mismatch';
      this.store.updateOrder(order);
      return {
        ok: false,
        status: 'verification_mismatch',
        code: 'VERIFICATION_MISMATCH',
        message:
          'Pedido, fatura (slug), transação, conta ou valor pago divergentes na consulta oficial.'
      };
    }

    order.status = 'confirmed';
    order.confirmedTransactionNsu = cleanTx;
    order.confirmedAt = (params.now || new Date()).toISOString();
    order.effectTriggeredCount += 1;
    order.postPaymentMessageDraft = buildPostPaymentMessageDraft(order);
    order.emailConfirmationDraft = buildEmailConfirmationDraft(order);

    this.store.updateOrder(order);
    this.store.bindConfirmedTransaction(COMPANY_TENANT_ID, cleanTx, order.orderCode);

    return {
      ok: true,
      alreadyConfirmed: false,
      status: 'confirmed',
      orderCode: order.orderCode,
      effectTriggeredCount: order.effectTriggeredCount,
      postPaymentMessageDraft: order.postPaymentMessageDraft,
      emailConfirmationDraft: order.emailConfirmationDraft
    };
  }
}

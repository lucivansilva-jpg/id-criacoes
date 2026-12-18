import { WEBSITE_MODELS } from '../data';
import { WebsiteModel } from '../types';
import { 
  SiteConfig, 
  EditablePricingPlan, 
  EditableHeroContent, 
  AdminUser, 
  LeadSubmission, 
  AUTHORIZED_ADMIN_EMAIL 
} from './adminTypes';

const STORAGE_KEY_CONFIG = 'id_criacoes_site_config';
const STORAGE_KEY_SESSION = 'id_criacoes_admin_session';

export const DEFAULT_PLANS: EditablePricingPlan[] = [
  {
    id: 'site-essencial',
    name: 'Site Essencial / Cartão Digital',
    badge: 'Para Iniciantes',
    popular: false,
    subtitle: 'Presença digital rápida e profissional para autônomos e pequenos prestadores de serviços.',
    targetAudience: 'Ideal para: Autônomos, Profissionais Liberais, MEIs e Prestadores.',
    setupPrice: 'R$ 350',
    setupPeriod: 'pagamento único',
    maintenancePrice: 'Sem mensalidade fixa',
    maintenancePeriod: 'sem mensalidade fixa',
    maintenanceNote: 'Hospedagem padrão inclusa. 1 página em modelo, 1 revisão.',
    domainInfo: 'À parte',
    hostingInfo: 'Padrão Inclusa',
    features: [
      '1 página profissional estruturada em modelo',
      '1 rodada de revisão de conteúdo',
      'Sem mensalidade fixa obrigatória',
      'Hospedagem padrão inclusa (domínio à parte)',
      'Botão de contato direto para o cliente',
      'Carregamento veloz Mobile-First',
      'Certificado de Segurança SSL (HTTPS)'
    ],
    ctaText: 'Quero Site Essencial'
  },
  {
    id: 'landing-page',
    name: 'Landing Page Profissional',
    badge: 'Alta Conversão',
    popular: false,
    subtitle: 'Estrutura one-page focada em apresentar serviços e direcionar contatos para seu atendimento.',
    targetAudience: 'Ideal para: Prestadores, Clínicas, Especialistas e Campanhas.',
    setupPrice: 'R$ 800',
    setupPeriod: 'pagamento único',
    maintenancePrice: 'Sem mensalidade fixa',
    maintenancePeriod: 'sem mensalidade fixa',
    maintenanceNote: 'Hospedagem padrão inclusa. 1 página até 7 blocos, 2 revisões.',
    domainInfo: 'À parte',
    hostingInfo: 'Padrão Inclusa',
    features: [
      '1 página com até 7 blocos estruturados',
      '2 rodadas de revisão de conteúdo',
      'Sem mensalidade fixa obrigatória',
      'Hospedagem padrão inclusa (domínio à parte)',
      'Direcionamento de contatos para atendimento',
      'Carregamento veloz e design responsivo',
      'Certificado de Segurança SSL (HTTPS)'
    ],
    ctaText: 'Escolher Landing Page'
  },
  {
    id: 'catalogo-delivery',
    name: 'Catálogo Digital & Delivery',
    badge: 'Mais Popular ⭐',
    popular: true,
    subtitle: 'Cardápio ou catálogo interativo com pedidos enviados diretamente para o atendimento do seu negócio.',
    targetAudience: 'Ideal para: Restaurantes, Pizzarias, Lanchonetes e Lojas.',
    setupPrice: 'R$ 1.500',
    setupPeriod: 'criação',
    maintenancePrice: 'R$ 150/mês',
    maintenancePeriod: 'manutenção mensal',
    maintenanceNote: 'Até 30 itens iniciais e até 10 atualizações simples/mês sem acúmulo.',
    domainInfo: 'À parte',
    hostingInfo: 'Padrão Inclusa',
    features: [
      'Criação: R$ 1.500 + R$ 150/mês de manutenção',
      'Até 30 itens iniciais com dados e fotos enviados',
      'Até 10 atualizações simples/mês (sem acúmulo)',
      'Sem ERP, controle de estoque ou checkout proprietário',
      'Sem cobrança recorrente automática no cartão',
      'Hospedagem padrão inclusa (domínio à parte)',
      'QR Code para balcão, mesa ou compartilhamento'
    ],
    ctaText: 'Quero Catálogo / Delivery'
  },
  {
    id: 'institucional',
    name: 'Site Institucional Completo',
    badge: 'Sob Proposta',
    popular: false,
    subtitle: 'Presença corporativa sob medida para empresas com escopo técnico e estrutura personalizada.',
    targetAudience: 'Ideal para: Empresas, Consultorias, Escritórios e Indústrias.',
    setupPrice: 'A partir de R$ 3.500',
    setupPeriod: 'somente sob proposta',
    maintenancePrice: 'Sob orçamento',
    maintenancePeriod: 'conforme escopo',
    maintenanceNote: 'Avaliação técnica de escopo. Não vendido pelo valor inicial.',
    domainInfo: 'À parte',
    hostingInfo: 'Padrão Inclusa',
    features: [
      'Estrutura multi-páginas planejada sob medida',
      'Venda exclusivamente por proposta personalizada',
      'Não vendido pelo piso inicial de R$ 3.500',
      'Manutenção e suporte sob orçamento',
      'Hospedagem padrão conforme proposta (domínio à parte)',
      'Escopo validado antes de qualquer contratação'
    ],
    ctaText: 'Solicitar Proposta'
  }
];

export const DEFAULT_HERO: EditableHeroContent = {
  badgeText: 'Criação de sites profissionais',
  headlinePrefix: 'Sites e cardápios digitais',
  headlineHighlight: 'para pequenos negócios',
  subheadline: 'Mostre seus serviços, produtos ou cardápio em um site feito para celular. Seus clientes podem pedir orçamento ou fazer pedidos pelo WhatsApp.',
  whatsappNumber: ''
};

export const INITIAL_LEADS: LeadSubmission[] = [];

export function getStoredConfig(): SiteConfig {
  if (typeof window === 'undefined') {
    return {
      plans: DEFAULT_PLANS,
      models: WEBSITE_MODELS,
      hero: DEFAULT_HERO,
      leads: INITIAL_LEADS,
      metrics: {
        whatsappClicks: 0,
        briefingsSent: 28,
        demoViews: 384
      }
    };
  }

  try {
    const raw = localStorage.getItem(STORAGE_KEY_CONFIG);
    if (raw) {
      const parsed = JSON.parse(raw);
      let currentModels = parsed.models || WEBSITE_MODELS;
      if (Array.isArray(currentModels)) {
        // Filter out explicitly removed default models like rayssa15anos
        currentModels = currentModels.filter((m: WebsiteModel) => !m.demoUrl?.includes('rayssa15anos') && m.title !== 'Rayssa 15 Anos');
        const existingUrls = new Set(currentModels.map((m: WebsiteModel) => m.demoUrl));
        const missingDefaultModels = WEBSITE_MODELS.filter(m => !existingUrls.has(m.demoUrl));
        if (missingDefaultModels.length > 0) {
          currentModels = [...currentModels, ...missingDefaultModels];
        }
      }

      let currentPlans = parsed.plans || DEFAULT_PLANS;
      if (Array.isArray(currentPlans)) {
        // If plans contain old pricing like 'R$ 200 a R$ 400' or missing domainInfo, upgrade to DEFAULT_PLANS
        if (currentPlans[0]?.setupPrice !== 'R$ 350' || !currentPlans[0]?.domainInfo) {
          currentPlans = DEFAULT_PLANS;
        }
      } else {
        currentPlans = DEFAULT_PLANS;
      }

      return {
        plans: currentPlans,
        models: currentModels,
        hero: parsed.hero?.headlineHighlight === 'Web Design Exclusivo que Transforma Visitantes em Clientes Fies'
          ? { ...DEFAULT_HERO, whatsappNumber: '' }
          : parsed.hero || DEFAULT_HERO,
        leads: parsed.leads || INITIAL_LEADS,
        metrics: parsed.metrics || {
          whatsappClicks: 0,
          briefingsSent: 28,
          demoViews: 384
        }
      };
    }
  } catch (err) {
    console.error('Error reading site config from localStorage', err);
  }

  return {
    plans: DEFAULT_PLANS,
    models: WEBSITE_MODELS,
    hero: DEFAULT_HERO,
    leads: INITIAL_LEADS,
    metrics: {
      whatsappClicks: 0,
      briefingsSent: 28,
      demoViews: 384
    }
  };
}

export function saveStoredConfig(config: SiteConfig) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_CONFIG, JSON.stringify(config));
  } catch (err) {
    console.error('Error saving site config to localStorage', err);
  }
}

export function recordLead(lead: Omit<LeadSubmission, 'id' | 'createdAt'>) {
  const config = getStoredConfig();
  const newLead: LeadSubmission = {
    ...lead,
    status: lead.status || 'novo',
    id: 'lead-' + Date.now(),
    createdAt: new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' }) + ' de ' + new Date().toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' })
  };
  config.leads = [newLead, ...config.leads];
  config.metrics.briefingsSent += 1;
  saveStoredConfig(config);
  return config;
}

export function incrementMetric(metric: 'whatsappClicks' | 'demoViews') {
  const config = getStoredConfig();
  if (config.metrics[metric] !== undefined) {
    config.metrics[metric] += 1;
    saveStoredConfig(config);
  }
}

export function getStoredAdminSession(): AdminUser | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SESSION);
    if (raw) {
      const user: AdminUser = JSON.parse(raw);
      if (user.email === AUTHORIZED_ADMIN_EMAIL && user.token) {
        // Enforce 24-hour session expiry
        if (user.authenticatedAt) {
          const authTime = new Date(user.authenticatedAt).getTime();
          const now = Date.now();
          if (now - authTime > 24 * 60 * 60 * 1000) {
            clearAdminSession();
            return null;
          }
        }
        return user;
      } else {
        clearAdminSession();
      }
    }
  } catch {
    clearAdminSession();
    return null;
  }
  return null;
}

export function saveAdminSession(user: AdminUser) {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY_SESSION, JSON.stringify(user));
  } catch (err) {
    console.error('Error saving session', err);
  }
}

export function clearAdminSession() {
  if (typeof window === 'undefined') return;
  try {
    localStorage.removeItem(STORAGE_KEY_SESSION);
  } catch {}
}

import React from 'react';
import { motion } from 'motion/react';
import { 
  Palette, 
  Check, 
  Bot, 
  Sparkles, 
  ArrowLeft,
  Globe,
  Mail,
  MapPin,
  CheckCircle2,
  Layers,
  FileCode,
  PackagePlus,
  HelpCircle
} from 'lucide-react';
import { ThemeConfig } from '../theme';
import { PricingSection } from './PricingSection';
import { EditablePricingPlan } from '../admin/adminTypes';

interface ServicesPageProps {
  activeTheme: ThemeConfig;
  plans: EditablePricingPlan[];
  onSelectPlan: (planName: string, setupPrice: string) => void;
  isAdmin?: boolean;
  inlineEditMode?: boolean;
  onEditPlans?: () => void;
  onNavigateHome: () => void;
}

export function ServicesPage({
  activeTheme,
  plans,
  onSelectPlan,
  isAdmin,
  inlineEditMode,
  onEditPlans,
  onNavigateHome
}: ServicesPageProps) {
  const handleOpenMaia = (serviceName: string) => {
    window.dispatchEvent(
      new CustomEvent('open-global-maia', {
        detail: { service: serviceName }
      })
    );
  };

  return (
    <div className={`pt-24 pb-20 ${activeTheme.pageBg} transition-colors min-h-screen`}>
      {/* Breadcrumb and Back Button */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-4">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <button
            type="button"
            onClick={onNavigateHome}
            className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl ${activeTheme.cardBgSubtle} border ${activeTheme.cardBorder} text-xs font-bold ${activeTheme.textSecondary} hover:${activeTheme.textPrimary} transition-all cursor-pointer`}
          >
            <ArrowLeft size={14} />
            <span>Voltar para a Página Inicial</span>
          </button>

          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={onNavigateHome}
              className={`font-semibold ${activeTheme.textMuted} hover:${activeTheme.textPrimary} transition-colors cursor-pointer`}
            >
              Início
            </button>
            <span className={activeTheme.textMuted}>/</span>
            <span className={`font-bold ${activeTheme.accentText}`}>Serviços & Planos</span>
          </div>
        </div>
      </div>

      {/* Page Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 text-center">
        <span className={`px-4 py-1.5 ${activeTheme.accentPill} rounded-full text-xs font-black uppercase tracking-wider mb-4 inline-block`}>
          Catálogo Oficial de Serviços & Planos
        </span>

        <h1 className={`text-3xl sm:text-5xl md:text-6xl font-black ${activeTheme.textPrimary} tracking-tight max-w-4xl mx-auto leading-tight`}>
          Soluções Completas para Construir e Escalar Sua Presença Digital
        </h1>

        <p className={`text-sm sm:text-base md:text-lg ${activeTheme.textSecondary} max-w-2xl mx-auto mt-4 leading-relaxed`}>
          Tabela comercial oficial da ID Criações: valores transparentes, prazos definidos e escopo rigoroso para impulsionar seu negócio.
        </p>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-20">
        {/* =========================================================================
            CARD 1: CRIAÇÃO DE LOGOMARCA & IDENTIDADE VISUAL
           ========================================================================= */}
        <section id="logomarca" className="scroll-mt-28">
          <div className={`relative rounded-3xl ${activeTheme.cardBg} border-2 ${activeTheme.accentBorder} p-6 sm:p-10 lg:p-12 shadow-2xl overflow-hidden`}>
            {/* Subtle background glow */}
            <div className="absolute top-0 right-0 -mr-20 -mt-20 w-72 h-72 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute bottom-0 left-0 -ml-20 -mb-20 w-72 h-72 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

            <div className="relative z-10 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-8 lg:gap-12">
              <div className="flex-1 space-y-4">
                <div className="flex items-center gap-3">
                  <div className={`w-12 h-12 rounded-2xl ${activeTheme.accentPill} flex items-center justify-center shrink-0 shadow-sm`}>
                    <Palette size={24} className={activeTheme.accentText} />
                  </div>
                  <span className={`px-3.5 py-1 ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-black text-xs uppercase tracking-wider rounded-full shadow-sm`}>
                    BRANDING & DESIGN AVULSO
                  </span>
                </div>

                <h2 className={`text-2xl sm:text-4xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                  Criação de Logomarca & Identidade Visual
                </h2>

                <p className={`text-sm sm:text-base ${activeTheme.textSecondary} leading-relaxed max-w-2xl`}>
                  Desenvolvimento profissional de marca para autônomos e empresas. Entregamos arquivos de alta resolução (PNG transparente e SVG/vetor) com regras claras e sem custos ocultos.
                </p>

                {/* Checklist */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                  {[
                    '1 conceito exclusivo + 2 rodadas de revisão',
                    'Arquivos vetorizados em SVG e PNG alta definição',
                    'Opção de Identidade Básica com paleta e tipografia',
                    'Sem registro de marca no INPI'
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2.5 text-xs sm:text-sm">
                      <div className={`w-5 h-5 rounded-full ${activeTheme.accentPill} flex items-center justify-center shrink-0`}>
                        <Check size={13} className={activeTheme.accentText} />
                      </div>
                      <span className={`font-semibold ${activeTheme.textPrimary}`}>{item}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Action Box with 2 options */}
              <div className="w-full lg:w-96 shrink-0 flex flex-col gap-4 p-6 rounded-2xl bg-black/5 dark:bg-white/5 border border-zinc-200/20 dark:border-zinc-800/40">
                {/* Option 1: Logomarca */}
                <div className="p-4 rounded-xl bg-black/5 dark:bg-white/5 border border-zinc-200/20 dark:border-zinc-800/40 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className={`font-black text-sm ${activeTheme.textPrimary}`}>Logomarca Avulsa</span>
                    <span className={`font-black text-lg ${activeTheme.accentText}`}>R$ 249</span>
                  </div>
                  <p className={`text-[11px] ${activeTheme.textMuted}`}>
                    1 conceito, 2 revisões, PNG/SVG alta definição, sem registro.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenMaia('Criação de Logomarca')}
                    className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} hover:border-current flex items-center justify-center gap-1.5 cursor-pointer`}
                  >
                    <Bot size={14} />
                    <span>Contratar Logomarca</span>
                  </button>
                </div>

                {/* Option 2: Identidade Básica */}
                <div className="p-4 rounded-xl bg-black/5 dark:bg-white/5 border border-zinc-200/20 dark:border-zinc-800/40 space-y-2">
                  <div className="flex items-baseline justify-between">
                    <span className={`font-black text-sm ${activeTheme.textPrimary}`}>Identidade Básica</span>
                    <span className={`font-black text-lg ${activeTheme.accentText}`}>R$ 449</span>
                  </div>
                  <p className={`text-[11px] ${activeTheme.textMuted}`}>
                    Logo + paleta de cores + tipografia oficial + guia curto.
                  </p>
                  <button
                    type="button"
                    onClick={() => handleOpenMaia('Identidade Visual Básica')}
                    className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} flex items-center justify-center gap-1.5 cursor-pointer`}
                  >
                    <Bot size={14} />
                    <span>Contratar Identidade Básica</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* =========================================================================
            SEÇÃO DE ARTES PARA REDES SOCIAIS & COMBOS AVULSOS
           ========================================================================= */}
        <section id="social-media" className="scroll-mt-28">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className={`px-3.5 py-1 ${activeTheme.accentPill} rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-block`}>
              ARTES PARA REDES SOCIAIS
            </span>
            <h2 className={`text-2xl sm:text-4xl md:text-5xl font-black ${activeTheme.textPrimary} tracking-tight mb-3`}>
              Planos de artes para redes sociais
            </h2>
            <p className={`text-sm sm:text-base ${activeTheme.textSecondary}`}>
              Criamos artes para feed, stories e carrosséis. Apenas criação visual; não inclui postagem nem gerenciamento de redes sociais.
            </p>
          </div>

          {/* 3 Cards Lado a Lado */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8 items-stretch">
            {/* 1. ARTE ESTÁTICA AVULSA */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3 }}
              className={`flex flex-col justify-between rounded-3xl p-7 ${activeTheme.cardBg} border ${activeTheme.cardBorder} hover:${activeTheme.accentBorder} transition-all duration-300 shadow-lg`}
            >
              <div>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTheme.accentText} block mb-1`}>
                  Demanda Pontual
                </span>
                <h3 className={`text-2xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                  Arte Estática Avulsa
                </h3>

                {/* Price */}
                <div className="my-5 p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-zinc-200/20 dark:border-zinc-800/40">
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-3xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                      R$ 49
                    </span>
                    <span className={`text-xs font-bold ${activeTheme.textMuted}`}>/ peça</span>
                  </div>
                  <span className={`text-[11px] ${activeTheme.textSecondary} block mt-1`}>
                    1 formato por peça (Feed ou Stories)
                  </span>
                </div>

                {/* Checklist */}
                <div className="space-y-3 mb-6">
                  <span className={`text-xs font-bold uppercase tracking-wider ${activeTheme.textPrimary} block mb-1`}>
                    O que está incluso:
                  </span>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textSecondary}>
                      1 arte personalizada para aviso, promoção ou serviço.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textSecondary}>
                      Alta resolução pronta para postagem.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textSecondary}>
                      Apenas criação; não inclui publicação ou gestão.
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleOpenMaia('Arte Estática Avulsa')}
                className={`w-full py-4 px-4 rounded-2xl font-black text-xs sm:text-sm ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} hover:border-current transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98`}
              >
                <Bot size={16} />
                <span>Pedir Arte Avulsa</span>
              </button>
            </motion.div>

            {/* 2. PACOTE COM 4 ARTES */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: 0.1 }}
              className={`flex flex-col justify-between rounded-3xl p-7 ${activeTheme.cardBg} border ${activeTheme.cardBorder} hover:${activeTheme.accentBorder} transition-all duration-300 shadow-lg`}
            >
              <div>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTheme.accentText} block mb-1`}>
                  Lote Promocional
                </span>
                <h3 className={`text-2xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                  Pacote com 4 Artes
                </h3>

                {/* Price */}
                <div className="my-5 p-4 rounded-2xl bg-black/5 dark:bg-white/5 border border-zinc-200/20 dark:border-zinc-800/40">
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-3xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                      R$ 149
                    </span>
                    <span className={`text-xs font-bold ${activeTheme.textMuted}`}>/ pacote</span>
                  </div>
                  <span className={`text-[11px] ${activeTheme.textSecondary} block mt-1`}>
                    1 formato por peça • 1 revisão agrupada
                  </span>
                </div>

                {/* Checklist */}
                <div className="space-y-3 mb-6">
                  <span className={`text-xs font-bold uppercase tracking-wider ${activeTheme.textPrimary} block mb-1`}>
                    O que está incluso:
                  </span>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textPrimary}>
                      4 artes estáticas em alta definição.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textSecondary}>
                      1 rodada de revisão agrupada para o pacote.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textSecondary}>
                      Apenas criação visual; sem gestão de perfis.
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleOpenMaia('Pacote com 4 Artes')}
                className={`w-full py-4 px-4 rounded-2xl font-black text-xs sm:text-sm ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} hover:border-current transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98`}
              >
                <Bot size={16} />
                <span>Escolher Pacote 4 Artes</span>
              </button>
            </motion.div>

            {/* 3. COMBO COMECE ONLINE (DESTACADO) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.3, delay: 0.2 }}
              className={`relative flex flex-col justify-between rounded-3xl p-7 ${activeTheme.cardBg} border-2 ${activeTheme.accentBorder} ${activeTheme.accentShadow} transition-all duration-300 shadow-2xl md:-translate-y-3`}
            >
              {/* Badge Mais Popular */}
              <div className="absolute -top-4 left-1/2 -translate-x-1/2">
                <span className={`px-4 py-1.5 ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-black text-xs uppercase tracking-wider rounded-full shadow-lg flex items-center gap-1.5`}>
                  <Sparkles size={14} />
                  Melhor Escolha ⭐
                </span>
              </div>

              <div>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${activeTheme.accentText} block mb-1 mt-1`}>
                  Combo Completo Inicial
                </span>
                <h3 className={`text-2xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                  Combo Comece Online
                </h3>

                {/* Price */}
                <div className={`my-5 p-4 rounded-2xl ${activeTheme.accentPill} border border-current/20`}>
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-3xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                      R$ 699
                    </span>
                    <span className={`text-xs font-bold ${activeTheme.textMuted}`}>/ valor único</span>
                  </div>
                  <span className={`text-[11px] font-bold ${activeTheme.accentText} block mt-1`}>
                    Avulsos: R$ 748. Combo: R$ 699. Economize R$ 49.
                  </span>
                </div>

                {/* Checklist */}
                <div className="space-y-3 mb-6">
                  <span className={`text-xs font-bold uppercase tracking-wider ${activeTheme.textPrimary} block mb-1`}>
                    O que está incluso:
                  </span>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm font-semibold">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textPrimary}>
                      <strong>Site Essencial</strong> com hospedagem inclusa.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textSecondary}>
                      <strong>Criação de Logomarca</strong> em PNG/SVG alta definição.
                    </span>
                  </div>
                  <div className="flex items-start gap-2.5 text-xs sm:text-sm">
                    <CheckCircle2 size={16} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                    <span className={activeTheme.textSecondary}>
                      <strong>4 Artes Estáticas</strong> para redes sociais (sem domínio incluso).
                    </span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => handleOpenMaia('Combo Comece Online')}
                className={`w-full py-4 px-4 rounded-2xl font-black text-xs sm:text-sm ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} ${activeTheme.accentShadow} transition-all flex items-center justify-center gap-2 cursor-pointer active:scale-98 shadow-xl`}
              >
                <Bot size={16} />
                <span>Quero Combo Comece Online</span>
              </button>
            </motion.div>
          </div>
        </section>

        {/* =========================================================================
            SEÇÃO OFICIAL DE PLANOS DE DESENVOLVIMENTO DE SITES & LANDING PAGES
           ========================================================================= */}
        <section id="planos-sites" className="scroll-mt-28">
          <div className="text-center max-w-3xl mx-auto mb-10">
            <span className={`px-3.5 py-1 ${activeTheme.accentPill} rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-block`}>
              DESENVOLVIMENTO WEB & HOSPEDAGEM
            </span>
            <h2 className={`text-2xl sm:text-4xl md:text-5xl font-black ${activeTheme.textPrimary} tracking-tight mb-3`}>
              Planos de Criação de Sites Profissionais
            </h2>
            <p className={`text-sm sm:text-base ${activeTheme.textSecondary}`}>
              Criação rápida com valor transparente, hospedagem padrão inclusa e domínio próprio à parte.
            </p>
          </div>

          <PricingSection
            plans={plans}
            onSelectPlan={onSelectPlan}
            activeTheme={activeTheme}
            isAdmin={isAdmin}
            inlineEditMode={inlineEditMode}
            onEditPlans={onEditPlans}
          />
        </section>

        {/* =========================================================================
            OUTROS SERVIÇOS DIGITAIS E ADICIONAIS NA MAIA
           ========================================================================= */}
        <section id="outros-servicos" className="scroll-mt-28">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <span className={`px-3.5 py-1 ${activeTheme.accentPill} rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-block`}>
              SOLUÇÕES COMPLEMENTARES
            </span>
            <h2 className={`text-2xl sm:text-4xl font-black ${activeTheme.textPrimary} tracking-tight mb-2`}>
              Serviços Avulsos & Adicionais Transparentes
            </h2>
            <p className={`text-xs sm:text-sm ${activeTheme.textSecondary}`}>
              Todos os preços oficiais aprovados pela ID Criações, sem surpresas no atendimento.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 sm:gap-8">
            {/* Convite Interativo */}
            <div className={`p-7 rounded-3xl ${activeTheme.cardBg} border ${activeTheme.cardBorder} flex flex-col justify-between shadow-sm hover:shadow-lg transition-all`}>
              <div>
                <div className={`w-11 h-11 rounded-2xl ${activeTheme.accentPill} flex items-center justify-center mb-4`}>
                  <Mail size={22} className={activeTheme.accentText} />
                </div>
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className={`text-lg font-black ${activeTheme.textPrimary}`}>
                    Convite Interativo Digital
                  </h3>
                  <span className={`font-black text-sm ${activeTheme.accentText}`}>R$ 99</span>
                </div>
                <p className={`text-xs sm:text-sm ${activeTheme.textSecondary} leading-relaxed mb-4`}>
                  1 evento, 1 revisão, botões para localização e confirmação de presença (RSVP) se suportados pelo modelo, sem painel administrativo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenMaia('Convite Interativo Digital')}
                className={`w-full py-3 rounded-xl font-bold text-xs ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} hover:border-current transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
              >
                <Bot size={14} />
                <span>Pedir Convite Interativo</span>
              </button>
            </div>

            {/* Perfil da Empresa no Google */}
            <div className={`p-7 rounded-3xl ${activeTheme.cardBg} border ${activeTheme.cardBorder} flex flex-col justify-between shadow-sm hover:shadow-lg transition-all`}>
              <div>
                <div className={`w-11 h-11 rounded-2xl ${activeTheme.accentPill} flex items-center justify-center mb-4`}>
                  <MapPin size={22} className={activeTheme.accentText} />
                </div>
                <div className="flex items-baseline justify-between mb-2">
                  <h3 className={`text-lg font-black ${activeTheme.textPrimary}`}>
                    Perfil da Empresa no Google
                  </h3>
                  <span className={`font-black text-sm ${activeTheme.accentText}`}>R$ 249</span>
                </div>
                <p className={`text-xs sm:text-sm ${activeTheme.textSecondary} leading-relaxed mb-4`}>
                  1 unidade elegível. Verificação depende do Google e do titular; sem garantia de aprovação/ranking, sem solicitação de senhas pessoais.
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleOpenMaia('Perfil da Empresa no Google')}
                className={`w-full py-3 rounded-xl font-bold text-xs ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} hover:border-current transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
              >
                <Bot size={14} />
                <span>Configurar Perfil Google</span>
              </button>
            </div>

            {/* Adicionais na Maia */}
            <div className={`p-7 rounded-3xl ${activeTheme.cardBg} border ${activeTheme.cardBorder} flex flex-col justify-between shadow-sm hover:shadow-lg transition-all`}>
              <div>
                <div className={`w-11 h-11 rounded-2xl ${activeTheme.accentPill} flex items-center justify-center mb-4`}>
                  <PackagePlus size={22} className={activeTheme.accentText} />
                </div>
                <h3 className={`text-lg font-black ${activeTheme.textPrimary} mb-2`}>
                  Adicionais na Maia
                </h3>
                <ul className={`text-xs ${activeTheme.textSecondary} space-y-1.5 mb-4`}>
                  <li className="flex justify-between">
                    <span>• Página simples extra:</span>
                    <strong className={activeTheme.textPrimary}>R$ 149</strong>
                  </li>
                  <li className="flex justify-between">
                    <span>• Lote 10 produtos (dados/fotos):</span>
                    <strong className={activeTheme.textPrimary}>R$ 99</strong>
                  </li>
                  <li className="flex justify-between">
                    <span>• Config. 1 caixa de e-mail:</span>
                    <strong className={activeTheme.textPrimary}>R$ 79</strong>
                  </li>
                  <li className="flex justify-between">
                    <span>• Manutenção avulsa até 1h:</span>
                    <strong className={activeTheme.textPrimary}>R$ 89</strong>
                  </li>
                </ul>
              </div>
              <button
                type="button"
                onClick={() => handleOpenMaia('Serviços Adicionais')}
                className={`w-full py-3 rounded-xl font-bold text-xs ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} hover:border-current transition-all flex items-center justify-center gap-1.5 cursor-pointer`}
              >
                <Bot size={14} />
                <span>Consultar Adicionais com a Maia</span>
              </button>
            </div>
          </div>
        </section>

        {/* =========================================================================
            BOTTOM CALL TO ACTION
           ========================================================================= */}
        <section className="pt-4">
          <div className={`p-8 sm:p-12 rounded-3xl ${activeTheme.cardBg} border ${activeTheme.accentBorder} text-center relative overflow-hidden shadow-2xl`}>
            <div className="relative z-10 space-y-4">
              <span className={`px-3.5 py-1 ${activeTheme.accentPill} rounded-full text-xs font-bold uppercase tracking-wider inline-block`}>
                Atendimento Oficial ID Criações
              </span>
              <h3 className={`text-2xl sm:text-3xl font-black ${activeTheme.textPrimary} tracking-tight`}>
                Dúvidas sobre o escopo ideal para sua empresa?
              </h3>
              <p className={`text-xs sm:text-sm ${activeTheme.textSecondary} max-w-xl mx-auto`}>
                Fale agora com a Maia dentro do site ou envie seus dados pelo briefing para receber atendimento pelo e-mail institucional <strong>idcriacoes7@gmail.com</strong>.
              </p>
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => handleOpenMaia('Consultoria Geral / Orçamento')}
                  className={`inline-flex items-center gap-2.5 px-8 py-4 ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-black rounded-2xl shadow-xl transition-all cursor-pointer active:scale-95`}
                >
                  <Bot size={18} />
                  <span>Falar com a Maia Agora</span>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Layers, Rocket, CheckCircle2, Zap, Clock, ArrowRight } from 'lucide-react';
import { ThemeConfig } from '../theme';

export function HowItWorksSection({ activeTheme }: { activeTheme: ThemeConfig }) {
  const [activeTab, setActiveTab] = useState(0);

  const steps = [
    {
      step: '01',
      title: 'Escolha ou Briefing',
      subtitle: 'Definição Estratégica',
      prazo: 'Imediato',
      description: 'Selecione um modelo pronto da nossa vitrine ou utilize nossa Consultora de IA para definir a estrutura perfeita para o seu nicho de atuação.',
      details: [
        'Análise do perfil e público-alvo',
        'Seleção de identidade visual e cores',
        'Definição de chamadas para ação (CTA)'
      ],
      icon: Layers
    },
    {
      step: '02',
      title: 'Personalização Express',
      subtitle: 'Design & Configuração',
      prazo: 'Conforme plano',
      description: 'Nossa equipe adapta as cores, logo, fotos, textos institucionais e configura o botão de contato para o WhatsApp ou canal do seu negócio.',
      details: [
        'Inserção de logotipo e identidade da marca',
        'Organização de textos comerciais claros',
        'Configuração do botão de contato para o seu negócio'
      ],
      icon: Zap
    },
    {
      step: '03',
      title: 'Validação & Publicação',
      subtitle: 'Publicação na Web',
      prazo: 'Após aprovação',
      description: 'Você confere a prévia do site no celular e no computador. Após sua validação, conectamos seu domínio próprio (quando contratado à parte) e publicamos.',
      details: [
        'Conferência em dispositivos móveis e desktop',
        'Apontamento de domínio próprio à parte (ex: .com.br)',
        'Certificado SSL padrão (HTTPS)'
      ],
      icon: Rocket
    },
    {
      step: '04',
      title: 'Manutenção & Atualizações',
      subtitle: 'Nos Planos Aplicáveis',
      prazo: 'Mensal ou avulso',
      description: 'Nos planos com manutenção mensal (como Catálogo & Delivery), inclui hospedagem padrão e até 10 atualizações simples/mês sem acúmulo. Nos planos avulsos, atualizações podem ser contratadas à parte.',
      details: [
        'Atualizações simples dentro do limite mensal contratado',
        'Hospedagem padrão inclusa conforme o plano',
        'Atendimento online ID Criações via Maia e idcriacoes7@gmail.com'
      ],
      icon: CheckCircle2
    }
  ];

  const currentStep = steps[activeTab];
  const IconComponent = currentStep.icon;

  return (
    <section id="processo" className={`py-24 scroll-mt-28 ${activeTheme.sectionBg} relative overflow-hidden transition-colors`}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-3xl mx-auto mb-14">
          <span className={`px-3.5 py-1 ${activeTheme.accentPill} rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-block`}>
            Passo a Passo Descomplicado
          </span>
          <h2 className={`text-3xl md:text-5xl font-black ${activeTheme.textPrimary} tracking-tight mb-4`}>
            Como funciona o processo de entrega rápida?
          </h2>
          <p className={`text-sm sm:text-base ${activeTheme.textSecondary}`}>
            Sem reuniões demoradas ou meses de espera. Navegue pelas abas abaixo e conheça nossa metodologia.
          </p>
        </div>

        {/* Horizontal Tabs Header */}
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3 mb-10">
          {steps.map((item, idx) => {
            const isActive = activeTab === idx;
            return (
              <button
                key={idx}
                type="button"
                onClick={() => setActiveTab(idx)}
                className={`px-5 py-3 rounded-2xl text-xs sm:text-sm font-extrabold transition-all cursor-pointer flex items-center gap-2.5 ${
                  isActive
                    ? `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} ${activeTheme.accentShadow} scale-105`
                    : `${activeTheme.cardBg} border ${activeTheme.cardBorder} ${activeTheme.textMuted} hover:${activeTheme.textPrimary} hover:border-current`
                }`}
              >
                <span className={`w-6 h-6 rounded-lg ${isActive ? (activeTheme.isLight ? 'bg-white/20' : 'bg-black/20') : activeTheme.accentPill} flex items-center justify-center text-[11px] font-mono`}>
                  {item.step}
                </span>
                <span>{item.title}</span>
              </button>
            );
          })}
        </div>

        {/* Horizontal Tab Content Card */}
        <AnimatePresence mode="wait">
          <motion.div
            key={activeTab}
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -15 }}
            transition={{ duration: 0.3 }}
            className={`${activeTheme.cardBg} border ${activeTheme.cardBorder} ${activeTheme.cardHoverShadow} rounded-[36px] p-8 sm:p-12 relative overflow-hidden`}
          >
            <div className="absolute top-0 right-0 w-64 h-64 ${activeTheme.accentGlow} opacity-15 blur-3xl pointer-events-none" />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-7 space-y-6">
                <div className="flex items-center gap-3">
                  <div className={`w-14 h-14 rounded-2xl ${activeTheme.accentPill} flex items-center justify-center`}>
                    <IconComponent size={30} className={activeTheme.accentText} />
                  </div>
                  <div>
                    <span className={`text-xs font-bold uppercase tracking-wider ${activeTheme.accentText} block`}>
                      {currentStep.subtitle}
                    </span>
                    <span className={`inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-0.5 rounded-md ${activeTheme.accentPill} mt-1`}>
                      <Clock size={12} />
                      Prazo: {currentStep.prazo}
                    </span>
                  </div>
                </div>

                <h3 className={`text-2xl sm:text-3xl font-black ${activeTheme.textPrimary}`}>
                  Passo {currentStep.step}: {currentStep.title}
                </h3>

                <p className={`text-sm sm:text-base ${activeTheme.textSecondary} leading-relaxed`}>
                  {currentStep.description}
                </p>

                <div className="space-y-2.5 pt-2">
                  <span className={`text-xs font-bold uppercase tracking-wider ${activeTheme.textPrimary} block`}>
                    O que é realizado nesta etapa:
                  </span>
                  {currentStep.details.map((detail, dIdx) => (
                    <div key={dIdx} className="flex items-center gap-2.5 text-xs sm:text-sm">
                      <div className={`w-5 h-5 rounded-full ${activeTheme.accentPill} flex items-center justify-center shrink-0`}>
                        <ArrowRight size={12} className={activeTheme.accentText} />
                      </div>
                      <span className={activeTheme.textSecondary}>{detail}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Right side graphic indicator */}
              <div className="lg:col-span-5 flex flex-col items-center justify-center p-8 rounded-3xl bg-zinc-900/5 dark:bg-zinc-800/30 border border-zinc-200/50 dark:border-zinc-800/50 text-center">
                <span className={`text-6xl sm:text-7xl font-black font-mono ${activeTheme.accentText} mb-2`}>
                  {currentStep.step}
                </span>
                <span className={`text-sm font-bold ${activeTheme.textPrimary}`}>
                  ID Criações • Fluxo Transparente
                </span>
                <span className={`text-xs ${activeTheme.textMuted} mt-1`}>
                  Escopo, prazos e revisões alinhados antes do início.
                </span>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

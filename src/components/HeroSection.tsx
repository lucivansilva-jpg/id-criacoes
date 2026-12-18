import { motion } from 'motion/react';
import {
  Zap,
  ArrowRight,
  Sparkles,
  Edit,
  Globe,
  ShoppingBag,
  ExternalLink,
  Bot,
  Check
} from 'lucide-react';
import { ThemeConfig } from '../theme';
import { SiteConfig } from '../admin/adminTypes';

export function HeroSection({
  siteConfig,
  activeTheme,
  adminUser,
  inlineEditMode,
  onOpenHeroEdit,
  scrollToSection
}: {
  siteConfig: SiteConfig;
  activeTheme: ThemeConfig;
  adminUser: boolean;
  inlineEditMode: boolean;
  onOpenHeroEdit: () => void;
  scrollToSection: (id: string) => void;
}) {
  const openMaiaWithService = (service: string) => {
    window.dispatchEvent(new CustomEvent('open-global-maia', { detail: { service } }));
  };

  return (
    <section id="hero" className={`relative pt-32 sm:pt-36 md:pt-40 pb-14 sm:pb-20 overflow-hidden scroll-mt-28 ${activeTheme.sectionBg}`}>
      {/* Abstract Tech Grid & Particle Texture Pattern */}
      <div className="absolute inset-0 opacity-[0.07] dark:opacity-[0.12] pointer-events-none -z-10 bg-[radial-gradient(#00f2fe_1px,transparent_1px)] [background-size:24px_24px]" />
      <div className="absolute inset-0 opacity-[0.03] dark:opacity-[0.06] pointer-events-none -z-10 bg-[linear-gradient(to_right,#80808012_1px,transparent_1px),linear-gradient(to_bottom,#80808012_1px,transparent_1px)] [background-size:48px_48px]" />

      {/* Background Glow */}
      <div className={`absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-5xl h-[520px] ${activeTheme.heroGlow} blur-[130px] rounded-full pointer-events-none -z-10`} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
        >
          {/* Inline Edit Floating Control for Hero */}
          {adminUser && inlineEditMode && (
            <div className="mb-4">
              <button
                type="button"
                onClick={onOpenHeroEdit}
                className={`inline-flex items-center gap-1.5 px-3 py-1 ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} text-xs font-bold rounded-full ${activeTheme.accentShadow} transition-all cursor-pointer`}
              >
                <Edit size={13} />
                <span>Editar Textos da Hero (Admin)</span>
              </button>
            </div>
          )}

          {/* Pill Badge */}
          <span className={`inline-flex items-center gap-2 px-4 py-1.5 ${activeTheme.accentPill} rounded-full text-xs sm:text-sm font-bold mb-5 sm:mb-6 shadow-xs`}>
            <Zap size={15} className="fill-current text-current" />
            <span>{siteConfig.hero.badgeText}</span>
          </span>

          {/* Main Headline with Dynamic Gradient */}
          <h1 className="text-3xl sm:text-5xl md:text-6xl font-black tracking-tight mb-4 sm:mb-6 leading-[1.15] sm:leading-[1.1] max-w-5xl mx-auto">
            <span className={`bg-clip-text text-transparent ${activeTheme.isLight ? 'bg-gradient-to-r from-slate-950 via-slate-800 to-slate-700' : 'bg-gradient-to-r from-white via-zinc-100 to-zinc-300'}`}>
              {siteConfig.hero.headlinePrefix}
            </span>{" "}
            <span className="relative inline-block">
              <span className={`bg-clip-text text-transparent bg-gradient-to-r ${activeTheme.heroGradient} drop-shadow-[0_0_30px_rgba(0,0,0,0.1)] filter`}>
                {siteConfig.hero.headlineHighlight}
              </span>
              <span className={`absolute -inset-1 ${activeTheme.heroGlow} blur-2xl rounded-full animate-pulse -z-10 pointer-events-none`} />
            </span>
          </h1>

          {/* Subheadline */}
          <p className={`max-w-2xl sm:max-w-3xl mx-auto text-sm sm:text-base md:text-lg ${activeTheme.textSecondary} mb-8 sm:mb-10 leading-relaxed font-normal`}>
            {siteConfig.hero.subheadline}
          </p>

          {/* Two Main Responsive Paths right in the first block */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-6xl mx-auto text-left mb-8">
            {/* Path 1: Quero um site (Site Essencial) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.1 }}
              className={`p-5 sm:p-7 rounded-3xl ${activeTheme.cardBg} border ${activeTheme.cardBorder} ${activeTheme.cardHoverBorder} ${activeTheme.cardHoverShadow} flex flex-col justify-between transition-all`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${activeTheme.accentPill}`}>
                    <Globe size={13} />
                    <span>Quero um site</span>
                  </span>
                  <span className={`text-xs font-bold ${activeTheme.textMuted}`}>
                    Site Essencial • Pagamento único
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-3">
                  <h2 className={`text-xl sm:text-2xl font-black ${activeTheme.textPrimary}`}>
                    Site Essencial
                  </h2>
                  <div className="flex items-baseline gap-1.5">
                    <span className={`text-2xl sm:text-3xl font-black ${activeTheme.accentText}`}>R$ 350</span>
                    <span className={`text-xs font-semibold ${activeTheme.textMuted}`}>único</span>
                  </div>
                </div>

                <p className={`text-xs sm:text-sm ${activeTheme.textSecondary} leading-relaxed mb-4`}>
                  Para apresentar seu negócio: 1 página em modelo pronto, 1 revisão, hospedagem padrão inclusa e domínio à parte. Sem mensalidade fixa. Seu orçamento com a ID Criações acontece aqui pelo site com a Maia.
                </p>

                <ul className={`space-y-1.5 text-xs ${activeTheme.textSecondary} mb-5`}>
                  <li className="flex items-center gap-2">
                    <Check size={14} className={`${activeTheme.accentText} shrink-0`} />
                    <span>1 página em modelo responsivo · 1 revisão inclusa</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className={`${activeTheme.accentText} shrink-0`} />
                    <span>Domínio próprio à parte · atendimento do seu cliente no seu canal</span>
                  </li>
                </ul>

                {/* Demo Thumbnail - clearly labeled as MODELO */}
                <a
                  href="https://lumina-solar-01.netlify.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block relative aspect-[16/8] rounded-2xl overflow-hidden bg-zinc-900 border ${activeTheme.cardBorder} mb-5 group`}
                >
                  <img
                    src="https://image.thum.io/get/width/900/crop/500/https://lumina-solar-01.netlify.app"
                    alt="Modelo demonstrativo Lumina Solar (Energia Solar)"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex items-end justify-between p-4">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded bg-cyan-500/90 text-zinc-950 text-[10px] font-black uppercase tracking-wider mb-1">
                        Modelo demonstrativo
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Lumina Solar · Exemplo visual de site
                      </p>
                    </div>
                    <ExternalLink size={16} className="text-white/90 shrink-0" />
                  </div>
                </a>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href="https://lumina-solar-01.netlify.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 py-3 px-4 rounded-2xl ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryBorder} border ${activeTheme.btnSecondaryText} hover:border-current font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all text-center`}
                >
                  <ExternalLink size={15} />
                  <span>Ver demonstração</span>
                </a>
                <button
                  type="button"
                  onClick={() => openMaiaWithService('Site Essencial / Cartão Digital')}
                  className={`flex-1 py-3 px-4 rounded-2xl ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-black text-xs sm:text-sm flex items-center justify-center gap-2 ${activeTheme.accentShadow} transition-all active:scale-95 cursor-pointer`}
                >
                  <Bot size={16} />
                  <span>Falar com a Maia</span>
                </button>
              </div>
            </motion.div>

            {/* Path 2: Quero vender por catálogo (Catálogo Digital & Delivery) */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, delay: 0.2 }}
              className={`p-5 sm:p-7 rounded-3xl ${activeTheme.cardBg} border-2 ${activeTheme.accentBorder} ${activeTheme.accentShadow} flex flex-col justify-between transition-all`}
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-4 flex-wrap">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'}`}>
                    <ShoppingBag size={13} />
                    <span>Quero vender por catálogo</span>
                  </span>
                  <span className={`text-xs font-bold ${activeTheme.accentText}`}>
                    Catálogo Digital & Delivery
                  </span>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-1 mb-3">
                  <h2 className={`text-xl sm:text-2xl font-black ${activeTheme.textPrimary}`}>
                    Catálogo & Delivery
                  </h2>
                  <div className="text-left sm:text-right">
                    <span className={`text-xl sm:text-2xl font-black ${activeTheme.accentText}`}>R$ 1.500</span>
                    <span className={`text-xs font-bold ${activeTheme.textPrimary}`}> criação + </span>
                    <span className={`text-sm sm:text-base font-black ${activeTheme.accentText}`}>R$ 150/mês</span>
                    <span className={`block text-[11px] font-medium ${activeTheme.textMuted}`}>manutenção mensal</span>
                  </div>
                </div>

                <p className={`text-xs sm:text-sm ${activeTheme.textSecondary} leading-relaxed mb-4`}>
                  Cadastro inicial de até 30 itens. A mensalidade cobre hospedagem padrão e até 10 atualizações simples feitas pela ID Criações por mês, sem acúmulo. Seu cliente final escolhe os itens para pedir no WhatsApp do seu estabelecimento; você contrata com a ID via Maia.
                </p>

                <ul className={`space-y-1.5 text-xs ${activeTheme.textSecondary} mb-5`}>
                  <li className="flex items-center gap-2">
                    <Check size={14} className={`${activeTheme.accentText} shrink-0`} />
                    <span>Sem ERP, estoque ou checkout proprietário · domínio à parte</span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} className={`${activeTheme.accentText} shrink-0`} />
                    <span>Pedido do cliente final enviado para o WhatsApp do seu estabelecimento</span>
                  </li>
                </ul>

                {/* Demo Thumbnail - clearly labeled as MODELO */}
                <a
                  href="https://bellapizza01.netlify.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`block relative aspect-[16/8] rounded-2xl overflow-hidden bg-zinc-900 border ${activeTheme.cardBorder} mb-5 group`}
                >
                  <img
                    src="https://image.thum.io/get/width/900/crop/500/https://bellapizza01.netlify.app"
                    alt="Modelo demonstrativo Bella Pizza (Pizzaria e Delivery)"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    loading="lazy"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/25 to-transparent flex items-end justify-between p-4">
                    <div>
                      <span className="inline-block px-2 py-0.5 rounded bg-amber-400 text-zinc-950 text-[10px] font-black uppercase tracking-wider mb-1">
                        Modelo demonstrativo
                      </span>
                      <p className="text-xs sm:text-sm font-bold text-white">
                        Bella Pizza · Exemplo visual de cardápio
                      </p>
                    </div>
                    <ExternalLink size={16} className="text-white/90 shrink-0" />
                  </div>
                </a>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <a
                  href="https://bellapizza01.netlify.app/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className={`flex-1 py-3 px-4 rounded-2xl ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryBorder} border ${activeTheme.btnSecondaryText} hover:border-current font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition-all text-center`}
                >
                  <ExternalLink size={15} />
                  <span>Ver demonstração</span>
                </a>
                <button
                  type="button"
                  onClick={() => openMaiaWithService('Catálogo Digital & Delivery')}
                  className={`flex-1 py-3 px-4 rounded-2xl ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-black text-xs sm:text-sm flex items-center justify-center gap-2 ${activeTheme.accentShadow} transition-all active:scale-95 cursor-pointer`}
                >
                  <Bot size={16} />
                  <span>Falar com a Maia</span>
                </button>
              </div>
            </motion.div>
          </div>

          {/* Secondary Navigation Links */}
          <div className="flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm">
            <button
              type="button"
              onClick={() => scrollToSection('vitrine')}
              className={`inline-flex items-center gap-1.5 font-bold ${activeTheme.textSecondary} hover:${activeTheme.accentText} transition-colors cursor-pointer`}
            >
              <span>Ver todos os modelos</span>
              <ArrowRight size={15} />
            </button>
            <span className={activeTheme.textMuted}>•</span>
            <a href="/cardapio-digital/" className={`font-bold underline underline-offset-4 ${activeTheme.accentText}`}>
              Página do cardápio digital
            </a>
            <span className={activeTheme.textMuted}>•</span>
            <a href="/servicos.html" className={`font-bold underline underline-offset-4 ${activeTheme.textSecondary} hover:${activeTheme.accentText}`}>
              Tabela completa de serviços e combos
            </a>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

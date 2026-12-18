import { useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronDown, Bot } from 'lucide-react';
import { ThemeConfig } from '../theme';

export function FAQSection({ activeTheme }: { activeTheme: ThemeConfig }) {
  const [openIdx, setOpenIdx] = useState<number | null>(0);

  const faqs = [
    {
      q: 'Quanto tempo leva para o meu site ficar pronto e publicado?',
      a: 'O prazo é alinhado na proposta com a Maia conforme a fila de produção e após o envio completo de textos, logo e fotos. Projetos mais simples têm entrega ágil, enquanto catálogos e institucionais seguem o cronograma definido antes da contratação.'
    },
    {
      q: 'Como funciona o pagamento único e a manutenção?',
      a: 'Nos planos Site Essencial (R$ 350) e Landing Page (R$ 800), o pagamento é único e não há mensalidade fixa obrigatória, com hospedagem padrão inclusa. No Catálogo Digital & Delivery (R$ 1.500 de criação + R$ 150/mês), a manutenção mensal cobre hospedagem padrão e até 10 atualizações simples/mês sem acúmulo. No Institucional (a partir de R$ 3.500), o valor e a manutenção são definidos somente sob proposta.'
    },
    {
      q: 'Eu preciso ter um domínio próprio (ex: www.minhaempresa.com.br)?',
      a: 'O domínio próprio é opcional e sempre contratado/renovado à parte pelo titular. Quando você possui um domínio, realizamos a configuração técnica de DNS para apontar para a hospedagem padrão.'
    },
    {
      q: 'O site funciona em celulares e encaminha pedidos ao WhatsApp do meu negócio?',
      a: 'Sim. Todos os sites seguem layout responsivo Mobile-First e podem incluir botão de contato ou envio de itens selecionados para o WhatsApp do próprio estabelecimento. Já o orçamento e atendimento comercial com a ID Criações acontecem exclusivamente com a Maia aqui no site.'
    }
  ];

  return (
    <section id="faq" className={`py-24 scroll-mt-28 ${activeTheme.sectionBg} relative overflow-hidden transition-colors`}>
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <span className={`px-3.5 py-1 ${activeTheme.accentPill} rounded-full text-xs font-bold uppercase tracking-wider mb-3 inline-block`}>
            Dúvidas Frequentes
          </span>
          <h2 className={`text-3xl md:text-5xl font-black ${activeTheme.textPrimary} tracking-tight mb-4`}>
            Perguntas Frequentes sobre Nossos Sites
          </h2>
          <p className={`text-sm sm:text-base ${activeTheme.textSecondary}`}>
            Tudo o que você precisa saber para dar o próximo passo rumo à presença digital profissional da sua empresa.
          </p>
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-4">
          {faqs.map((faq, idx) => {
            const isOpen = openIdx === idx;
            return (
              <motion.div
                key={idx}
                initial={{ opacity: 0, y: 15 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.3, delay: idx * 0.05 }}
                className={`rounded-2xl border transition-all overflow-hidden ${
                  isOpen
                    ? `${activeTheme.cardBg} ${activeTheme.accentBorder} shadow-lg`
                    : `${activeTheme.cardBgSubtle} ${activeTheme.cardBorder} hover:border-current`
                }`}
              >
                <button
                  type="button"
                  onClick={() => setOpenIdx(isOpen ? null : idx)}
                  className="w-full p-6 text-left flex items-center justify-between gap-4 cursor-pointer"
                >
                  <span className={`text-base sm:text-lg font-bold ${isOpen ? activeTheme.accentText : activeTheme.textPrimary} transition-colors`}>
                    {faq.q}
                  </span>
                  <div className={`p-2 rounded-xl shrink-0 transition-transform duration-300 ${isOpen ? `${activeTheme.accentPill} rotate-180` : `${activeTheme.btnSecondaryBg} ${activeTheme.textMuted}`}`}>
                    <ChevronDown size={18} />
                  </div>
                </button>

                <AnimatePresence>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.25 }}
                    >
                      <div className={`px-6 pb-6 pt-2 text-xs sm:text-sm ${activeTheme.textSecondary} leading-relaxed border-t ${activeTheme.cardBorder}`}>
                        <p>{faq.a}</p>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>

        {/* Still have questions banner */}
        <div className={`mt-12 p-8 rounded-3xl ${activeTheme.cardBg} border ${activeTheme.cardBorder} flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left`}>
          <div>
            <h4 className={`text-lg font-bold ${activeTheme.textPrimary}`}>
              Ainda tem alguma dúvida específica?
            </h4>
            <p className={`text-xs sm:text-sm ${activeTheme.textMuted} mt-1`}>
              Nossa consultora virtual Maia está pronta para esclarecer qualquer detalhe técnico ou comercial.
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('open-global-maia', { detail: { service: 'Dúvidas FAQ' } }))}
            className={`px-6 py-3.5 ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-bold rounded-xl text-xs sm:text-sm transition-all ${activeTheme.accentShadow} active:scale-95 flex items-center gap-2 shrink-0 cursor-pointer`}
          >
            <Bot size={16} />
            <span>Tirar Dúvida com a Maia</span>
          </button>
        </div>
      </div>
    </section>
  );
}

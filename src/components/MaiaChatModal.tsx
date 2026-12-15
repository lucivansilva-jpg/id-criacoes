import { answerMaiaQuestion } from './maiaFaq';
import React, { useState, useEffect, Dispatch, SetStateAction } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bot, 
  Sparkles, 
  Send, 
  RefreshCw, 
  Check, 
  AlertCircle, 
  Building2, 
  Briefcase, 
  Target, 
  PenTool, 
  ArrowRight, 
  MessageCircle, 
  X,
  Volume2,
  VolumeX,
  FileText
} from 'lucide-react';
import { ThemeConfig } from '../theme';
import { getNicheConsultingInsight } from './BriefingSection';

interface MaiaChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeTheme: ThemeConfig;
  formData: {
    companyName: string;
    industry: string;
    preferredModel: string;
    goal: string;
    notes: string;
  };
  setFormData: Dispatch<SetStateAction<{
    companyName: string;
    industry: string;
    preferredModel: string;
    goal: string;
    notes: string;
  }>>;
  topic?: string;
}

export function MaiaChatModal({
  isOpen,
  onClose,
  activeTheme,
  formData,
  setFormData,
  topic = ''
}: MaiaChatModalProps) {
  const [aiStep, setAiStep] = useState<number>(0);
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [consultingInsight, setConsultingInsight] = useState<ReturnType<typeof getNicheConsultingInsight> | null>(null);

  const [projectLogoStatus, setProjectLogoStatus] = useState<string>('');
  const [projectColorPref, setProjectColorPref] = useState<string>('');

  const greeting = topic
    ? 'Olá! Sou a Maia, da ID Criações. Seu interesse: ' + topic + '. Conte o que precisa criar ou me faça uma pergunta.'
    : 'Olá! Sou a Maia, assistente da ID Criações. Pode me perguntar sobre sites, logomarca, artes, convites e cardápios, ou contar o que quer criar.';
  const [chatHistory, setChatHistory] = useState<Array<{ sender: 'ai' | 'user'; text: string }>>([
    {
      sender: 'ai',
      text: greeting
    }
  ]);

  // Handle ESC key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const speakText = (text: string) => {
    if (!soundEnabled || !('speechSynthesis' in window)) return;
    try {
      window.speechSynthesis.cancel();
      const clean = text.replace(/[*_#`•]/g, '');
      const utterance = new SpeechSynthesisUtterance(clean);
      utterance.lang = 'pt-BR';
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Ignored
    }
  };

  const nextBriefingPrompt = (latestUserMsg: string, currentStep: number) => {
    const cleanAnswer = latestUserMsg.trim();
    const currentCompany = formData.companyName || cleanAnswer || 'sua empresa';
    const isGreetingOnly = /^(ol[aá]|oi|bom dia|boa tarde|boa noite|e ai|e a[ií]|opa|hello|hi)[!., ]*$/i.test(cleanAnswer);

    if (currentStep === 0 && isGreetingOnly) {
      return `Olá! Que alegria falar com você! 😊\n\nSou a **Maia**, consultora da **ID Criações**. Me conta: qual é o **Nome da sua Empresa, Marca ou Projeto** para iniciarmos o diagnóstico?`;
    }

    if (currentStep === 0) {
      return `Prazer em conhecer a **${cleanAnswer}**! 🎉\n\nMe conte: qual é o **ramo de atuação, segmento ou ideia do seu negócio**? (Atendemos qualquer nicho: delivery, clínica, energia solar, advocacia, comércio, estética, etc.)`;
    } else if (currentStep === 1) {
      const insight = getNicheConsultingInsight(cleanAnswer, currentCompany);
      return `${insight.consultingMsg}\n\n📐 **Estrutura sugerida para ${insight.nicheTitle}:**\n• ${insight.structure}\n\nAgora sobre a sua identidade visual: você **já possui uma Logomarca pronta** ou gostaria que a ID Criações criasse uma para você?`;
    } else if (currentStep === 2) {
      const insight = consultingInsight || getNicheConsultingInsight(formData.industry, currentCompany);
      return `Perfeito! Anotei a informação sobre sua logomarca (${cleanAnswer}). 🎨\n\nVocê tem alguma **preferência de cores** para o site ou referências visuais que admira? (Sugestão para seu segmento: *${insight.colorRecommendation}*)`;
    } else if (currentStep === 3) {
      return `Excelente escolha visual! 📸\n\nEm relação ao conteúdo: você **possui fotos reais dos seus produtos/serviços**, ou prefere que utilizemos imagens profissionais de banco de imagens de alta definição?`;
    } else {
      const insight = consultingInsight || getNicheConsultingInsight(formData.industry, currentCompany);
      return `✨ **Briefing Consultivo Concluído com Sucesso!**\n\nOrganizamos todo o diagnóstico estratégico da **${formData.companyName || 'sua empresa'}** (${formData.industry || 'Nicho informado'}):\n• **Estrutura Recomendada:** ${insight.structure}\n• **Logomarca:** ${projectLogoStatus || 'A combinar'}\n• **Cores / Estilo:** ${projectColorPref || 'Cores do nicho'}\n• **Fotos / Imagens:** ${cleanAnswer}\n\n📱 *Observação:* Quando quiser, abra o formulário, revise os dados e envie a solicitação. Não há cobrança.`;
    }
  };

  const handleUserAnswer = async (answerText: string) => {
    if (!answerText.trim() || isAiTyping) return;
    const cleanAnswer = answerText.trim();
    const faq = answerMaiaQuestion(cleanAnswer);
    if (faq) {
      setChatHistory(prev => [...prev, { sender: 'user', text: cleanAnswer }, { sender: 'ai', text: faq }]);
      setChatInput('');
      speakText(faq);
      return;
    }


    const category = (topic + ' ' + cleanAnswer).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
    const options: Array<[RegExp, string]> = [
      [/logomarca|identidade visual|\blogo\b/, 'Para logomarca, conte o nome da marca, o segmento e onde vai usar a arte. No orçamento, confirme os arquivos e as revisões que deseja.'],
      [/convite/, 'Para convite digital, indique o tipo e a data do evento. Confirmação de presença, mapa e animação dependem do que for combinado na proposta.'],
      [/\bartes?\b|redes sociais/, 'Para artes, conte quantas peças precisa, os formatos e a data desejada. A criação não inclui publicação nem gestão de perfil.'],
      [/cardapio|estoque|catalogo/, 'Para um cardápio ou catálogo, diga quantos produtos quer organizar e se precisa só de uma vitrine ou de pedidos. Estoque e checkout são avaliados à parte.'],
      [/hospedagem|google/, 'Esse serviço depende da situação atual e do que você precisa configurar. Informe o que já tem e o que quer melhorar, sem enviar senhas ou chaves.'],
    ];
    if (aiStep === 0 && /^(quero|preciso|gostaria|tenho interesse).*(site|landing|vitrine)/i.test(cleanAnswer)) {
      const answer = 'Posso te ajudar a planejar o site. Qual é o nome da empresa ou do projeto? Se preferir, abra o formulário e descreva o que precisa.';
      setChatHistory(prev => [...prev, { sender: 'user', text: cleanAnswer }, { sender: 'ai', text: answer }]);
      setChatInput('');
      speakText(answer);
      return;
    }
    const understood = options.find(([rule]) => rule.test(category));
    if (understood) {
      const answer = understood[1] + '\n\nSe quiser, use o formulário para enviar seu pedido de proposta.';
      setChatHistory(prev => [...prev, { sender: 'user', text: cleanAnswer }, { sender: 'ai', text: answer }]);
      setChatInput('');
      speakText(answer);
      return;
    }

    const updatedHistory = [...chatHistory, { sender: 'user' as const, text: cleanAnswer }];
    setChatHistory(updatedHistory);
    setChatInput('');
    setIsAiTyping(true);

    const isGreeting = /^(ol[aá]|oi|bom dia|boa tarde|boa noite|e ai|e a[ií]|opa|hello|hi)[!., ]*$/i.test(cleanAnswer);
    let nextStep = aiStep;

    if (aiStep === 0) {
      if (!isGreeting) {
        setFormData(prev => ({ ...prev, companyName: cleanAnswer }));
        nextStep = 1;
      }
    } else if (aiStep === 1) {
      const insight = getNicheConsultingInsight(cleanAnswer, formData.companyName);
      setConsultingInsight(insight);
      setFormData(prev => ({
        ...prev,
        industry: cleanAnswer,
        notes: prev.notes ? `${prev.notes} | Nicho: ${cleanAnswer}` : `Nicho: ${cleanAnswer}`
      }));
      nextStep = 2;
    } else if (aiStep === 2) {
      setProjectLogoStatus(cleanAnswer);
      setFormData(prev => ({
        ...prev,
        notes: `${prev.notes || ''} | Logo: ${cleanAnswer}`.trim()
      }));
      nextStep = 3;
    } else if (aiStep === 3) {
      setProjectColorPref(cleanAnswer);
      setFormData(prev => ({
        ...prev,
        notes: `${prev.notes || ''} | Cores: ${cleanAnswer}`.trim()
      }));
      nextStep = 4;
    } else if (aiStep === 4) {
      setFormData(prev => ({
        ...prev,
        notes: `${prev.notes || ''} | Fotos: ${cleanAnswer}`.trim()
      }));
      nextStep = 5;
    }

    setAiStep(nextStep);

    try {
      const reply = nextBriefingPrompt(cleanAnswer, aiStep);
      setChatHistory(prev => [...prev, { sender: 'ai', text: reply }]);
      speakText(reply);
    } catch {
      const fallback = 'Recebido! Vamos continuar estruturando seu projeto com excelência.';
      setChatHistory(prev => [...prev, { sender: 'ai', text: fallback }]);
    } finally {
      setIsAiTyping(false);
    }
  };

  const restartChat = () => {
    setAiStep(0);
    setChatInput('');
    setConsultingInsight(null);
    setProjectLogoStatus('');
    setProjectColorPref('');
    setChatHistory([
      {
        sender: 'ai',
        text: greeting
      }
    ]);
  };

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 md:p-6 overflow-y-auto">
        {/* Backdrop */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 bg-black/80 backdrop-blur-md"
        />

        {/* Modal Window */}
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 20 }}
          transition={{ duration: 0.2 }}
          className={`relative w-full max-w-3xl ${activeTheme.cardBg} border ${activeTheme.cardBorder} rounded-3xl shadow-2xl flex flex-col overflow-hidden max-h-[92vh] z-10`}
        >
          {/* Top Bar */}
          <div className={`px-6 py-4 border-b ${activeTheme.cardBorder} flex items-center justify-between gap-4 shrink-0`}>
            <div className="flex items-center gap-3">
              <div className={`w-10 h-10 rounded-2xl ${activeTheme.accentBg} flex items-center justify-center ${activeTheme.accentShadow} shrink-0`}>
                <Bot size={22} className={activeTheme.isLight ? 'text-white' : 'text-zinc-950'} />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h3 className={`font-black text-sm sm:text-base ${activeTheme.textPrimary}`}>
                    Maia • Atendimento
                  </h3>
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                </div>
                <p className={`text-[11px] ${activeTheme.textMuted}`}>
                  Orientações da ID Criações
                </p>
              </div>
            </div>

            {/* Actions: Sound, Restart, Close */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSoundEnabled(!soundEnabled)}
                className={`p-2 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                  soundEnabled
                    ? `${activeTheme.accentPill} border-current`
                    : `${activeTheme.cardBgSubtle} ${activeTheme.cardBorder} ${activeTheme.textMuted} hover:${activeTheme.textPrimary}`
                }`}
                title={soundEnabled ? 'Desativar voz sintetizada' : 'Ativar voz sintetizada'}
              >
                {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>

              <button
                type="button"
                onClick={restartChat}
                className={`p-2 rounded-xl text-xs font-semibold border ${activeTheme.cardBgSubtle} ${activeTheme.cardBorder} ${activeTheme.textMuted} hover:${activeTheme.textPrimary} transition-all cursor-pointer`}
                title="Reiniciar conversa"
              >
                <RefreshCw size={16} />
              </button>

              <button
                type="button"
                onClick={onClose}
                className={`p-2 rounded-xl text-xs font-semibold border ${activeTheme.cardBgSubtle} ${activeTheme.cardBorder} ${activeTheme.textMuted} hover:${activeTheme.textPrimary} transition-all cursor-pointer ml-1`}
                title="Fechar modal"
              >
                <X size={18} />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4" aria-live="polite">
                {chatHistory.map((msg, index) => {
                  const isAi = msg.sender === 'ai';
                  return (
                    <div
                      key={index}
                      className={`flex gap-3 ${isAi ? 'justify-start' : 'justify-end'}`}
                    >
                      {isAi && (
                        <div className={`w-8 h-8 rounded-xl ${activeTheme.accentBg} flex items-center justify-center shrink-0 mt-1 shadow-xs`}>
                          <Sparkles size={14} className={activeTheme.isLight ? 'text-white' : 'text-zinc-950'} />
                        </div>
                      )}
                      <div
                        className={`max-w-[85%] sm:max-w-[80%] px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                          isAi
                            ? `${activeTheme.cardBgSubtle} border ${activeTheme.cardBorder} ${activeTheme.textPrimary}`
                            : `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-medium`
                        }`}
                      >
                        {msg.text}
                      </div>
                    </div>
                  );
                })}

                {isAiTyping && (
                  <div className="flex gap-3 items-center">
                    <div className={`w-8 h-8 rounded-xl ${activeTheme.accentBg} flex items-center justify-center shrink-0`}>
                      <Bot size={14} className={activeTheme.isLight ? 'text-white' : 'text-zinc-950'} />
                    </div>
                    <div className={`px-4 py-2.5 rounded-2xl ${activeTheme.cardBgSubtle} border ${activeTheme.cardBorder} text-xs ${activeTheme.textMuted} flex items-center gap-2`}>
                      <span className="animate-pulse">Maia está analisando seu nicho...</span>
                    </div>
                  </div>
                )}

                {/* Suggestions Pills during AI chat */}
                {aiStep === 1 && !isAiTyping && (
                  <div className="pt-2">
                    <span className={`text-[11px] font-bold ${activeTheme.textMuted} block mb-1.5`}>
                      Sugestões de Segmento:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {['Delivery & Gastronomia', 'Energia Solar', 'Clínica & Odontologia', 'Advocacia', 'Pet Shop', 'Artesanato', 'Comércio Local'].map((niche) => (
                        <button
                          key={niche}
                          type="button"
                          onClick={() => handleUserAnswer(niche)}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold border ${activeTheme.cardBgSubtle} ${activeTheme.cardBorder} ${activeTheme.textSecondary} hover:${activeTheme.textPrimary} transition-all cursor-pointer`}
                        >
                          {niche}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {aiStep === 2 && !isAiTyping && (
                  <div className="pt-2">
                    <span className={`text-[11px] font-bold ${activeTheme.textMuted} block mb-1.5`}>
                      Sobre seu logotipo:
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        'Já possuo logotipo pronto em alta qualidade',
                        'Não tenho logo, quero que a ID Criações crie',
                        'Tenho apenas uma ideia / rascunho'
                      ].map((ans) => (
                        <button
                          key={ans}
                          type="button"
                          onClick={() => handleUserAnswer(ans)}
                          className={`px-3 py-1 rounded-xl text-xs font-semibold border ${activeTheme.cardBgSubtle} ${activeTheme.cardBorder} ${activeTheme.textSecondary} hover:${activeTheme.textPrimary} transition-all cursor-pointer`}
                        >
                          {ans}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

          </div>

            <div className={`p-4 border-t ${activeTheme.cardBorder} bg-black/10 shrink-0`}>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleUserAnswer(chatInput);
                }}
                className="flex items-center gap-2"
              >
                <input
                  type="text"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  placeholder="Digite sua dúvida ou conte o que precisa…"
                  aria-label="Sua mensagem para a Maia"
                  maxLength={800}
                  className={`flex-1 px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} ${activeTheme.inputPlaceholder} text-xs sm:text-sm outline-none`}
                />
                <button
                  type="submit"
                  aria-label="Enviar mensagem para a Maia"
                  disabled={!chatInput.trim() || isAiTyping}
                  className={`p-3 rounded-xl ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-md`}
                >
                  <Send size={16} />
                </button>
              </form>
              <p className={`mt-2 text-xs ${activeTheme.textMuted}`}>Não compartilhe CPF, dados bancários ou senhas no chat.</p>
              {chatHistory.length > 1 && <a href="/orcamento/" className={`mt-3 inline-block text-sm font-bold underline ${activeTheme.accentText}`}>Abrir formulário de orçamento</a>}
            </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

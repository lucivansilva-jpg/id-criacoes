import React, { useState, useEffect, useRef, Dispatch, SetStateAction, FormEvent } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Bot, 
  Sparkles, 
  Send, 
  RefreshCw, 
  Building2, 
  Briefcase, 
  Target, 
  PenTool, 
  X,
  Volume2,
  VolumeX,
  FileText,
  CheckCircle2
} from 'lucide-react';
import { WHATSAPP_BASE_URL } from '../data';
import { recordLead, incrementMetric } from '../admin/adminState';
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
  initialMode?: 'ai' | 'form';
}

interface ChatMessage {
  sender: 'ai' | 'user';
  text: string;
  source?: 'gemini' | 'fallback';
  model?: string;
}

const SERVICE_OPTIONS = [
  { id: 'site-essencial', label: 'Site Essencial', value: 'Site Essencial / Cartão Digital' },
  { id: 'landing-page', label: 'Landing Page', value: 'Landing Page Profissional' },
  { id: 'catalogo-delivery', label: 'Catálogo & Delivery', value: 'Catálogo Digital & Delivery' },
  { id: 'institucional', label: 'Site Institucional', value: 'Site Institucional Completo' },
  { id: 'logomarca', label: 'Logomarca', value: 'Criação de Logomarca & Identidade Visual' },
  { id: 'artes-redes', label: 'Artes para Redes', value: 'Planos de artes para redes sociais' }
];

function isPrivatePreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const hostname = window.location.hostname.toLowerCase();
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.startsWith('ais-dev-')
  );
}

const INITIAL_GREETING: ChatMessage = {
  sender: 'ai',
  text: 'Olá! Sou a Maya, assistente virtual da ID Criações. Escolha um serviço abaixo ou me conte como posso ajudar você hoje.'
};

export function MaiaChatModal({
  isOpen,
  onClose,
  activeTheme,
  formData,
  setFormData,
  initialMode = 'ai'
}: MaiaChatModalProps) {
  const [briefingMode, setBriefingMode] = useState<'ai' | 'form'>(initialMode);
  const [fallbackStep, setFallbackStep] = useState<number>(0);
  const [selectedService, setSelectedService] = useState<string>(formData.preferredModel || '');
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [aiStatus, setAiStatus] = useState<'gemini' | 'fallback'>(() =>
    isPrivatePreviewHost() ? 'gemini' : 'fallback'
  );
  const [activeModel, setActiveModel] = useState<string>('');
  const [consultingInsight, setConsultingInsight] = useState<ReturnType<typeof getNicheConsultingInsight> | null>(null);
  const [projectLogoStatus, setProjectLogoStatus] = useState<string>('');
  const [projectColorPref, setProjectColorPref] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>([INITIAL_GREETING]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Reset mode when opened
  useEffect(() => {
    if (isOpen) {
      setBriefingMode(initialMode);
    }
  }, [isOpen, initialMode]);

  useEffect(() => {
    if (formData.preferredModel && !selectedService) {
      setSelectedService(formData.preferredModel);
    }
  }, [formData.preferredModel, selectedService]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, isAiTyping]);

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

  const getFallbackReply = (latestUserMsg: string, currentStep: number): string => {
    const cleanAnswer = latestUserMsg.trim();
    const isGreetingOnly = /^(ol[aá]|oi|bom dia|boa tarde|boa noite|e ai|e a[ií]|opa|hello|hi)[!., ]*$/i.test(cleanAnswer);

    if (/or[çc]amento/i.test(cleanAnswer)) {
      return 'Para solicitar seu orçamento, clique no botão "Abrir Formulário de Orçamento" abaixo ou acesse a aba "Formulário Direto" no topo desta janela.';
    }

    if (currentStep === 0 && isGreetingOnly) {
      return 'Olá! Sou a Maya, assistente virtual da ID Criações. Como posso ajudar você hoje? Se preferir, preencha o formulário na aba "Formulário Direto".';
    }

    if (currentStep === 0) {
      const insight = getNicheConsultingInsight(cleanAnswer);
      setConsultingInsight(insight);
      setFallbackStep(1);
      return `Entendi! Para esse tipo de negócio, podemos orientar sobre o serviço mais adequado (${selectedService || 'conforme sua necessidade'}). Você já tem alguma dúvida sobre o que está incluso ou prefere abrir o formulário para orçamento?`;
    } else if (currentStep === 1) {
      setProjectLogoStatus(cleanAnswer);
      setFallbackStep(2);
      return 'Anotado! Recursos fora dos planos padrão dependem de orçamento específico. Se quiser avançar com sua solicitação, você pode usar a aba "Formulário Direto".';
    } else {
      setProjectColorPref(cleanAnswer);
      setFallbackStep(3);
      return 'Perfeito! Quando quiser solicitar um orçamento completo com os detalhes do seu projeto, abra a aba "Formulário Direto" nesta janela.';
    }
  };

  const fetchGeminiResponse = async (
    history: ChatMessage[],
    latestUserMsg: string,
    currentFallbackStep: number
  ): Promise<{ text: string; source: 'gemini' | 'fallback'; model?: string }> => {
    if (!isPrivatePreviewHost()) {
      setAiStatus('fallback');
      return {
        text: getFallbackReply(latestUserMsg, currentFallbackStep),
        source: 'fallback'
      };
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 40000);

      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: history.map((m) => ({ sender: m.sender, text: m.text })),
          userMessage: latestUserMsg,
          selectedService: selectedService || undefined,
        })
      });

      clearTimeout(timeoutId);

      if (response.ok) {
        const data = await response.json();
        if (data?.text && data?.source === 'gemini') {
          setAiStatus('gemini');
          if (data.model) setActiveModel(data.model);
          return {
            text: data.text,
            source: 'gemini',
            model: data.model
          };
        }
      }
    } catch {
      // Fallback below when AI is unavailable
    }

    setAiStatus('fallback');
    return {
      text: getFallbackReply(latestUserMsg, currentFallbackStep),
      source: 'fallback'
    };
  };

  const handleSelectService = (serviceValue: string) => {
    setSelectedService(serviceValue);
    setFormData((prev) => ({
      ...prev,
      preferredModel: serviceValue
    }));
  };

  const handleUserAnswer = async (answerText: string) => {
    if (!answerText.trim() || isAiTyping) return;
    const cleanAnswer = answerText.trim();

    const updatedHistory: ChatMessage[] = [...chatHistory, { sender: 'user', text: cleanAnswer }];
    setChatHistory(updatedHistory);
    setChatInput('');
    setIsAiTyping(true);

    try {
      const reply = await fetchGeminiResponse(updatedHistory, cleanAnswer, fallbackStep);
      setChatHistory((prev) => [
        ...prev,
        {
          sender: 'ai',
          text: reply.text,
          source: reply.source,
          model: reply.model
        }
      ]);
      speakText(reply.text);
    } catch {
      setAiStatus('fallback');
      const fallbackText = getFallbackReply(cleanAnswer, fallbackStep);
      setChatHistory((prev) => [
        ...prev,
        { sender: 'ai', text: fallbackText, source: 'fallback' }
      ]);
    } finally {
      setIsAiTyping(false);
    }
  };

  const restartChat = () => {
    setFallbackStep(0);
    setChatInput('');
    setConsultingInsight(null);
    setProjectLogoStatus('');
    setProjectColorPref('');
    setSelectedService('');
    setActiveModel('');
    setAiStatus(isPrivatePreviewHost() ? 'gemini' : 'fallback');
    setFormData((prev) => ({ ...prev, preferredModel: '' }));
    setChatHistory([INITIAL_GREETING]);
  };

  const generateWhatsAppMessage = () => {
    const lines = [
      `*Olá, equipe ID Criações! Acabei de preencher o briefing do meu site.*`,
      ``,
      `*Empresa:* ${formData.companyName || 'Não informada'}`,
      `*Segmento:* ${formData.industry || 'Não informado'}`,
      formData.preferredModel ? `*Modelo/Plano:* ${formData.preferredModel}` : null,
      formData.goal ? `*Objetivo:* ${formData.goal}` : null,
      consultingInsight ? `*Estrutura Sugerida:* ${consultingInsight.structure}` : null,
      formData.notes ? `*Observações:* ${formData.notes}` : null,
      projectLogoStatus ? `*Logomarca:* ${projectLogoStatus}` : null,
      projectColorPref ? `*Preferências:* ${projectColorPref}` : null,
      ``,
      `Gostaria de tirar dúvidas e dar continuidade à criação do meu site!`
    ].filter(Boolean);

    return encodeURIComponent(lines.join('\n'));
  };

  const handleSendWhatsApp = () => {
    recordLead({
      companyName: formData.companyName || 'Lead Briefing',
      industry: formData.industry || 'Site',
      preferredModel: formData.preferredModel || selectedService || 'Briefing',
      goal: formData.goal,
      notes: formData.notes,
      source: 'form'
    });
    incrementMetric('whatsappClicks');
    const url = `${WHATSAPP_BASE_URL}?text=${generateWhatsAppMessage()}`;
    window.open(url, '_blank');
    onClose();
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    handleSendWhatsApp();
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
                    Maya • Assistente Virtual
                  </h3>
                  <span className={`w-2 h-2 rounded-full ${aiStatus === 'gemini' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                </div>
                <p className={`text-[11px] ${activeTheme.textMuted}`}>
                  {aiStatus === 'gemini'
                    ? `ID Criações • IA Gemini (Prévia Privada)${activeModel ? ` • ${activeModel}` : ''}`
                    : 'ID Criações • Atendimento alternativo'}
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

          {/* Mode Tabs */}
          <div className={`px-6 py-2.5 bg-black/10 border-b ${activeTheme.cardBorder} flex items-center justify-between gap-2 shrink-0`}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBriefingMode('ai')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  briefingMode === 'ai'
                    ? `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} shadow-sm`
                    : `${activeTheme.textMuted} hover:${activeTheme.textPrimary}`
                }`}
              >
                Chat com Maya
              </button>
              <button
                type="button"
                onClick={() => setBriefingMode('form')}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  briefingMode === 'form'
                    ? `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} shadow-sm`
                    : `${activeTheme.textMuted} hover:${activeTheme.textPrimary}`
                }`}
              >
                Formulário Direto
              </button>
            </div>

            {selectedService && (
              <span className={`text-[11px] font-semibold ${activeTheme.accentText} hidden sm:inline truncate max-w-[260px]`}>
                Serviço: {selectedService}
              </span>
            )}
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {briefingMode === 'ai' ? (
              <>
                {/* Service Context Selector Pills */}
                <div className={`p-3 rounded-2xl ${activeTheme.cardBgSubtle} border ${activeTheme.cardBorder}`}>
                  <span className={`text-[11px] font-bold ${activeTheme.textMuted} block mb-2`}>
                    Selecione um serviço para orientar o atendimento:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SERVICE_OPTIONS.map((service) => {
                      const isSelected = selectedService === service.value;
                      return (
                        <button
                          key={service.id}
                          type="button"
                          onClick={() => handleSelectService(service.value)}
                          aria-pressed={isSelected}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer flex items-center gap-1.5 ${
                            isSelected
                              ? `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} border-transparent shadow-sm`
                              : `${activeTheme.cardBg} ${activeTheme.cardBorder} ${activeTheme.textSecondary} hover:${activeTheme.textPrimary}`
                          }`}
                        >
                          {isSelected && <CheckCircle2 size={12} />}
                          <span>{service.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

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
                      <div className="max-w-[85%] sm:max-w-[80%] flex flex-col gap-1">
                        <div
                          className={`px-4 py-3 rounded-2xl text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                            isAi
                              ? `${activeTheme.cardBgSubtle} border ${activeTheme.cardBorder} ${activeTheme.textPrimary}`
                              : `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-medium`
                          }`}
                        >
                          {msg.text}
                        </div>
                        {isAi && msg.source && (
                          <span className={`text-[10px] px-1 ${activeTheme.textMuted}`}>
                            {msg.source === 'gemini'
                              ? `Gemini (${msg.model || 'gemini-3.5-flash-lite'})`
                              : 'Atendimento alternativo (IA indisponível)'}
                          </span>
                        )}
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
                      <span className="animate-pulse">Maya está digitando...</span>
                    </div>
                  </div>
                )}

                {/* Quick button to open existing budget form */}
                {chatHistory.length > 1 && !isAiTyping && (
                  <div className="pt-2 flex justify-start">
                    <button
                      type="button"
                      onClick={() => setBriefingMode('form')}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryBorder} ${activeTheme.accentText} hover:border-current transition-all cursor-pointer`}
                    >
                      <FileText size={14} />
                      <span>Abrir Formulário de Orçamento</span>
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            ) : (
              /* FORM MODE (Preserved existing form) */
              <form onSubmit={handleFormSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${activeTheme.textPrimary} flex items-center gap-1.5`}>
                    <Building2 size={14} className={activeTheme.accentText} />
                    <span>Nome da Empresa / Marca *</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Lumina Odontologia"
                    value={formData.companyName}
                    onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} text-xs sm:text-sm outline-none`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${activeTheme.textPrimary} flex items-center gap-1.5`}>
                    <Briefcase size={14} className={activeTheme.accentText} />
                    <span>Ramo de Atuação / Segmento *</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Energia Solar, Delivery, Advocacia, Clínica..."
                    value={formData.industry}
                    onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} text-xs sm:text-sm outline-none`}
                  />
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${activeTheme.textPrimary} flex items-center gap-1.5`}>
                    <Target size={14} className={activeTheme.accentText} />
                    <span>Objetivo Principal</span>
                  </label>
                  <select
                    value={formData.goal}
                    onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} text-xs sm:text-sm outline-none`}
                  >
                    <option value="Receber Orçamentos no WhatsApp">Receber Orçamentos no WhatsApp</option>
                    <option value="Agendar Consultas / Atendimentos">Agendar Consultas / Atendimentos</option>
                    <option value="Vender Produtos / Encomendas">Vender Produtos / Encomendas</option>
                    <option value="Apresentar Catálogo / Portfólio">Apresentar Catálogo / Portfólio</option>
                    <option value="Fortalecer Autoridade e Marca">Fortalecer Autoridade e Marca</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className={`text-xs font-bold ${activeTheme.textPrimary} flex items-center gap-1.5`}>
                    <PenTool size={14} className={activeTheme.accentText} />
                    <span>Observações / Cores / Detalhes</span>
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Ex: Quero tons de azul e dourado; já possuo logotipo; fotos de trabalhos reais..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    className={`w-full px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} text-xs sm:text-sm outline-none resize-none`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={!formData.companyName.trim() || !formData.industry.trim()}
                  className={`w-full py-3.5 rounded-2xl font-black text-sm flex items-center justify-center gap-2 transition-all ${
                    formData.companyName.trim() && formData.industry.trim()
                      ? `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} cursor-pointer`
                      : 'bg-zinc-800 text-zinc-500 opacity-60 cursor-not-allowed'
                  }`}
                >
                  <Send size={16} />
                  <span>Enviar Briefing via WhatsApp</span>
                </button>
              </form>
            )}
          </div>

          {/* Footer Input Bar (only in AI mode) */}
          {briefingMode === 'ai' && (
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
                  placeholder={
                    selectedService
                      ? `Pergunte ou conte sobre seu projeto (${selectedService})...`
                      : 'Digite sua dúvida ou conte sobre o que você precisa...'
                  }
                  className={`flex-1 px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} ${activeTheme.inputPlaceholder} text-xs sm:text-sm outline-none`}
                />
                <button
                  type="submit"
                  disabled={!chatInput.trim() || isAiTyping}
                  className={`p-3 rounded-xl ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer shadow-md`}
                >
                  <Send size={16} />
                </button>
              </form>
            </div>
          )}
        </motion.div>
      </div>
    </AnimatePresence>
  );
}

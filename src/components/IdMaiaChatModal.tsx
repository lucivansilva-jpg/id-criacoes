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
  CheckCircle2,
  Copy,
  Mail,
  Check,
  Info,
  ExternalLink
} from 'lucide-react';
import { ThemeConfig } from '../theme';
import { getNicheConsultingInsight } from './BriefingSection';

interface IdMaiaChatModalProps {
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

export const OFFICIAL_CATALOG_KNOWLEDGE: Record<string, {
  name: string;
  price: string;
  maintenance: string;
  scope: string;
  rules: string;
}> = {
  'site-essencial': {
    name: 'Site Essencial / Cartão Digital',
    price: 'R$ 350 (pagamento único)',
    maintenance: 'Sem mensalidade fixa',
    scope: '1 página estruturada em modelo Mobile-First, 1 rodada de revisão, botão de contato direto para o atendimento do seu negócio.',
    rules: 'Hospedagem padrão inclusa. Domínio próprio à parte. Não inclui carrinho nem integração de estoque.'
  },
  'landing-page': {
    name: 'Landing Page Profissional',
    price: 'R$ 800 (pagamento único)',
    maintenance: 'Sem mensalidade fixa',
    scope: '1 página com até 7 blocos estruturados de alta conversão, 2 rodadas de revisão, foco em campanhas e direcionamento de leads.',
    rules: 'Hospedagem padrão inclusa. Domínio próprio à parte.'
  },
  'catalogo-delivery': {
    name: 'Catálogo Digital & Delivery',
    price: 'R$ 1.500 de criação + R$ 150/mês de manutenção',
    maintenance: 'R$ 150/mês de manutenção',
    scope: 'Até 30 itens iniciais cadastrados com dados e fotos enviados. Até 10 atualizações simples/mês sem acúmulo.',
    rules: 'Sem ERP, controle de estoque ou checkout proprietário. Sem cobrança recorrente automática no cartão. Hospedagem padrão inclusa na manutenção. Domínio à parte.'
  },
  'institucional': {
    name: 'Site Institucional Completo',
    price: 'A partir de R$ 3.500 (somente sob proposta)',
    maintenance: 'Sob orçamento conforme escopo',
    scope: 'Estrutura multi-páginas planejada sob medida com avaliação técnica de escopo. Não vendido pelo valor inicial de R$ 3.500.',
    rules: 'Hospedagem padrão conforme proposta. Domínio próprio à parte.'
  },
  'combo-comece-online': {
    name: 'Combo Comece Online',
    price: 'R$ 699 (valor promocional)',
    maintenance: 'Sem mensalidade fixa para o site',
    scope: 'Site Essencial + Criação de Logomarca + Pacote de 4 Artes estáticas (Avulsos: R$ 748. Combo: R$ 699. Economize R$ 49.).',
    rules: 'Hospedagem padrão inclusa. Domínio próprio à parte.'
  },
  'logomarca': {
    name: 'Criação de Logomarca',
    price: 'R$ 249 (pagamento único)',
    maintenance: 'Não se aplica',
    scope: '1 conceito exclusivo, 2 rodadas de revisão, entrega em alta resolução (PNG transparente e SVG/vetor).',
    rules: 'Sem registro de marca no INPI.'
  },
  'identidade-basica': {
    name: 'Identidade Visual Básica',
    price: 'R$ 449 (pagamento único)',
    maintenance: 'Não se aplica',
    scope: 'Logomarca + paleta de cores + tipografia oficial + guia básico de aplicação.',
    rules: 'Entrega dos arquivos organizados para web e materiais.'
  },
  'arte-estatica': {
    name: 'Arte Estática Avulsa',
    price: 'R$ 49 (por peça)',
    maintenance: 'Não se aplica',
    scope: '1 formato por peça (Feed ou Stories), criação visual.',
    rules: 'Apenas criação visual; não inclui postagem nem gestão de redes sociais.'
  },
  'pacote-4-artes': {
    name: 'Pacote com 4 Artes Estáticas',
    price: 'R$ 149 (pacote)',
    maintenance: 'Não se aplica',
    scope: '4 artes em 1 formato por peça, 1 rodada de revisão agrupada.',
    rules: 'Apenas criação visual; não inclui postagem nem gestão de redes sociais.'
  },
  'convite-interativo': {
    name: 'Convite Interativo Digital',
    price: 'R$ 99 (por evento)',
    maintenance: 'Não se aplica',
    scope: '1 evento, 1 revisão, botões para localização e confirmação RSVP quando suportados pelo modelo.',
    rules: 'Sem painel administrativo.'
  },
  'perfil-google': {
    name: 'Configuração do Perfil da Empresa no Google',
    price: 'R$ 249 (1 unidade elegível)',
    maintenance: 'Não se aplica',
    scope: 'Estruturação completa das informações, categorias e horários.',
    rules: 'A verificação depende das diretrizes do Google e do titular da empresa; sem garantia de aprovação automática ou ranking; sem solicitação de senhas pessoais.'
  }
};

const SERVICE_OPTIONS = [
  { id: 'site-essencial', label: 'Site Essencial (R$ 350)', value: 'Site Essencial / Cartão Digital' },
  { id: 'landing-page', label: 'Landing Page (R$ 800)', value: 'Landing Page Profissional' },
  { id: 'catalogo-delivery', label: 'Catálogo & Delivery (R$ 1.500 + R$ 150/mês)', value: 'Catálogo Digital & Delivery' },
  { id: 'institucional', label: 'Site Institucional (Sob Proposta)', value: 'Site Institucional Completo' },
  { id: 'combo-comece-online', label: 'Combo Comece Online (R$ 699)', value: 'Combo Comece Online' },
  { id: 'logomarca', label: 'Logomarca (R$ 249)', value: 'Criação de Logomarca' },
  { id: 'pacote-4-artes', label: 'Pacote 4 Artes (R$ 149)', value: 'Pacote com 4 Artes' }
];

function isPrivatePreviewHost(): boolean {
  if (typeof window === 'undefined') return false;
  const hostname = window.location.hostname.toLowerCase();
  return (
    hostname === 'localhost' ||
    hostname === '127.0.0.1' ||
    hostname === '0.0.0.0' ||
    hostname.startsWith('ais-dev-') ||
    hostname.includes('.run.app')
  );
}

function normalizeServiceKey(serviceName: string): string {
  const s = (serviceName || '').toLowerCase();
  if (!s || s.includes('consultoria geral') || s.includes('atendimento geral')) return '';
  if (s.includes('combo')) return 'combo-comece-online';
  if (s.includes('essencial') || s.includes('cartão') || s.includes('cartao')) return 'site-essencial';
  if (s.includes('landing')) return 'landing-page';
  if (s.includes('catálogo') || s.includes('catalogo') || s.includes('delivery') || s.includes('cardapio') || s.includes('cardápio')) return 'catalogo-delivery';
  if (s.includes('institucional')) return 'institucional';
  if (s.includes('4 artes') || s.includes('pacote de 4')) return 'pacote-4-artes';
  if (s.includes('arte') || s.includes('estática')) return 'arte-estatica';
  if (s.includes('identidade')) return 'identidade-basica';
  if (s.includes('logo') || s.includes('marca')) return 'logomarca';
  if (s.includes('convite')) return 'convite-interativo';
  if (s.includes('google') || s.includes('perfil')) return 'perfil-google';
  return '';
}

const ORCAMENTO_DELIVERY_KEYWORDS = [
  'pizza',
  'pizzaria',
  'burguer',
  'burger',
  'lanch',
  'restaur',
  'cardapio',
  'cardápio',
  'delivery',
  'doceria',
  'sushi',
  'catalogo',
  'catálogo'
];

export function resolveOrcamentoServiceId(serviceName: string): string {
  const direct = normalizeServiceKey(serviceName);
  if (direct) return direct;

  const s = (serviceName || '').toLowerCase();
  if (s.includes('adicional')) return 'adicionais';
  if (s.startsWith('modelo:')) {
    if (ORCAMENTO_DELIVERY_KEYWORDS.some((kw) => s.includes(kw))) {
      return 'catalogo-delivery';
    }
    return 'site-essencial';
  }
  return '';
}

export function buildOrcamentoUrl(serviceName: string): string {
  const serviceId = resolveOrcamentoServiceId(serviceName);
  return serviceId ? `/orcamento/?servico=${encodeURIComponent(serviceId)}` : '/orcamento/';
}

function getInitialGreetingForService(serviceName: string): string {
  if (!serviceName) {
    return 'Olá! Sou a Maia, assistente virtual da ID Criações. Como posso ajudar com seu site, marca ou artes hoje?';
  }
  const key = normalizeServiceKey(serviceName);
  const info = key ? OFFICIAL_CATALOG_KNOWLEDGE[key] : undefined;
  if (!info) {
    return `Olá! Sou a Maia, assistente virtual da ID Criações. Você selecionou "${serviceName}". Como posso orientar seu projeto hoje?`;
  }

  return `Olá! Sou a Maia, assistente virtual da ID Criações. Sobre o ${info.name}: o valor oficial é ${info.price}. Escopo: ${info.scope} ${info.rules}\n\nQual é o nome da sua empresa ou principal objetivo?`;
}

export function IdMaiaChatModal({
  isOpen,
  onClose,
  activeTheme,
  formData,
  setFormData,
  initialMode = 'ai'
}: IdMaiaChatModalProps) {
  const [briefingMode, setBriefingMode] = useState<'ai' | 'form'>(initialMode);
  const [fallbackStep, setFallbackStep] = useState<number>(0);
  const [selectedService, setSelectedService] = useState<string>(formData.preferredModel || '');
  const [chatInput, setChatInput] = useState('');
  const [isAiTyping, setIsAiTyping] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [copiedSummary, setCopiedSummary] = useState(false);
  const [formSavedFeedback, setFormSavedFeedback] = useState(false);
  const [aiStatus, setAiStatus] = useState<'gemini' | 'fallback'>(() =>
    isPrivatePreviewHost() ? 'gemini' : 'fallback'
  );
  const [activeModel, setActiveModel] = useState<string>('');
  const [chatHistory, setChatHistory] = useState<ChatMessage[]>(() => [
    { sender: 'ai', text: getInitialGreetingForService(formData.preferredModel || '') }
  ]);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  // Synchronize selectedService immediately whenever formData.preferredModel updates
  useEffect(() => {
    if (formData.preferredModel && formData.preferredModel !== selectedService) {
      setSelectedService(formData.preferredModel);
      // Reset greeting for the newly selected service without asking again
      const greeting = getInitialGreetingForService(formData.preferredModel);
      setChatHistory([
        { sender: 'ai', text: greeting }
      ]);
      setFallbackStep(0);
    }
  }, [formData.preferredModel]);

  // Reset mode when opened
  useEffect(() => {
    if (isOpen) {
      setBriefingMode(initialMode);
      setFormSavedFeedback(false);
      setCopiedSummary(false);
    }
  }, [isOpen, initialMode]);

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
    const lower = cleanAnswer.toLowerCase();

    // Check additionals inquiries
    if (lower.includes('adicional') || lower.includes('página extra') || lower.includes('pagina extra') || lower.includes('produtos extras') || lower.includes('e-mail corporativo')) {
      return 'Nossos serviços adicionais têm preços fixos e transparentes:\n• Página simples extra: R$ 149\n• Lote de 10 produtos (com dados e fotos): R$ 99\n• Configuração de 1 caixa de e-mail corporativo: R$ 79\n• Manutenção avulsa simples (até 1h): R$ 89 (após avaliação do escopo).\n\nDeseja incluir algum desses itens no seu projeto?';
    }

    if (lower.includes('prazo') || lower.includes('tempo') || lower.includes('dias')) {
      if (lower.includes('delivery') || lower.includes('catálogo') || lower.includes('catalogo')) {
        return 'O prazo padrão para Catálogo Digital & Delivery é de 4 a 7 dias úteis após o envio dos produtos, dados e fotos.';
      }
      return 'O prazo de entrega para Site Essencial e Landing Page é de 48h a 72h úteis após o recebimento dos seus conteúdos e fotos.';
    }

    if (lower.includes('domínio') || lower.includes('dominio') || lower.includes('hospedagem')) {
      return 'A hospedagem padrão com certificado SSL (HTTPS) está inclusa nos planos de site. O registro e renovação do domínio próprio (.com.br ou .com) são pagos à parte diretamente ao provedor oficial (Registro.br).';
    }

    if (lower.includes('pagamento') || lower.includes('cartão') || lower.includes('cartao') || lower.includes('pix')) {
      return 'Não há cobrança recorrente automática no cartão. As condições são definidas com transparência conforme o serviço escolhido.';
    }

    const mentionedKey = normalizeServiceKey(cleanAnswer);
    const key = mentionedKey || normalizeServiceKey(selectedService);
    const info = (key ? OFFICIAL_CATALOG_KNOWLEDGE[key] : undefined) || OFFICIAL_CATALOG_KNOWLEDGE['site-essencial'];

    if (
      lower.includes('preço') ||
      lower.includes('preco') ||
      lower.includes('valor') ||
      lower.includes('quanto custa') ||
      lower.includes('mensalidade') ||
      lower.includes('investimento') ||
      lower.includes('custa')
    ) {
      if (key === 'catalogo-delivery') {
        return `O ${info.name} custa R$ 1.500 de criação + R$ 150/mês de manutenção (sem cobrança recorrente automática no cartão). Inclui ${info.scope} ${info.rules}`;
      }
      return `No ${info.name}, o valor oficial é ${info.price} (${info.maintenance}). Escopo: ${info.scope} ${info.rules}`;
    }

    if (currentStep === 0) {
      setFallbackStep(1);
      const insight = getNicheConsultingInsight(cleanAnswer, formData.companyName);
      return `Entendi perfeitamente! Para o seu segmento (${insight.nicheTitle}), a estrutura indicada é: ${insight.structure}.\n\nNo ${info.name}, o investimento é ${info.price}. Você já possui logotipo pronto ou deseja incluir a criação da marca?`;
    } else if (currentStep === 1) {
      setFallbackStep(2);
      return `Excelente. Já anotei essa preferência. Os detalhes de prazo e escopo são alinhados antes de qualquer contratação. Você gostaria de ir ao formulário para preparar o resumo do seu briefing?`;
    } else {
      setFallbackStep(3);
      return `Perfeito! Clique em "Enviar pedido de orçamento" abaixo para abrir o formulário oficial (/orcamento/) ou use "Resumo local (opcional)" para copiar o texto no navegador.`;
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
      const timeoutId = setTimeout(() => controller.abort(), 20000);

      const response = await fetch('/api/gemini/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          messages: history.map((m) => ({ sender: m.sender, text: m.text })),
          userMessage: latestUserMsg,
          selectedService: selectedService || 'Site Essencial',
          companyContext: {
            officialEmail: 'idcriacoes7@gmail.com',
            catalogKnowledge: OFFICIAL_CATALOG_KNOWLEDGE
          }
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
    const greeting = getInitialGreetingForService(serviceValue);
    setChatHistory((prev) => [
      ...prev,
      { sender: 'ai', text: greeting }
    ]);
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
    setActiveModel('');
    setAiStatus(isPrivatePreviewHost() ? 'gemini' : 'fallback');
    const initialGreeting = getInitialGreetingForService(selectedService || formData.preferredModel || '');
    setChatHistory([{ sender: 'ai', text: initialGreeting }]);
  };

  const generateBriefingSummary = () => {
    const lines = [
      `=== RESUMO DO BRIEFING - ID CRIAÇÕES ===`,
      `Empresa: ${formData.companyName || 'Não informada'}`,
      `Ramo de Atuação: ${formData.industry || 'Não informado'}`,
      `Serviço Selecionado: ${formData.preferredModel || selectedService || 'Não especificado'}`,
      `Objetivo Principal: ${formData.goal || 'Receber contatos no meu futuro site'}`,
      formData.notes ? `Observações e Preferências: ${formData.notes}` : null,
      `Contato Institucional: idcriacoes7@gmail.com`,
      `Canal de Atendimento: 100% Online · Nacional`,
      `Data: ${new Date().toLocaleDateString('pt-BR')}`
    ].filter(Boolean);

    return lines.join('\n');
  };

  const handleCopySummary = async () => {
    const summary = generateBriefingSummary();
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(summary);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = summary;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedSummary(true);
      setTimeout(() => setCopiedSummary(false), 3000);
    } catch {
      // Ignored
    }
  };

  const handleFormSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!formData.companyName.trim() || !formData.industry.trim()) return;

    // Only prepare local summary in browser state — do not create orders/records or send emails
    setFormSavedFeedback(true);
  };

  const activeServiceName = selectedService || formData.preferredModel || '';
  const orcamentoHref = buildOrcamentoUrl(activeServiceName);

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
                    Maia • Assistente Virtual da ID Criações
                  </h3>
                  <span className={`w-2 h-2 rounded-full ${aiStatus === 'gemini' ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                </div>
                <p className={`text-[11px] ${activeTheme.textMuted}`}>
                  {aiStatus === 'gemini'
                    ? `ID Criações • Atendimento Inteligente${activeModel ? ` (${activeModel})` : ''}`
                    : 'ID Criações • Atendimento Online Oficial'}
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
          <div className={`px-6 py-2.5 bg-black/10 border-b ${activeTheme.cardBorder} flex items-center justify-between gap-2 shrink-0 flex-wrap`}>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setBriefingMode('ai')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  briefingMode === 'ai'
                    ? `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} shadow-sm`
                    : `${activeTheme.textMuted} hover:${activeTheme.textPrimary}`
                }`}
              >
                Atendimento Maia
              </button>
              <button
                type="button"
                onClick={() => setBriefingMode('form')}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                  briefingMode === 'form'
                    ? `${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} shadow-sm`
                    : `${activeTheme.textMuted} hover:${activeTheme.textPrimary}`
                }`}
              >
                Resumo local (opcional)
              </button>
            </div>

            {selectedService && (
              <span className={`text-[11px] font-semibold ${activeTheme.accentText} truncate max-w-[280px]`}>
                Plano: {selectedService}
              </span>
            )}
          </div>

          {/* Content Area */}
          <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
            {briefingMode === 'ai' ? (
              <>
                {/* Service Context Selector Pills */}
                <div className={`p-3.5 rounded-2xl ${activeTheme.cardBgSubtle} border ${activeTheme.cardBorder}`}>
                  <span className={`text-[11px] font-bold ${activeTheme.textMuted} block mb-2`}>
                    Serviço em foco para este atendimento:
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {SERVICE_OPTIONS.map((service) => {
                      const isSelected =
                        selectedService === service.value ||
                        (Boolean(selectedService) && normalizeServiceKey(selectedService) === service.id);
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
                        {isAi && (
                          <span className={`text-[10px] px-1 ${activeTheme.textMuted}`}>
                            {msg.source === 'gemini'
                              ? `Maia IA (${msg.model || 'Gemini'})`
                              : 'Atendimento ID Criações'}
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
                      <span className="animate-pulse">Maia está digitando...</span>
                    </div>
                  </div>
                )}

                {/* Quick actions below chat replies */}
                {chatHistory.length > 1 && !isAiTyping && (
                  <div className="pt-2 flex justify-start gap-2 flex-wrap">
                    <a
                      href={orcamentoHref}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} ${activeTheme.accentShadow} transition-all cursor-pointer`}
                    >
                      <ExternalLink size={14} />
                      <span>Enviar pedido de orçamento</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => setBriefingMode('form')}
                      className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold border ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryBorder} ${activeTheme.textSecondary} hover:border-current transition-all cursor-pointer`}
                    >
                      <FileText size={14} />
                      <span>Resumo local (opcional)</span>
                    </button>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </>
            ) : (
              /* LOCAL SUMMARY MODE (Browser-only text preparation — clearly distinct from /orcamento/ submission) */
              <div className="space-y-5">
                <div className={`p-4 rounded-2xl ${activeTheme.cardBgSubtle} border ${activeTheme.cardBorder} flex flex-col sm:flex-row sm:items-center justify-between gap-3`}>
                  <p className={`text-xs ${activeTheme.textSecondary} leading-relaxed`}>
                    Para enviar sua solicitação pelo site, abra o formulário oficial. Esta aba prepara apenas um resumo local no navegador (sem envio).
                  </p>
                  <a
                    href={orcamentoHref}
                    className={`shrink-0 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} ${activeTheme.accentShadow} transition-all`}
                  >
                    <ExternalLink size={14} />
                    <span>Enviar pedido de orçamento</span>
                  </a>
                </div>

                {formSavedFeedback ? (
                  <div className="p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 space-y-4">
                    <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                      <Info size={18} />
                      <span>Resumo preparado localmente (ainda não enviado)</span>
                    </div>
                    <p className={`text-xs ${activeTheme.textSecondary} leading-relaxed`}>
                      Este resumo foi preparado apenas no seu navegador e <strong>não foi enviado</strong> nem registrado em servidor. Para enviar pelo formulário do site, use <strong>Enviar pedido de orçamento</strong>, ou copie o texto / abra um rascunho de e-mail para <strong>idcriacoes7@gmail.com</strong>.
                    </p>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-2">
                      <a
                        href={orcamentoHref}
                        className={`flex-1 py-3 px-4 rounded-xl text-xs font-black ${activeTheme.accentBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} flex items-center justify-center gap-2 shadow-sm`}
                      >
                        <ExternalLink size={14} />
                        <span>Enviar pedido de orçamento</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleCopySummary}
                        className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} flex items-center justify-center gap-2 cursor-pointer hover:border-current`}
                      >
                        {copiedSummary ? <Check size={14} /> : <Copy size={14} />}
                        <span>{copiedSummary ? 'Resumo copiado!' : 'Copiar resumo'}</span>
                      </button>

                      <a
                        href={`mailto:idcriacoes7@gmail.com?subject=${encodeURIComponent(`Briefing ID Criações - ${formData.companyName || 'Novo Projeto'}`)}&body=${encodeURIComponent(generateBriefingSummary())}`}
                        className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryText} border ${activeTheme.btnSecondaryBorder} flex items-center justify-center gap-2 cursor-pointer hover:border-current`}
                      >
                        <Mail size={14} />
                        <span>Abrir rascunho de e-mail</span>
                      </a>
                    </div>

                    <div className="pt-2 text-center">
                      <button
                        type="button"
                        onClick={() => setFormSavedFeedback(false)}
                        className={`text-xs underline ${activeTheme.textMuted} hover:${activeTheme.textPrimary} cursor-pointer`}
                      >
                        Editar dados do resumo
                      </button>
                    </div>
                  </div>
                ) : (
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
                        <span>Objetivo do Projeto</span>
                      </label>
                      <select
                        value={formData.goal || 'Receber contatos no meu futuro site'}
                        onChange={(e) => setFormData({ ...formData, goal: e.target.value })}
                        className={`w-full px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} text-xs sm:text-sm outline-none`}
                      >
                        <option value="Receber contatos no meu futuro site">Receber contatos no meu futuro site</option>
                        <option value="Agendar consultas e atendimentos">Agendar consultas e atendimentos</option>
                        <option value="Vender produtos e cardápio de entregas">Vender produtos e cardápio de entregas</option>
                        <option value="Apresentar portfólio institucional">Apresentar portfólio institucional</option>
                        <option value="Fortalecer presença e autoridade da marca">Fortalecer presença e autoridade da marca</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className={`text-xs font-bold ${activeTheme.textPrimary} flex items-center gap-1.5`}>
                        <PenTool size={14} className={activeTheme.accentText} />
                        <span>Observações / Preferências / Cores</span>
                      </label>
                      <textarea
                        rows={3}
                        placeholder="Ex: Tons de azul e dourado; já possuo logotipo em PNG; foco em clientes locais..."
                        value={formData.notes}
                        onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                        className={`w-full px-4 py-3 rounded-xl ${activeTheme.inputBg} border ${activeTheme.inputBorder} ${activeTheme.inputText} text-xs sm:text-sm outline-none resize-none`}
                      />
                    </div>

                    <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-zinc-200/20 dark:border-zinc-800/40 flex items-start gap-2.5 text-xs">
                      <Info size={15} className={`${activeTheme.accentText} shrink-0 mt-0.5`} />
                      <span className={activeTheme.textMuted}>
                        Este formulário prepara o resumo apenas no navegador (não envia nem grava pedido). Em seguida, você poderá copiar o resumo ou abrir um rascunho para <strong>idcriacoes7@gmail.com</strong>.
                      </span>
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
                      <FileText size={16} />
                      <span>Preparar resumo</span>
                    </button>
                  </form>
                )}
              </div>
            )}
          </div>

          {/* Footer Input Bar + Direct Budget Action (only in AI mode) */}
          {briefingMode === 'ai' && (
            <div className={`p-4 border-t ${activeTheme.cardBorder} bg-black/10 shrink-0 space-y-2.5`}>
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2">
                <a
                  href={orcamentoHref}
                  className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-black ${activeTheme.accentBg} ${activeTheme.accentHoverBg} ${activeTheme.isLight ? 'text-white' : 'text-zinc-950'} ${activeTheme.accentShadow} transition-all`}
                >
                  <ExternalLink size={14} />
                  <span>Enviar pedido de orçamento</span>
                </a>
                <button
                  type="button"
                  onClick={() => setBriefingMode('form')}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-[11px] font-semibold border ${activeTheme.btnSecondaryBg} ${activeTheme.btnSecondaryBorder} ${activeTheme.textMuted} hover:${activeTheme.textPrimary} transition-all cursor-pointer`}
                >
                  <FileText size={13} />
                  <span>Resumo local (opcional)</span>
                </button>
              </div>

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
                      ? `Tire suas dúvidas sobre o ${selectedService}...`
                      : 'Digite sua dúvida ou conte sobre o que sua empresa precisa...'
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

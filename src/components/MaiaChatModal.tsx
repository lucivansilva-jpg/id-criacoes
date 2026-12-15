import { maiaReply, startMaia } from './maiaConversation';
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
  const [conversation, setConversation] = useState(() => startMaia(topic));
  const [chatInput, setChatInput] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(false);
  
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

  useEffect(() => {
    setConversation(startMaia(topic));
    setChatHistory([{sender:'ai', text:greeting}]);
    setChatInput('');
  }, [topic, greeting]);

  const handleUserAnswer = (answerText: string) => {
    const cleanAnswer = answerText.trim();
    if (!cleanAnswer) return;
    const {state, reply} = maiaReply(conversation, cleanAnswer);
    setConversation(state);
    setChatHistory(prev => [...prev, { sender: 'user', text: cleanAnswer }, { sender: 'ai', text: reply }]);
    setChatInput('');
    speakText(reply);
  };

  const restartChat = () => {
    setConversation(startMaia(topic));
    setChatInput('');
    setChatHistory([{ sender: 'ai', text: greeting }]);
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
                  disabled={!chatInput.trim()}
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

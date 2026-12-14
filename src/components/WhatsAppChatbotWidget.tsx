import { useEffect, useRef, useState } from 'react';
import {
  Brain,
  ExternalLink,
  FileText,
  MapPin,
  MessageCircle,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';
import type {
  BotMode,
  ChatOptionButton,
  ChatReplyPayload,
  ClockSimulationMode,
  MLClassificationResult,
} from '../types/idc';

interface UiChatMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  time: string;
  attachment?: ChatReplyPayload['messages'][0]['attachment'];
  mlInsight?: MLClassificationResult;
}

interface WhatsAppChatbotWidgetProps {
  isOpen: boolean;
  onToggleOpen: (open: boolean) => void;
  showInternalTools: boolean;
  externalTriggerMessage: string | null;
  onClearExternalTrigger: () => void;
  botMode: BotMode;
  onBotModeChange: (mode: BotMode) => void;
  clockMode: ClockSimulationMode;
  onClockModeChange: (mode: ClockSimulationMode) => void;
  onOpenCareerPdfBySlug: (slug: string) => void;
  onDataMutated: () => void;
}

function nowTimeShort(): string {
  return new Date().toLocaleTimeString('es-PE', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
}

function formatWhatsAppText(text: string) {
  const lines = text.split('\n');
  return lines.map((line, lIdx) => {
    const parts = line.split(/(\*[^*]+\*)/g);
    return (
      <span key={lIdx} className="block min-h-[1.15em]">
        {parts.map((part, pIdx) => {
          if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
            return (
              <strong key={pIdx} className="font-semibold text-slate-950">
                {part.slice(1, -1)}
              </strong>
            );
          }
          return <span key={pIdx}>{part}</span>;
        })}
      </span>
    );
  });
}

const INITIAL_WELCOME: UiChatMessage = {
  id: 'init-1',
  sender: 'bot',
  time: nowTimeShort(),
  text:
    '¡Hola! Bienvenido al asistente oficial de WhatsApp del *Instituto de Diseño y Comunicación (IDC)*.\n\n' +
    'Por favor selecciona una opción o escribe tu consulta:\n' +
    '1️⃣ *Postulante* (Quiero estudiar en IDC)\n' +
    '2️⃣ *Estudiante* (Matrícula, Q10, trámites)\n' +
    '3️⃣ *Egresado* (Titulación y bolsa laboral)\n' +
    '4️⃣ *Información general* (Sede, horarios y canales)',
};

const INITIAL_OPTIONS: ChatOptionButton[] = [
  { id: 'm1', label: '1 · Postulante', value: '1' },
  { id: 'm2', label: '2 · Estudiante', value: '2' },
  { id: 'm3', label: '3 · Egresado', value: '3' },
  { id: 'm4', label: '4 · Info General', value: '4' },
];

export function WhatsAppChatbotWidget({
  isOpen,
  onToggleOpen,
  showInternalTools,
  externalTriggerMessage,
  onClearExternalTrigger,
  botMode,
  onBotModeChange,
  clockMode,
  onClockModeChange,
  onOpenCareerPdfBySlug,
  onDataMutated,
}: WhatsAppChatbotWidgetProps) {
  const [sessionId, setSessionId] = useState(
    () => `web-${Math.random().toString(36).slice(2, 9)}`
  );
  const [messages, setMessages] = useState<UiChatMessage[]>([INITIAL_WELCOME]);
  const [quickReplies, setQuickReplies] = useState<ChatOptionButton[]>(INITIAL_OPTIONS);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [showMlInspector, setShowMlInspector] = useState(false);
  const [scheduleInfo, setScheduleInfo] = useState<{
    isActive: boolean;
    shiftLabel: string;
    currentLimaTime: string;
  }>({
    isActive: true,
    shiftLabel: 'Evaluando horario del servidor...',
    currentLimaTime: '',
  });
  const [stepLabel, setStepLabel] = useState('menu_principal');
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setShowMlInspector(showInternalTools);
  }, [showInternalTools]);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((data) => {
        if (data?.schedule) {
          setScheduleInfo(data.schedule);
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isOpen]);

  const sendMessage = async (textToSend: string) => {
    const trimmed = textToSend.trim();
    if (!trimmed || isSending) return;

    const userMsg: UiChatMessage = {
      id: `u-${Date.now()}-${Math.random()}`,
      sender: 'user',
      text: trimmed,
      time: nowTimeShort(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsSending(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          sessionId,
          message: trimmed,
          botMode,
          clockMode,
        }),
      });
      const data = (await res.json()) as ChatReplyPayload & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'No se pudo procesar el mensaje.');
      }

      const botMsgs: UiChatMessage[] = data.messages.map((m, idx) => ({
        id: `b-${Date.now()}-${idx}`,
        sender: 'bot',
        text: m.text,
        time: nowTimeShort(),
        attachment: m.attachment,
        mlInsight: idx === 0 ? data.mlInsight : undefined,
      }));

      setMessages((prev) => [...prev, ...botMsgs]);
      setQuickReplies(data.quickReplies || []);
      setScheduleInfo(data.schedule);
      setStepLabel(data.step);

      if (data.createdLead || data.createdTicket || data.mlInsight) {
        onDataMutated();
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Error de conexión con el servidor.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          sender: 'bot',
          text: `⚠️ ${msg}`,
          time: nowTimeShort(),
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  useEffect(() => {
    if (isOpen && externalTriggerMessage) {
      const msg = externalTriggerMessage;
      onClearExternalTrigger();
      void sendMessage(msg);
    }
  }, [isOpen, externalTriggerMessage]);

  const handleReset = async () => {
    await fetch('/api/chat/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sessionId }),
    }).catch(() => {});
    setSessionId(`web-${Math.random().toString(36).slice(2, 9)}`);
    setMessages([{ ...INITIAL_WELCOME, time: nowTimeShort() }]);
    setQuickReplies(INITIAL_OPTIONS);
    setStepLabel('menu_principal');
  };

  return (
    <>
      {/* Botón flotante de WhatsApp */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => onToggleOpen(true)}
          className="fixed right-4 bottom-4 z-40 flex items-center gap-2 rounded-full bg-[#25D366] px-4 py-3 text-sm font-bold text-slate-950 shadow-lg transition-transform duration-150 hover:scale-[1.03] hover:bg-[#20BD5A] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#075E54] sm:right-5 sm:bottom-5 sm:px-5 sm:py-3.5"
          aria-label="Abrir Chatbot WhatsApp IDC"
        >
          <MessageCircle className="h-5 w-5 fill-slate-950/10" />
          <span className="whitespace-nowrap">WhatsApp IDC</span>
        </button>
      )}

      {/* Ventana interactiva WhatsApp Business IDC (pantalla completa en celular, flotante en escritorio) */}
      {isOpen && (
        <aside
          className="fixed inset-0 z-50 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#EFEAE2] shadow-2xl sm:inset-auto sm:right-4 sm:bottom-4 sm:h-[min(640px,calc(100dvh-2rem))] sm:w-[min(410px,calc(100vw-2rem))] sm:rounded-2xl sm:border sm:border-slate-300"
          aria-label="Chatbot WhatsApp Institucional IDC"
        >
          {/* Cabecera WhatsApp Business */}
          <div className="flex items-center justify-between bg-[#075E54] px-4 py-3 text-white">
            <div className="flex min-w-0 items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-xs font-extrabold text-[#075E54]">
                IDC
              </div>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold">IDC WhatsApp Oficial</p>
                <p className="truncate font-mono text-[11px] text-emerald-100">
                  +51 951 938 932 · {scheduleInfo.isActive ? 'En turno' : 'Fuera de horario'}
                </p>
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              {showInternalTools && (
                <button
                  type="button"
                  onClick={() => setShowMlInspector((v) => !v)}
                  className={`rounded-md px-2 py-1.5 text-[11px] font-medium transition-colors ${
                    showMlInspector
                      ? 'bg-white/20 text-white'
                      : 'text-emerald-100 hover:bg-white/10'
                  }`}
                  title="Mostrar u ocultar análisis de ML/IA en el chat"
                  aria-label="Alternar inspector ML"
                >
                  <Brain className="inline h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleReset}
                className="rounded-md p-2 text-emerald-100 transition-colors hover:bg-white/10 hover:text-white"
                title="Reiniciar conversación"
                aria-label="Reiniciar conversación"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onToggleOpen(false)}
                className="rounded-md p-2 text-emerald-100 transition-colors hover:bg-white/10 hover:text-white"
                title="Minimizar chat"
                aria-label="Cerrar chat"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Barra de herramientas internas (solo visible cuando el modo docente/admin está activo) */}
          {showInternalTools ? (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-300/80 bg-white px-3 py-2 text-[11px] text-slate-700">
              <div className="flex items-center gap-1.5">
                <label htmlFor="chat-bot-mode" className="font-semibold text-slate-500">
                  Motor:
                </label>
                <select
                  id="chat-bot-mode"
                  value={botMode}
                  onChange={(e) => onBotModeChange(e.target.value as BotMode)}
                  className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-medium text-slate-800"
                >
                  <option value="hibrido">Híbrido (ML + Gemini)</option>
                  <option value="ml_local">ML Local (TF-IDF + NB)</option>
                  <option value="gemini">Solo Gemini AI</option>
                </select>
              </div>

              <select
                aria-label="Simular hora del servidor"
                value={clockMode}
                onChange={(e) => onClockModeChange(e.target.value as ClockSimulationMode)}
                className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-medium text-slate-800"
              >
                <option value="live">Reloj servidor real</option>
                <option value="turno1">Turno 1 (10:30)</option>
                <option value="turno2">Turno 2 (19:00)</option>
                <option value="fuera_horario">Fuera horario (22:30)</option>
                <option value="fin_semana">Sábado (11:00)</option>
              </select>
            </div>
          ) : (
            <div className="flex items-center justify-between border-b border-slate-300/80 bg-white px-3 py-1.5 text-[11px] text-slate-600">
              <span>Asistente automatizado IDC · Respuesta inmediata</span>
              <a
                href="https://wa.me/51951938932"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-semibold text-[#075E54] hover:underline"
              >
                App WhatsApp
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          )}

          {/* Lista de mensajes */}
          <div className="flex-1 space-y-3 overflow-y-auto px-3.5 py-3">
            {showInternalTools && (
              <div className="mx-auto w-fit rounded-lg bg-[#FFF4D6] px-3 py-1 text-center text-[11px] font-medium text-slate-700 shadow-xs">
                Estado flujo: <span className="font-mono">{stepLabel}</span>
              </div>
            )}

            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${
                  msg.sender === 'user' ? 'items-end' : 'items-start'
                }`}
              >
                <div
                  className={`max-w-[88%] break-words rounded-xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-xs ${
                    msg.sender === 'user'
                      ? 'rounded-tr-none bg-[#D9FDD3] text-slate-900'
                      : 'rounded-tl-none bg-white text-slate-800'
                  }`}
                >
                  <div className="space-y-0.5">{formatWhatsAppText(msg.text)}</div>

                  {msg.attachment && (
                    <div className="mt-2.5 rounded-lg border border-slate-200 bg-slate-50 p-2.5">
                      <p className="text-xs font-bold text-[#0B2545]">{msg.attachment.title}</p>
                      <p className="mt-0.5 text-[11px] text-slate-600">{msg.attachment.subtitle}</p>
                      {msg.attachment.type === 'career_pdf' && msg.attachment.careerSlug && (
                        <button
                          type="button"
                          onClick={() => onOpenCareerPdfBySlug(msg.attachment!.careerSlug!)}
                          className="mt-2 inline-flex items-center gap-1.5 rounded bg-[#0B2545] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#133866]"
                        >
                          <FileText className="h-3 w-3" />
                          Abrir Plan de Estudios PDF
                        </button>
                      )}
                      {(msg.attachment.type === 'maps_link' ||
                        msg.attachment.type === 'q10_link') &&
                        msg.attachment.url && (
                          <a
                            href={msg.attachment.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="mt-2 inline-flex items-center gap-1.5 rounded bg-[#075E54] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#064E46]"
                          >
                            <MapPin className="h-3 w-3" />
                            Abrir enlace oficial
                          </a>
                        )}
                    </div>
                  )}

                  <p className="mt-1 text-right font-mono text-[10px] text-slate-400">
                    {msg.time}
                  </p>
                </div>

                {/* Inspector ML/IA opcional debajo de respuestas clasificadas */}
                {showInternalTools && showMlInspector && msg.mlInsight && (
                  <div className="mt-1 max-w-[88%] break-words rounded-lg border border-slate-300/80 bg-slate-900 px-3 py-2 text-[11px] text-slate-200">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-semibold text-emerald-400">
                        {msg.mlInsight.engineUsed}
                      </span>
                      <span className="font-mono text-slate-300">
                        Conf: {(msg.mlInsight.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-300">
                      Intención:{' '}
                      <span className="font-mono text-white">{msg.mlInsight.intent}</span>
                    </p>
                    {msg.mlInsight.geminiReasoning && (
                      <p className="mt-0.5 text-slate-400">{msg.mlInsight.geminiReasoning}</p>
                    )}
                    {msg.mlInsight.geminiError && (
                      <p className="mt-0.5 text-amber-300">
                        Respaldo local activo (API Gemini sin cuota/clave).
                      </p>
                    )}
                  </div>
                )}
              </div>
            ))}

            {isSending && (
              <div className="w-fit rounded-xl rounded-tl-none bg-white px-3.5 py-2 text-xs text-slate-500 shadow-xs">
                Procesando respuesta...
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {/* Botones de respuesta rápida */}
          {quickReplies.length > 0 && (
            <div className="flex flex-wrap gap-1.5 border-t border-slate-300/70 bg-[#F7F5F0] px-3 py-2">
              {quickReplies.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  disabled={isSending}
                  onClick={() => void sendMessage(opt.value)}
                  className="max-w-full rounded-lg border border-[#128C7E]/40 bg-white px-2.5 py-1.5 text-left text-xs font-semibold text-[#075E54] transition-colors hover:bg-emerald-50 disabled:opacity-50"
                >
                  {opt.label}
                </button>
              ))}
            </div>
          )}

          {/* Barra de escritura */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void sendMessage(input);
            }}
            className="flex items-center gap-2 border-t border-slate-300 bg-[#F0F2F5] px-3 py-2.5"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe un mensaje o marca 1, 2, 3, 4..."
              className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#075E54] focus:outline-none"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#075E54] text-white transition-colors hover:bg-[#064E46] disabled:opacity-40"
              aria-label="Enviar mensaje"
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}

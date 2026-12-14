import { useEffect, useState } from 'react';
import { Brain, Check, Code2, Copy, EyeOff, MessageSquare, Send } from 'lucide-react';
import type { BotMode, MLClassificationResult } from '../types/idc';

interface MlLabAndSnippetProps {
  botMode: BotMode;
  onBotModeChange: (mode: BotMode) => void;
  onHideInternalTools: () => void;
}

interface CorpusIntent {
  intent: string;
  label: string;
  sampleCount: number;
  samples: string[];
}

const SAMPLE_TEST_QUERIES = [
  'Quiero estudiar diseño de modas cuánto cuesta la pensión',
  'Soy alumno y no recuerdo cómo entrar a Q10 para ver mis notas',
  'Dónde queda el instituto y hasta qué hora atiende secretaría',
  'Soy egresado y necesito sacar mi título profesional',
  'Venden cámaras réflex usadas en el instituto?',
];

const EMBEDDABLE_WIDGET_CODE = `<!-- Widget Botón Flotante WhatsApp IDC (+51 951 938 932) -->
<!-- Pegar antes de </body> en https://idc.edu.pe/web/ -->
<style>
  .idc-wa-float {
    position: fixed; right: 20px; bottom: 20px; z-index: 9999;
    display: inline-flex; align-items: center; gap: 10px;
    background: #25D366; color: #0B2545; font-family: system-ui, sans-serif;
    font-weight: 700; font-size: 14px; text-decoration: none;
    padding: 12px 20px; border-radius: 9999px;
    box-shadow: 0 10px 25px rgba(0, 0, 0, 0.18);
    transition: transform 0.18s ease, background 0.18s ease;
  }
  .idc-wa-float:hover { transform: translateY(-2px); background: #20BD5A; }
</style>
<a class="idc-wa-float"
   href="https://wa.me/51951938932?text=Hola%20IDC%2C%20deseo%20informaci%C3%B3n%20sobre%20carreras%20y%20admisi%C3%B3n."
   target="_blank" rel="noopener noreferrer"
   aria-label="Chatear por WhatsApp con el Instituto IDC">
  <span>WhatsApp IDC</span>
</a>`;

export function MlLabAndSnippet({
  botMode,
  onBotModeChange,
  onHideInternalTools,
}: MlLabAndSnippetProps) {
  const [query, setQuery] = useState(SAMPLE_TEST_QUERIES[0]);
  const [result, setResult] = useState<MLClassificationResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [corpus, setCorpus] = useState<CorpusIntent[]>([]);
  const [copied, setCopied] = useState(false);
  const [hasWhatsAppCloudConfig, setHasWhatsAppCloudConfig] = useState(false);

  const webhookUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/api/whatsapp/webhook`
      : '/api/whatsapp/webhook';

  useEffect(() => {
    fetch('/api/ml/corpus')
      .then((r) => r.json())
      .then((d) => {
        if (Array.isArray(d?.intents)) setCorpus(d.intents);
      })
      .catch(() => {});

    fetch('/api/health')
      .then((r) => r.json())
      .then((d) => {
        setHasWhatsAppCloudConfig(Boolean(d?.hasWhatsAppCloudConfig));
      })
      .catch(() => {});
  }, []);

  const analyzeQuery = async (textToAnalyze: string) => {
    const trimmed = textToAnalyze.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const res = await fetch('/api/ml/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: trimmed, botMode }),
      });
      const data = (await res.json()) as MLClassificationResult;
      setResult(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void analyzeQuery(SAMPLE_TEST_QUERIES[0]);
  }, []);

  const handleCopySnippet = async () => {
    await navigator.clipboard.writeText(EMBEDDABLE_WIDGET_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:space-y-10 sm:px-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 sm:flex-row sm:items-end">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#B91C1C]">
            Arquitectura Híbrida · Inteligencia Artificial & Machine Learning
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0B2545] sm:text-3xl">
            Laboratorio de Clasificación NLU y Código Embebible
          </h1>
          <p className="mt-1.5 max-w-3xl text-sm text-slate-600">
            Evalúa cómo el motor combina un clasificador local supervisado (TF-IDF + Similitud del
            Coseno + Multinomial Naive Bayes) con desambiguación semántica mediante Gemini AI.
          </p>
        </div>

        <button
          type="button"
          onClick={onHideInternalTools}
          className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 sm:w-auto"
        >
          <EyeOff className="h-3.5 w-3.5" />
          Ocultar Consola e IA
        </button>
      </div>

      {/* Probador interactivo de ML */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-8">
        <div className="min-w-0 space-y-5 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0B2545]">
              <Brain className="h-4 w-4 text-[#B91C1C]" />
              Probador de Intenciones en Vivo
            </h2>
            <select
              value={botMode}
              onChange={(e) => onBotModeChange(e.target.value as BotMode)}
              className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-800"
            >
              <option value="hibrido">Modo Híbrido (ML + Gemini)</option>
              <option value="ml_local">Solo ML Local (Offline)</option>
              <option value="gemini">Solo Gemini AI</option>
            </select>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              void analyzeQuery(query);
            }}
            className="space-y-3"
          >
            <textarea
              rows={3}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Escribe una frase como lo haría un postulante o estudiante..."
              className="w-full rounded-lg border border-slate-300 p-3 text-sm focus:border-[#0B2545] focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#133866] disabled:opacity-50 sm:w-auto"
            >
              <Send className="h-4 w-4" />
              {loading ? 'Clasificando...' : 'Evaluar con Motor Híbrido'}
            </button>
          </form>

          <div>
            <p className="text-xs font-semibold text-slate-500">Frases rápidas de demostración:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SAMPLE_TEST_QUERIES.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => {
                    setQuery(sample);
                    void analyzeQuery(sample);
                  }}
                  className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-100"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Salida de predicción */}
        <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6 lg:col-span-6">
          <h2 className="text-base font-bold text-[#0B2545]">Resultado de Clasificación</h2>
          {result ? (
            <div className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">Intención predicha</p>
                  <p className="mt-0.5 break-all font-mono text-sm font-bold text-[#0B2545]">
                    {result.intent}
                  </p>
                  <p className="text-xs text-slate-600">{result.label}</p>
                </div>
                <div className="min-w-0">
                  <p className="text-xs text-slate-500">Confianza / Motor</p>
                  <p className="mt-0.5 font-mono text-xl font-bold text-[#16A34A] tabular-nums">
                    {(result.confidence * 100).toFixed(1)}%
                  </p>
                  <p className="text-[11px] text-slate-600">{result.engineUsed}</p>
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold text-slate-600">
                  Distribución Top-3 de Probabilidades
                </p>
                <div className="mt-2 space-y-2.5">
                  {result.probabilities.map((p) => (
                    <div key={p.intent}>
                      <div className="flex justify-between gap-2 text-xs">
                        <span className="truncate font-mono text-slate-800">{p.intent}</span>
                        <span className="font-mono font-semibold text-slate-700 tabular-nums shrink-0">
                          {(p.score * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                        <div
                          className="h-full bg-[#0B2545]"
                          style={{ width: `${Math.min(100, Math.round(p.score * 100))}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 text-xs sm:grid-cols-2">
                <div className="break-words">
                  <span className="font-semibold text-slate-500">Tokens (Stemming): </span>
                  <span className="font-mono text-slate-800">
                    {result.matchedTokens.length > 0 ? result.matchedTokens.join(', ') : 'ninguno'}
                  </span>
                </div>
                <div className="break-words">
                  <span className="font-semibold text-slate-500">Entidades NER: </span>
                  <span className="font-mono text-slate-800">
                    DNI={result.extractedDni || 'N/A'} · Carrera={result.extractedCareer || 'N/A'}
                  </span>
                </div>
              </div>

              {result.geminiReasoning && (
                <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                  <span className="font-semibold text-[#0B2545]">Razonamiento Gemini AI: </span>
                  {result.geminiReasoning}
                </div>
              )}
              {result.geminiError && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  <span className="font-semibold">Respaldo ML local activo: </span>
                  la API de Gemini requiere clave/facturación en este entorno.
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      {/* Explicación de integración real con WhatsApp Business Cloud API */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="flex items-center gap-2 text-base font-bold text-[#0B2545]">
          <MessageSquare className="h-4 w-4 text-[#16A34A]" />
          ¿Por qué el enlace wa.me/51951938932 no responde automáticamente aún en la app de WhatsApp?
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-slate-600">
          El enlace <span className="font-mono font-semibold">wa.me/51951938932</span> abre la app
          de WhatsApp Business instalada en el teléfono +51 951 938 932. Para que Meta reenvíe los
          mensajes recibidos hacia nuestro servidor y el bot responda dentro de WhatsApp real, el
          número debe vincularse en <strong>Meta Business Manager (WhatsApp Cloud API)</strong>{' '}
          (pág. 11 de tu especificación). El chatbot interactivo de esta web ya ejecuta exactamente
          ese motor.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs sm:grid-cols-2">
          <div className="min-w-0">
            <p className="font-semibold text-slate-500">Endpoint Webhook listo en el servidor</p>
            <p className="mt-1 break-all font-mono font-semibold text-[#0B2545]">{webhookUrl}</p>
          </div>
          <div>
            <p className="font-semibold text-slate-500">Estado de credenciales Meta Cloud API</p>
            <p
              className={`mt-1 font-mono font-semibold ${
                hasWhatsAppCloudConfig ? 'text-[#16A34A]' : 'text-amber-700'
              }`}
            >
              {hasWhatsAppCloudConfig
                ? 'Conectado (WHATSAPP_ACCESS_TOKEN detectado)'
                : 'Pendiente (Modo simulador web activo)'}
            </p>
          </div>
        </div>
      </div>

      {/* Snippet embebible para idc.edu.pe/web/ */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <h2 className="flex items-center gap-2 text-base font-bold text-[#0B2545]">
              <Code2 className="h-4 w-4 shrink-0 text-[#16A34A]" />
              Código del Botón WhatsApp para insertar en idc.edu.pe/web/
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Fragmento HTML/CSS ligero configurado con el número oficial{' '}
              <span className="font-mono font-semibold">+51 951 938 932</span>.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleCopySnippet()}
            className="inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white hover:bg-[#133866] sm:w-auto"
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copiado al portapapeles' : 'Copiar código HTML'}
          </button>
        </div>

        <pre className="mt-4 max-w-full overflow-x-auto rounded-xl bg-slate-950 p-4 font-mono text-xs leading-relaxed text-slate-200">
          <code>{EMBEDDABLE_WIDGET_CODE}</code>
        </pre>
      </div>

      {/* Corpus de entrenamiento ML */}
      <div className="min-w-0 rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
        <h2 className="text-base font-bold text-[#0B2545]">
          Dataset de Entrenamiento Supervisado ({corpus.length} clases de intención)
        </h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-2.5">Intent ID</th>
                <th className="px-4 py-2.5">Etiqueta</th>
                <th className="px-4 py-2.5 text-right">Muestras</th>
                <th className="px-4 py-2.5">Ejemplos representativos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {corpus.map((c) => (
                <tr key={c.intent}>
                  <td className="px-4 py-2.5 font-mono font-semibold text-[#0B2545]">
                    {c.intent}
                  </td>
                  <td className="px-4 py-2.5 text-slate-800">{c.label}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {c.sampleCount}
                  </td>
                  <td className="px-4 py-2.5 text-slate-600">
                    {c.samples.slice(0, 2).join(' · ')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

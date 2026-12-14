import { GoogleGenAI, Type } from '@google/genai';
import type { BotMode, IntentProbability, MLClassificationResult } from '../src/types/idc.ts';

export interface IntentMeta {
  intent: string;
  label: string;
  samples: string[];
}

export const IDC_INTENT_CORPUS: IntentMeta[] = [
  {
    intent: 'saludo',
    label: 'Saludo y Menú Principal',
    samples: [
      'hola buenas tardes',
      'buenos dias idc',
      'hola quiero informacion',
      'menu principal inicio',
      'buenas noches empezar chat',
      'hola que tal necesito ayuda',
      'volver al menu de bienvenida',
    ],
  },
  {
    intent: 'postulante_carreras',
    label: 'Postulante · Carreras y Plan de Estudios',
    samples: [
      'que carreras tienen en idc',
      'quiero estudiar diseno publicitario',
      'informacion sobre diseno de modas',
      'cuanto dura la carrera de diseno de interiores',
      'plan de estudios comunicacion audiovisual',
      'malla curricular pdf de carreras',
      'perfil de egreso y titulo a nombre de la nacion',
      'soy postulante quiero ver las carreras profesionales',
      'me interesa estudiar diseno grafico o publicidad',
    ],
  },
  {
    intent: 'postulante_admision',
    label: 'Postulante · Admisión y Fechas',
    samples: [
      'cuando es el examen de admision',
      'como puedo postular al instituto',
      'requisitos para el proceso de admision',
      'hasta cuando hay inscripciones para postulantes',
      'fechas de admision 2026',
      'quiero inscribirme como postulante',
      'examen de ingreso modalidad ordinaria',
      'cuando comienzan las clases para ingresantes',
    ],
  },
  {
    intent: 'postulante_costos',
    label: 'Postulante · Costos y Pensiones',
    samples: [
      'cuanto cuesta la mensualidad en idc',
      'cual es el precio de la pension mensual',
      'es un instituto publico o gratuito',
      'cuanto se paga por derecho de admision',
      'costo de la carpeta de postulante e inscripcion',
      'se paga mensualidad o solo matricula',
      'tarifa para postular a diseno',
    ],
  },
  {
    intent: 'estudiante_matricula',
    label: 'Estudiante · Matrícula y Cronograma',
    samples: [
      'soy estudiante quiero saber cuando empieza la matricula',
      'cronograma de matricula ciclo regular',
      'como hago mi matricula de este ciclo',
      'fechas para alumnos rezagados matricula extemporanea',
      'validar mi dni de estudiante matriculado',
      'quiero ver mi estado de matricula y ciclo',
      'reserva de matricula para alumnos',
    ],
  },
  {
    intent: 'estudiante_q10',
    label: 'Estudiante · Plataforma Q10 y Aulas',
    samples: [
      'como entro a la plataforma q10',
      'no puedo ingresar a mi aula virtual q10',
      'donde veo mis notas y horarios en q10',
      'olvide mi contrasena de q10 academico',
      'enlace para entrar a q10 idc',
      'campus virtual y aulas asignadas',
      'soporte q10 para estudiantes',
    ],
  },
  {
    intent: 'estudiante_tramites',
    label: 'Estudiante · Trámites TUPA y Pagos',
    samples: [
      'necesito una constancia de estudios',
      'cuanto cuesta un certificado de notas por ciclo',
      'requisitos para convalidacion de cursos',
      'tarifario tupa de tramites academicos',
      'donde pago la matricula y cuentas del banco',
      'horario de caja y mesa de partes para pagos',
      'solicitar traslado interno o certificado',
    ],
  },
  {
    intent: 'egresado_titulacion',
    label: 'Egresado · Titulación y Bolsa de Trabajo',
    samples: [
      'soy egresado quiero saber como titularme',
      'requisitos para el tramite de titulacion',
      'cuanto cuesta la carpeta de titulo profesional',
      'entrega de carpetas para egresados',
      'tienen bolsa de trabajo o convenios de practicas',
      'ofertas laborales y efsrt para egresados',
      'contactar con coordinacion de egresados',
    ],
  },
  {
    intent: 'info_general',
    label: 'Información General · Sede, Horarios y Canales',
    samples: [
      'donde queda ubicado el instituto idc',
      'cual es la direccion exacta en lima',
      'ubicacion en google maps jiron chota',
      'cuales son los horarios de atencion presencial',
      'cual es el correo de admision y telefono',
      'como llegar a la sede del instituto',
      'numero de whatsapp oficial y mesa de partes',
    ],
  },
  {
    intent: 'atencion_humana',
    label: 'Derivación Humana · Admisión o Secretaría',
    samples: [
      'quiero hablar con un asesor humano',
      'comunicarme con secretaria academica',
      'necesito atencion personalizada de admision',
      'pasame con una persona por favor',
      'quiero hablar con alguien de coordinacion',
      'derivar mi consulta a un encargado',
    ],
  },
];

const SPANISH_STOPWORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'al', 'a',
  'en', 'con', 'por', 'para', 'sobre', 'sin', 'y', 'o', 'u', 'que', 'cual',
  'como', 'donde', 'cuando', 'cuanto', 'es', 'son', 'soy', 'me', 'mi', 'mis',
  'tu', 'su', 'sus', 'se', 'lo', 'le', 'les', 'si', 'no', 'hay', 'tienen',
  'puedo', 'quiero', 'necesito', 'saber', 'ver', 'hacer', 'este', 'esta', 'ese',
  'favor', 'porfa', 'hola', 'buenos', 'buenas',
]);

function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stemToken(token: string): string {
  if (token.length <= 3) return token;
  return token
    .replace(/(aciones|icion|amientos|imiento|idades|idad|mente|ando|iendo|ados|adas|aron|ieron)$/, '')
    .replace(/(ar|er|ir|es|as|os|a|e|o|s)$/, '');
}

export function tokenizeSpanish(text: string): string[] {
  const norm = normalizeText(text);
  if (!norm) return [];
  return norm
    .split(' ')
    .filter((t) => t.length >= 2 && !SPANISH_STOPWORDS.has(t))
    .map(stemToken)
    .filter((t) => t.length >= 2);
}

export function extractEntities(text: string): {
  dni: string | null;
  career: string | null;
} {
  const dniMatch = text.match(/\b(\d{8})\b/);
  const norm = normalizeText(text);

  let career: string | null = null;
  if (norm.includes('publicitari') || norm.includes('grafico')) {
    career = 'Diseño Publicitario';
  } else if (norm.includes('moda') || norm.includes('textil') || norm.includes('costura')) {
    career = 'Diseño de Modas';
  } else if (norm.includes('interior') || norm.includes('decoracion')) {
    career = 'Diseño de Interiores';
  } else if (norm.includes('audiovisual') || norm.includes('cine') || norm.includes('video')) {
    career = 'Comunicación Audiovisual';
  }

  return {
    dni: dniMatch ? dniMatch[1] : null,
    career,
  };
}

class LocalHybridMLModel {
  private vocab = new Map<string, number>();
  private idf = new Map<string, number>();
  private classTokenCounts = new Map<string, Map<string, number>>();
  private classTotalTokens = new Map<string, number>();
  private classDocVectors: Array<{ intent: string; vector: Map<string, number>; norm: number }> = [];
  private totalDocs = 0;

  constructor() {
    this.train();
  }

  private train() {
    const docFreq = new Map<string, number>();
    const docs: Array<{ intent: string; tokens: string[] }> = [];

    for (const item of IDC_INTENT_CORPUS) {
      const tokenCounts = new Map<string, number>();
      let totalInClass = 0;

      for (const sample of item.samples) {
        const tokens = tokenizeSpanish(sample);
        docs.push({ intent: item.intent, tokens });
        this.totalDocs += 1;

        const uniqueInDoc = new Set(tokens);
        for (const tok of uniqueInDoc) {
          docFreq.set(tok, (docFreq.get(tok) ?? 0) + 1);
          if (!this.vocab.has(tok)) {
            this.vocab.set(tok, this.vocab.size);
          }
        }
        for (const tok of tokens) {
          tokenCounts.set(tok, (tokenCounts.get(tok) ?? 0) + 1);
          totalInClass += 1;
        }
      }

      this.classTokenCounts.set(item.intent, tokenCounts);
      this.classTotalTokens.set(item.intent, totalInClass);
    }

    for (const [tok, df] of docFreq.entries()) {
      this.idf.set(tok, Math.log((this.totalDocs + 1) / (df + 1)) + 1);
    }

    for (const doc of docs) {
      const vec = this.toTfIdfVector(doc.tokens);
      this.classDocVectors.push({
        intent: doc.intent,
        vector: vec.vector,
        norm: vec.norm,
      });
    }
  }

  private toTfIdfVector(tokens: string[]): { vector: Map<string, number>; norm: number } {
    const tf = new Map<string, number>();
    for (const tok of tokens) {
      tf.set(tok, (tf.get(tok) ?? 0) + 1);
    }

    const vector = new Map<string, number>();
    let sqSum = 0;
    for (const [tok, count] of tf.entries()) {
      const idfVal = this.idf.get(tok) ?? 0;
      if (idfVal > 0) {
        const weight = (1 + Math.log(count)) * idfVal;
        vector.set(tok, weight);
        sqSum += weight * weight;
      }
    }
    return { vector, norm: Math.sqrt(sqSum) };
  }

  private cosineSimilarity(
    a: Map<string, number>,
    normA: number,
    b: Map<string, number>,
    normB: number
  ): number {
    if (normA === 0 || normB === 0) return 0;
    let dot = 0;
    for (const [tok, valA] of a.entries()) {
      const valB = b.get(tok);
      if (valB !== undefined) {
        dot += valA * valB;
      }
    }
    return dot / (normA * normB);
  }

  predict(text: string): MLClassificationResult {
    const tokens = tokenizeSpanish(text);
    const entities = extractEntities(text);

    if (tokens.length === 0) {
      const norm = normalizeText(text);
      if (['hola', 'buenas', 'buenos', 'hi'].some((g) => norm.includes(g))) {
        return {
          intent: 'saludo',
          label: 'Saludo y Menú Principal',
          confidence: 0.92,
          engineUsed: 'ML Local (TF-IDF + Naive Bayes)',
          probabilities: [{ intent: 'saludo', label: 'Saludo y Menú Principal', score: 0.92 }],
          matchedTokens: ['hola'],
          extractedDni: entities.dni,
          extractedCareer: entities.career,
          needsFallback: false,
        };
      }
      return {
        intent: 'no_entendido',
        label: 'Consulta no clasificada',
        confidence: 0.12,
        engineUsed: 'ML Local (TF-IDF + Naive Bayes)',
        probabilities: [],
        matchedTokens: [],
        extractedDni: entities.dni,
        extractedCareer: entities.career,
        needsFallback: true,
      };
    }

    const inputVec = this.toTfIdfVector(tokens);
    const matchedTokens = Array.from(new Set(tokens.filter((t) => this.vocab.has(t))));

    // 1. TF-IDF Max Similarity per intent
    const maxCosineByIntent = new Map<string, number>();
    for (const item of IDC_INTENT_CORPUS) {
      maxCosineByIntent.set(item.intent, 0);
    }
    for (const docVec of this.classDocVectors) {
      const sim = this.cosineSimilarity(inputVec.vector, inputVec.norm, docVec.vector, docVec.norm);
      const prev = maxCosineByIntent.get(docVec.intent) ?? 0;
      if (sim > prev) {
        maxCosineByIntent.set(docVec.intent, sim);
      }
    }

    // 2. Multinomial Naive Bayes log-posteriors (Laplace smoothing)
    const vocabSize = Math.max(this.vocab.size, 1);
    const logScores = new Map<string, number>();
    let maxLog = -Infinity;

    for (const item of IDC_INTENT_CORPUS) {
      const tokenCounts = this.classTokenCounts.get(item.intent)!;
      const totalToks = this.classTotalTokens.get(item.intent) ?? 0;
      let logP = Math.log(item.samples.length / this.totalDocs);

      for (const tok of tokens) {
        const count = tokenCounts.get(tok) ?? 0;
        logP += Math.log((count + 1) / (totalToks + vocabSize));
      }
      logScores.set(item.intent, logP);
      if (logP > maxLog) maxLog = logP;
    }

    let expSum = 0;
    const nbProbs = new Map<string, number>();
    for (const [intent, logP] of logScores.entries()) {
      const expVal = Math.exp(logP - maxLog);
      nbProbs.set(intent, expVal);
      expSum += expVal;
    }
    for (const [intent, val] of nbProbs.entries()) {
      nbProbs.set(intent, val / expSum);
    }

    // 3. Calibrated Ensemble (TF-IDF Cosine + Naive Bayes)
    const scored: IntentProbability[] = IDC_INTENT_CORPUS.map((item) => {
      const cos = maxCosineByIntent.get(item.intent) ?? 0;
      const nb = nbProbs.get(item.intent) ?? 0;
      const blend = Number((0.6 * cos + 0.4 * nb).toFixed(3));
      return {
        intent: item.intent,
        label: item.label,
        score: blend,
      };
    }).sort((a, b) => b.score - a.score);

    const top = scored[0];
    const maxCos = maxCosineByIntent.get(top.intent) ?? 0;
    const needsFallback = matchedTokens.length === 0 || (maxCos < 0.22 && top.score < 0.34);

    return {
      intent: needsFallback ? 'no_entendido' : top.intent,
      label: needsFallback ? 'Consulta fuera de dominio / Ambigua' : top.label,
      confidence: needsFallback ? Number(Math.min(top.score, 0.29).toFixed(3)) : top.score,
      engineUsed: 'ML Local (TF-IDF + Naive Bayes)',
      probabilities: scored.slice(0, 3),
      matchedTokens,
      extractedDni: entities.dni,
      extractedCareer: entities.career,
      needsFallback,
    };
  }
}

const localModel = new LocalHybridMLModel();

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function classifyWithGemini(text: string): Promise<{
  intent: string;
  confidence: number;
  reasoning: string;
  dni: string | null;
  career: string | null;
}> {
  const ai = getGeminiClient();
  if (!ai) {
    throw new Error('GEMINI_API_KEY no configurada en el entorno del servidor.');
  }

  const intentDescriptions = IDC_INTENT_CORPUS.map((i) => `- ${i.intent}: ${i.label}`).join('\n');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Clasifica el siguiente mensaje de un usuario dirigido al Chatbot del Instituto de Diseño y Comunicación (IDC, Lima - Perú):
Mensaje: "${text}"

Intenciones válidas:
${intentDescriptions}
- no_entendido: cuando el mensaje no corresponde a ninguna de las anteriores, es incomprensible o pregunta algo ajeno al instituto.

Extrae también si menciona un DNI (8 dígitos) o una de las 4 carreras oficiales (Diseño Publicitario, Diseño de Modas, Diseño de Interiores, Comunicación Audiovisual).`,
    config: {
      systemInstruction:
        'Eres un clasificador NLU estricto para el Chatbot Institucional del Instituto de Diseño y Comunicación (IDC). Responde únicamente en JSON válido siguiendo el esquema.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          intent: {
            type: Type.STRING,
            description: 'Uno de los identificadores de intención válidos o no_entendido.',
          },
          confidence: {
            type: Type.NUMBER,
            description: 'Confianza calibrada entre 0.0 y 1.0.',
          },
          reasoning: {
            type: Type.STRING,
            description: 'Breve explicación técnica en español de por qué se eligió esta intención.',
          },
          dni: {
            type: Type.STRING,
            description: 'DNI de 8 dígitos si aparece en el texto, o cadena vacía.',
          },
          career: {
            type: Type.STRING,
            description: 'Carrera oficial detectada o cadena vacía.',
          },
        },
        required: ['intent', 'confidence', 'reasoning', 'dni', 'career'],
      },
    },
  });

  const raw = (response.text ?? '{}').trim();
  const parsed = JSON.parse(raw) as {
    intent?: string;
    confidence?: number;
    reasoning?: string;
    dni?: string;
    career?: string;
  };

  const validIntents = new Set([...IDC_INTENT_CORPUS.map((c) => c.intent), 'no_entendido']);
  const intent = parsed.intent && validIntents.has(parsed.intent) ? parsed.intent : 'no_entendido';

  return {
    intent,
    confidence: Math.max(0, Math.min(1, Number(parsed.confidence ?? 0.5))),
    reasoning: parsed.reasoning || 'Clasificación semántica procesada con Gemini.',
    dni: parsed.dni && /^\d{8}$/.test(parsed.dni.trim()) ? parsed.dni.trim() : null,
    career: parsed.career && parsed.career.trim().length > 0 ? parsed.career.trim() : null,
  };
}

export async function classifyUserUtterance(
  text: string,
  mode: BotMode = 'hibrido'
): Promise<MLClassificationResult> {
  const localResult = localModel.predict(text);

  if (mode === 'ml_local') {
    return localResult;
  }

  // En modo híbrido: si ML local tiene alta confianza (>= 0.78), respondemos en <2ms sin gastar cuota.
  if (mode === 'hibrido' && !localResult.needsFallback && localResult.confidence >= 0.78) {
    return {
      ...localResult,
      engineUsed: 'Híbrido · ML Local (Alta confianza)',
    };
  }

  // Consultar Gemini AI para desambiguación semántica o modo Gemini puro
  try {
    const gemini = await classifyWithGemini(text);
    const meta = IDC_INTENT_CORPUS.find((i) => i.intent === gemini.intent);
    const isFallback = gemini.intent === 'no_entendido' || gemini.confidence < 0.45;

    const mergedProbs: IntentProbability[] = [
      {
        intent: gemini.intent,
        label: meta?.label || 'Consulta no clasificada',
        score: Number(gemini.confidence.toFixed(3)),
      },
      ...localResult.probabilities.filter((p) => p.intent !== gemini.intent),
    ].slice(0, 3);

    return {
      intent: isFallback ? 'no_entendido' : gemini.intent,
      label: isFallback ? 'Consulta no clasificada' : meta?.label || gemini.intent,
      confidence: Number(gemini.confidence.toFixed(3)),
      engineUsed:
        mode === 'gemini'
          ? 'Gemini AI (gemini-4-hydrogen)'
          : 'Híbrido (ML Local + Gemini AI)',
      probabilities: mergedProbs,
      matchedTokens: localResult.matchedTokens,
      extractedDni: gemini.dni || localResult.extractedDni,
      extractedCareer: gemini.career || localResult.extractedCareer,
      needsFallback: isFallback,
      geminiReasoning: gemini.reasoning,
    };
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : 'Error al conectar con Gemini API';
    return {
      ...localResult,
      engineUsed:
        mode === 'gemini'
          ? 'ML Local (Respaldo automático: Gemini no disponible)'
          : 'Híbrido · Respaldo ML Local',
      geminiError: errMsg,
    };
  }
}

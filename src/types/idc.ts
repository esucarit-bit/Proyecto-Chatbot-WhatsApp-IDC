export type BotMode = 'hibrido' | 'ml_local' | 'gemini';

export type ClockSimulationMode =
  | 'live'
  | 'turno1'
  | 'turno2'
  | 'fuera_horario'
  | 'fin_semana';

export interface StudentRecord {
  dni: string;
  nombres_apellidos: string;
  carrera: string;
  ciclo_actual: string;
  estado: string;
}

export interface LeadRecord {
  id_lead: number;
  fecha_registro: string;
  dni: string;
  nombres: string;
  telefono: string;
  carrera_interes: string;
  estado_atencion: string;
}

export interface DynamicParamRecord {
  clave: string;
  categoria: string;
  titulo: string;
  valor: string;
  fecha_actualizacion: string;
}

export interface LogConsultaRecord {
  id_log: number;
  id_sesion: string;
  dni_usuario: string | null;
  tipo_usuario: string;
  intencion_consultada: string;
  texto_usuario: string;
  texto_no_entendido: string | null;
  confianza_ml: number;
  motor_ia: string;
  timestamp: string;
}

export interface TicketRecord {
  id_ticket: number;
  id_sesion: string;
  area: string;
  tipo_usuario: string;
  dni_usuario: string | null;
  nombre_usuario: string | null;
  consulta: string;
  estado: string;
  horario_estado: string;
  fecha_creacion: string;
  respuesta_admin: string | null;
}

export interface IntentProbability {
  intent: string;
  label: string;
  score: number;
}

export interface MLClassificationResult {
  intent: string;
  label: string;
  confidence: number;
  engineUsed: string;
  probabilities: IntentProbability[];
  matchedTokens: string[];
  extractedDni: string | null;
  extractedCareer: string | null;
  needsFallback: boolean;
  geminiReasoning?: string;
  geminiError?: string;
}

export interface ChatOptionButton {
  id: string;
  label: string;
  value: string;
}

export interface ChatReplyPayload {
  sessionId: string;
  messages: Array<{
    text: string;
    attachment?: {
      type: 'career_pdf' | 'maps_link' | 'q10_link';
      title: string;
      subtitle: string;
      url?: string;
      careerSlug?: string;
    };
  }>;
  quickReplies: ChatOptionButton[];
  step: string;
  userType: string;
  failedAttempts: number;
  schedule: {
    isActive: boolean;
    shiftLabel: string;
    currentLimaTime: string;
    nextOpenHint: string;
  };
  mlInsight?: MLClassificationResult;
  createdLead?: LeadRecord;
  createdTicket?: TicketRecord;
}

export interface CareerInfo {
  slug: string;
  name: string;
  duration: string;
  degree: string;
  modality: string;
  summary: string;
  profile: string;
  image: string;
  courses: string[];
}

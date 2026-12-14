import type {
  BotMode,
  ChatOptionButton,
  ChatReplyPayload,
  ClockSimulationMode,
  LeadRecord,
  MLClassificationResult,
  TicketRecord,
} from '../src/types/idc.ts';
import {
  createLead,
  createLogConsulta,
  createTicket,
  findStudentByDni,
  getDynamicParamMap,
} from './db.ts';
import { classifyUserUtterance } from './mlClassifier.ts';

type ConversationStep =
  | 'menu_principal'
  | 'postulante_captura_nombre'
  | 'postulante_captura_dni'
  | 'postulante_captura_telefono'
  | 'postulante_captura_carrera'
  | 'postulante_menu'
  | 'estudiante_validar_dni'
  | 'estudiante_menu'
  | 'egresado_menu'
  | 'info_general_menu'
  | 'fallback_captura_consulta'
  | 'fallback_elegir_area';

interface SessionState {
  sessionId: string;
  step: ConversationStep;
  userType: 'Sin clasificar' | 'Postulante' | 'Estudiante' | 'Egresado' | 'Info General';
  failedAttempts: number;
  dniRetries: number;
  leadDraft: {
    nombres?: string;
    dni?: string;
    telefono?: string;
    carrera_interes?: string;
  };
  validatedStudent?: {
    dni: string;
    nombres_apellidos: string;
    carrera: string;
    ciclo_actual: string;
    estado: string;
  };
  pendingFallbackText?: string;
  pendingAreaReason?: string;
}

const sessions = new Map<string, SessionState>();

const OFFICIAL_CAREERS = [
  'Diseño Publicitario',
  'Diseño de Modas',
  'Diseño de Interiores',
  'Comunicación Audiovisual',
];

const CAREER_SLUGS: Record<string, string> = {
  'Diseño Publicitario': 'diseno-publicitario',
  'Diseño de Modas': 'diseno-modas',
  'Diseño de Interiores': 'diseno-interiores',
  'Comunicación Audiovisual': 'comunicacion-audiovisual',
};

export function evaluateServerSchedule(clockMode: ClockSimulationMode = 'live') {
  if (clockMode === 'turno1') {
    return {
      isActive: true,
      shiftLabel: 'Turno 1 activo (L–V 08:00–13:00)',
      currentLimaTime: 'Simulado · Mar 10:30 (Lima)',
      nextOpenHint: 'Atención humana disponible ahora.',
    };
  }
  if (clockMode === 'turno2') {
    return {
      isActive: true,
      shiftLabel: 'Turno 2 activo (L–V 17:00–21:30)',
      currentLimaTime: 'Simulado · Jue 19:00 (Lima)',
      nextOpenHint: 'Atención humana disponible ahora.',
    };
  }
  if (clockMode === 'fuera_horario') {
    return {
      isActive: false,
      shiftLabel: 'Fuera de horario laboral',
      currentLimaTime: 'Simulado · Mié 22:30 (Lima)',
      nextOpenHint: 'Próximo turno: L–V de 08:00 a 13:00 y de 17:00 a 21:30.',
    };
  }
  if (clockMode === 'fin_semana') {
    return {
      isActive: false,
      shiftLabel: 'Fin de semana (Sin atención presencial)',
      currentLimaTime: 'Simulado · Sáb 11:00 (Lima)',
      nextOpenHint: 'Próximo turno: Lunes de 08:00 a 13:00.',
    };
  }

  // Hora real del servidor convertida a America/Lima (UTC-5)
  const now = new Date();
  const limaString = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'America/Lima',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(now);

  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/Lima',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const weekday = parts.find((p) => p.type === 'weekday')?.value ?? 'Mon';
  const hour = Number(parts.find((p) => p.type === 'hour')?.value ?? '12');
  const minute = Number(parts.find((p) => p.type === 'minute')?.value ?? '0');
  const totalMinutes = hour * 60 + minute;

  const isWeekend = weekday === 'Sat' || weekday === 'Sun';
  const inShift1 = !isWeekend && totalMinutes >= 8 * 60 && totalMinutes < 13 * 60;
  const inShift2 = !isWeekend && totalMinutes >= 17 * 60 && totalMinutes <= 21 * 60 + 30;
  const isActive = inShift1 || inShift2;

  return {
    isActive,
    shiftLabel: isActive
      ? inShift1
        ? 'Turno 1 activo (L–V 08:00–13:00)'
        : 'Turno 2 activo (L–V 17:00–21:30)'
      : isWeekend
        ? 'Fin de semana'
        : 'Fuera de horario',
    currentLimaTime: `${limaString} (Lima)`,
    nextOpenHint: 'Horario de atención humana: L–V 08:00–13:00 y 17:00–21:30.',
  };
}

function getOrCreateSession(sessionId: string): SessionState {
  let state = sessions.get(sessionId);
  if (!state) {
    state = {
      sessionId,
      step: 'menu_principal',
      userType: 'Sin clasificar',
      failedAttempts: 0,
      dniRetries: 0,
      leadDraft: {},
    };
    sessions.set(sessionId, state);
  }
  return state;
}

export function resetChatSession(sessionId: string) {
  sessions.delete(sessionId);
}

function mainMenuButtons(): ChatOptionButton[] {
  return [
    { id: 'm1', label: '1 · Postulante', value: '1' },
    { id: 'm2', label: '2 · Estudiante', value: '2' },
    { id: 'm3', label: '3 · Egresado', value: '3' },
    { id: 'm4', label: '4 · Info General', value: '4' },
  ];
}

function postulanteMenuButtons(): ChatOptionButton[] {
  return [
    { id: 'p1', label: 'Carreras y Planes PDF', value: 'carreras' },
    { id: 'p2', label: 'Admisión y Fechas', value: 'admision' },
    { id: 'p3', label: 'Costos e Inscripción', value: 'costos' },
    { id: 'p4', label: 'Asesoría Humana', value: 'asesoria' },
    { id: 'home', label: 'Menú Principal', value: 'menu' },
  ];
}

function estudianteMenuButtons(): ChatOptionButton[] {
  return [
    { id: 'e1', label: 'Matrícula y Cronograma', value: 'matricula' },
    { id: 'e2', label: 'Trámites TUPA', value: 'tramites' },
    { id: 'e3', label: 'Acceso Q10 / Aulas', value: 'q10' },
    { id: 'e4', label: 'Pagos y Cuentas', value: 'pagos' },
    { id: 'e5', label: 'Secretaría Académica', value: 'secretaria' },
    { id: 'home', label: 'Menú Principal', value: 'menu' },
  ];
}

function egresadoMenuButtons(): ChatOptionButton[] {
  return [
    { id: 'g1', label: '3.1 Trámite de Titulación', value: 'titulacion' },
    { id: 'g2', label: 'Bolsa de Trabajo / Convenios', value: 'bolsa' },
    { id: 'g3', label: 'Contacto Coordinación', value: 'coordinacion' },
    { id: 'home', label: 'Menú Principal', value: 'menu' },
  ];
}

function infoGeneralMenuButtons(): ChatOptionButton[] {
  return [
    { id: 'i1', label: 'Ubicación y Google Maps', value: 'ubicacion' },
    { id: 'i2', label: 'Horarios y Canales', value: 'horarios' },
    { id: 'i3', label: 'Hablar con un área', value: 'asesoria' },
    { id: 'home', label: 'Menú Principal', value: 'menu' },
  ];
}

function welcomeText(): string {
  return (
    '¡Hola! Bienvenido al canal oficial de WhatsApp del *Instituto de Diseño y Comunicación (IDC)*.\n\n' +
    'Por favor selecciona una opción o escribe tu consulta:\n' +
    '1️⃣ *Postulante* (Quiero estudiar en IDC)\n' +
    '2️⃣ *Estudiante* (Matrícula, Q10, trámites)\n' +
    '3️⃣ *Egresado* (Titulación y bolsa laboral)\n' +
    '4️⃣ *Información general* (Sede, horarios y canales)'
  );
}

async function handleHumanEscalation(
  state: SessionState,
  area: 'Admisión' | 'Secretaría',
  consulta: string,
  clockMode: ClockSimulationMode
): Promise<{
  text: string;
  createdTicket?: TicketRecord;
}> {
  const schedule = evaluateServerSchedule(clockMode);

  if (schedule.isActive) {
    return {
      text:
        `✅ *Derivación a ${area} en línea*\n` +
        `Horario vigente: ${schedule.shiftLabel} (${schedule.currentLimaTime}).\n\n` +
        `Tu solicitud ha sido transferida a la consola de *${area}* con el resumen: "${consulta}". Un especialista te responderá por este WhatsApp (+51 951 938 932) en breve.`,
    };
  }

  const ticket = await createTicket({
    id_sesion: state.sessionId,
    area,
    tipo_usuario: state.userType,
    dni_usuario: state.validatedStudent?.dni ?? state.leadDraft.dni ?? null,
    nombre_usuario: state.validatedStudent?.nombres_apellidos ?? state.leadDraft.nombres ?? null,
    consulta,
    horario_estado: schedule.shiftLabel,
  });

  return {
    text:
      `🕒 *Atención fuera de horario (${schedule.shiftLabel})*\n` +
      `Hemos registrado tu consulta como *Ticket Pendiente #${ticket.id_ticket}* dirigido al área de *${area}*.\n\n` +
      `📅 ${schedule.nextOpenHint}\n` +
      `Nuestro equipo retomará tu caso a primera hora del siguiente turno.`,
    createdTicket: ticket,
  };
}

export async function processChatMessage(params: {
  sessionId: string;
  message: string;
  botMode: BotMode;
  clockMode: ClockSimulationMode;
}): Promise<ChatReplyPayload> {
  const { sessionId, message, botMode, clockMode } = params;
  const raw = message.trim();
  const lower = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

  const state = getOrCreateSession(sessionId);
  const schedule = evaluateServerSchedule(clockMode);
  const dynamicParams = await getDynamicParamMap();

  let mlInsight: MLClassificationResult | undefined;
  let createdLead: LeadRecord | undefined;
  let createdTicket: TicketRecord | undefined;

  const reply = (
    messages: ChatReplyPayload['messages'],
    quickReplies: ChatOptionButton[]
  ): ChatReplyPayload => ({
    sessionId,
    messages,
    quickReplies,
    step: state.step,
    userType: state.userType,
    failedAttempts: state.failedAttempts,
    schedule,
    mlInsight,
    createdLead,
    createdTicket,
  });

  // Comando global de retorno al menú
  if (
    lower === 'menu' ||
    lower === 'inicio' ||
    lower === 'volver' ||
    lower === 'reiniciar' ||
    lower === '0'
  ) {
    state.step = 'menu_principal';
    state.failedAttempts = 0;
    state.dniRetries = 0;
    return reply([{ text: welcomeText() }], mainMenuButtons());
  }

  // 1. Flujo de captura obligatoria para Postulante (PDF Flujo 1)
  if (state.step === 'postulante_captura_nombre') {
    if (raw.length < 4 || /^\d+$/.test(raw)) {
      return reply(
        [{ text: 'Por favor ingresa tus *nombres y apellidos completos* (ej. Valeria Mendoza Quispe).' }],
        [{ id: 'cancel', label: 'Volver al menú', value: 'menu' }]
      );
    }
    state.leadDraft.nombres = raw;
    state.step = 'postulante_captura_dni';
    return reply(
      [{ text: `Gracias, *${raw}*. Ahora ingresa tu número de *DNI (8 dígitos)*:` }],
      [{ id: 'cancel', label: 'Volver al menú', value: 'menu' }]
    );
  }

  if (state.step === 'postulante_captura_dni') {
    const dniMatch = raw.match(/\b(\d{8})\b/);
    if (!dniMatch) {
      return reply(
        [{ text: '⚠️ El DNI debe contener exactamente *8 dígitos numéricos*. Inténtalo nuevamente:' }],
        [{ id: 'cancel', label: 'Volver al menú', value: 'menu' }]
      );
    }
    state.leadDraft.dni = dniMatch[1];
    state.step = 'postulante_captura_telefono';
    return reply(
      [{ text: 'Perfecto. Ahora indícanos tu *número de teléfono o celular* (9 dígitos):' }],
      [{ id: 'cancel', label: 'Volver al menú', value: 'menu' }]
    );
  }

  if (state.step === 'postulante_captura_telefono') {
    const digits = raw.replace(/\D/g, '');
    if (digits.length < 9 || digits.length > 11) {
      return reply(
        [{ text: '⚠️ Ingresa un número celular válido de *9 dígitos* (ej. 987654321):' }],
        [{ id: 'cancel', label: 'Volver al menú', value: 'menu' }]
      );
    }
    state.leadDraft.telefono = digits;
    state.step = 'postulante_captura_carrera';
    return reply(
      [{ text: 'Por último, selecciona la *carrera de tu interés* (duración 3 años, Título a Nombre de la Nación):' }],
      OFFICIAL_CAREERS.map((c, idx) => ({ id: `car-${idx}`, label: c, value: c }))
    );
  }

  if (state.step === 'postulante_captura_carrera') {
    let chosenCareer = OFFICIAL_CAREERS.find(
      (c) =>
        c
          .toLowerCase()
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '') === lower
    );
    if (!chosenCareer) {
      if (lower.includes('publicit')) chosenCareer = 'Diseño Publicitario';
      else if (lower.includes('moda')) chosenCareer = 'Diseño de Modas';
      else if (lower.includes('interior')) chosenCareer = 'Diseño de Interiores';
      else if (lower.includes('audiovisual')) chosenCareer = 'Comunicación Audiovisual';
    }
    if (!chosenCareer) {
      return reply(
        [{ text: 'Selecciona una de las 4 carreras oficiales del IDC:' }],
        OFFICIAL_CAREERS.map((c, idx) => ({ id: `car-${idx}`, label: c, value: c }))
      );
    }

    state.leadDraft.carrera_interes = chosenCareer;
    createdLead = await createLead({
      dni: state.leadDraft.dni!,
      nombres: state.leadDraft.nombres!,
      telefono: state.leadDraft.telefono!,
      carrera_interes: chosenCareer,
      estado_atencion: 'Nuevo',
    });

    await createLogConsulta({
      id_sesion: sessionId,
      dni_usuario: state.leadDraft.dni!,
      tipo_usuario: 'Postulante',
      intencion_consultada: 'registro_lead_postulante',
      texto_usuario: `Lead registrado: ${chosenCareer}`,
      texto_no_entendido: null,
      confianza_ml: 1,
      motor_ia: 'Flujo Determinístico',
    });

    state.step = 'postulante_menu';
    state.failedAttempts = 0;

    return reply(
      [
        {
          text:
            `✅ *¡Datos registrados correctamente en BD_Leads_Postulantes!* (Registro #${createdLead.id_lead})\n` +
            `Carrera elegida: *${chosenCareer}*\n\n` +
            '¿Qué información deseas consultar ahora?',
        },
      ],
      postulanteMenuButtons()
    );
  }

  // 2. Flujo de validación de DNI para Estudiante (PDF Flujo 2)
  if (state.step === 'estudiante_validar_dni') {
    if (lower === 'soy postulante' || lower.includes('postulante')) {
      state.userType = 'Postulante';
      state.step = 'postulante_captura_nombre';
      return reply(
        [{ text: 'Te redirigimos a la ruta de *Postulante*. Por favor escribe tus *nombres y apellidos completos*:' }],
        [{ id: 'home', label: 'Menú Principal', value: 'menu' }]
      );
    }

    if (lower.includes('secretaria') || lower.includes('contactar')) {
      const esc = await handleHumanEscalation(
        state,
        'Secretaría',
        'Estudiante sin validación de DNI solicita apoyo de Secretaría Académica.',
        clockMode
      );
      createdTicket = esc.createdTicket;
      state.step = 'menu_principal';
      return reply([{ text: esc.text }], mainMenuButtons());
    }

    const dniMatch = raw.match(/\b(\d{8})\b/);
    if (!dniMatch) {
      return reply(
        [{ text: 'Por favor ingresa un *DNI válido de 8 dígitos* para validar tu matrícula en tiempo real:' }],
        [
          { id: 'rec1', label: 'Soy postulante', value: 'soy postulante' },
          { id: 'rec2', label: 'Secretaría Académica', value: 'secretaria' },
        ]
      );
    }

    const student = await findStudentByDni(dniMatch[1]);
    if (student) {
      state.validatedStudent = student;
      state.dniRetries = 0;
      state.failedAttempts = 0;
      state.step = 'estudiante_menu';

      await createLogConsulta({
        id_sesion: sessionId,
        dni_usuario: student.dni,
        tipo_usuario: 'Estudiante',
        intencion_consultada: 'validacion_dni_exitosa',
        texto_usuario: `DNI validado: ${student.dni}`,
        texto_no_entendido: null,
        confianza_ml: 1,
        motor_ia: 'Consulta SQLite en tiempo real',
      });

      const firstName = student.nombres_apellidos.split(' ')[0];
      return reply(
        [
          {
            text:
              `🎓 *¡Hola, ${firstName}!* Identidad validada en *BD_Estudiantes_Matriculados*.\n` +
              `• Carrera: *${student.carrera}*\n` +
              `• Ciclo: *${student.ciclo_actual}* · Estado: *${student.estado}*\n\n` +
              'Selecciona el servicio que necesitas:',
          },
        ],
        estudianteMenuButtons()
      );
    }

    state.dniRetries += 1;
    if (state.dniRetries >= 3) {
      return reply(
        [
          {
            text:
              '🔒 Se alcanzó el límite máximo de *3 intentos* de validación por protección de datos personales.\n' +
              'Puedes postular como nuevo ingresante o comunicarte con Secretaría Académica.',
          },
        ],
        [
          { id: 'rec-post', label: 'Soy postulante', value: 'soy postulante' },
          { id: 'rec-sec', label: 'Contactar Secretaría', value: 'secretaria' },
          { id: 'home', label: 'Menú Principal', value: 'menu' },
        ]
      );
    }

    return reply(
      [
        {
          text:
            `❌ No encontramos el DNI *${dniMatch[1]}* en el padrón de matriculados (intento ${state.dniRetries}/3).\n` +
            'Puedes volver a ingresar tu DNI o elegir una opción de recuperación:',
        },
      ],
      [
        { id: 'rec-post', label: 'Soy postulante', value: 'soy postulante' },
        { id: 'rec-sec', label: 'Contactar Secretaría Académica', value: 'secretaria' },
        { id: 'home', label: 'Menú Principal', value: 'menu' },
      ]
    );
  }

  // 3. Flujo de Fallback tras 2 intentos fallidos (PDF Reglas de Negocio)
  if (state.step === 'fallback_captura_consulta') {
    state.pendingFallbackText = raw;
    state.step = 'fallback_elegir_area';
    return reply(
      [{ text: 'Gracias. ¿A qué área institucional deseas derivar tu consulta?' }],
      [
        { id: 'area-adm', label: 'Admisión', value: 'admision' },
        { id: 'area-sec', label: 'Secretaría', value: 'secretaria' },
      ]
    );
  }

  if (state.step === 'fallback_elegir_area') {
    const area: 'Admisión' | 'Secretaría' = lower.includes('secret') ? 'Secretaría' : 'Admisión';
    const consulta = state.pendingFallbackText || raw;

    await createLogConsulta({
      id_sesion: sessionId,
      dni_usuario: state.validatedStudent?.dni ?? state.leadDraft.dni ?? null,
      tipo_usuario: state.userType,
      intencion_consultada: 'fallback_derivacion',
      texto_usuario: consulta,
      texto_no_entendido: consulta,
      confianza_ml: 0.25,
      motor_ia: 'Regla Fallback (2 intentos)',
    });

    const esc = await handleHumanEscalation(state, area, consulta, clockMode);
    createdTicket = esc.createdTicket;
    state.failedAttempts = 0;
    state.pendingFallbackText = undefined;
    state.step = 'menu_principal';

    return reply([{ text: esc.text }], mainMenuButtons());
  }

  // 4. Navegación directa por botones numéricos del Menú Principal
  if (state.step === 'menu_principal') {
    if (lower === '1' || lower === 'postulante' || lower.includes('quiero estudiar')) {
      state.userType = 'Postulante';
      if (state.leadDraft.dni && state.leadDraft.carrera_interes) {
        state.step = 'postulante_menu';
        return reply(
          [{ text: `Hola de nuevo, *${state.leadDraft.nombres}*. Elige una opción para *Postulantes*:` }],
          postulanteMenuButtons()
        );
      }
      state.step = 'postulante_captura_nombre';
      return reply(
        [
          {
            text:
              '👋 ¡Excelente! Para brindarte la información completa de *Postulantes*, primero registraremos tus datos.\n\n' +
              'Por favor escribe tus *nombres y apellidos completos*:',
          },
        ],
        [{ id: 'home', label: 'Volver al menú', value: 'menu' }]
      );
    }

    if (lower === '2' || lower === 'estudiante') {
      state.userType = 'Estudiante';
      if (state.validatedStudent) {
        state.step = 'estudiante_menu';
        return reply(
          [{ text: `Menú de Estudiante (${state.validatedStudent.carrera}):` }],
          estudianteMenuButtons()
        );
      }
      state.step = 'estudiante_validar_dni';
      state.dniRetries = 0;
      return reply(
        [{ text: '🎓 Para acceder a servicios de *Estudiante*, ingresa tu número de *DNI (8 dígitos)*:' }],
        [{ id: 'home', label: 'Volver al menú', value: 'menu' }]
      );
    }

    if (lower === '3' || lower === 'egresado') {
      state.userType = 'Egresado';
      state.step = 'egresado_menu';
      return reply(
        [{ text: '🎖️ *Portal de Egresados IDC*. Selecciona una opción:' }],
        egresadoMenuButtons()
      );
    }

    if (lower === '4' || lower === 'info general' || lower === 'informacion general') {
      state.userType = 'Info General';
      state.step = 'info_general_menu';
      return reply(
        [{ text: 'ℹ️ *Información General IDC*. ¿Qué dato necesitas?' }],
        infoGeneralMenuButtons()
      );
    }
  }

  // 5. Submenús determinísticos cuando el usuario ya está dentro de una ruta
  if (state.step === 'postulante_menu') {
    if (lower.includes('carrera') || lower.includes('plan')) {
      const careerName = state.leadDraft.carrera_interes || 'Diseño Publicitario';
      const slug = CAREER_SLUGS[careerName] || 'diseno-publicitario';
      return reply(
        [
          {
            text:
              `📚 *Carreras Profesionales IDC (3 años)*\n` +
              '• Diseño Publicitario\n• Diseño de Modas\n• Diseño de Interiores\n• Comunicación Audiovisual\n\n' +
              `Todas otorgan *Título Profesional Técnico a Nombre de la Nación*. Tu carrera elegida: *${careerName}*.`,
            attachment: {
              type: 'career_pdf',
              title: `Plan de Estudios · ${careerName}`,
              subtitle: 'Duración: 6 ciclos (3 años) · Ver malla y perfil de egreso',
              careerSlug: slug,
            },
          },
        ],
        postulanteMenuButtons()
      );
    }
    if (lower.includes('admision') || lower.includes('fecha')) {
      return reply(
        [{ text: `📅 *Admisión IDC (Base Dinámica)*\n${dynamicParams.admision_fechas?.valor}` }],
        postulanteMenuButtons()
      );
    }
    if (lower.includes('costo') || lower.includes('precio') || lower.includes('mensualidad')) {
      return reply(
        [{ text: `💳 *Costos Oficiales IDC (Base Dinámica)*\n${dynamicParams.admision_costos?.valor}` }],
        postulanteMenuButtons()
      );
    }
    if (lower.includes('asesor')) {
      const esc = await handleHumanEscalation(
        state,
        'Admisión',
        `Postulante ${state.leadDraft.nombres ?? ''} (${state.leadDraft.carrera_interes ?? ''}) solicita asesoría personalizada.`,
        clockMode
      );
      createdTicket = esc.createdTicket;
      return reply([{ text: esc.text }], postulanteMenuButtons());
    }
  }

  if (state.step === 'estudiante_menu') {
    if (lower.includes('matricula') || lower.includes('cronograma')) {
      return reply(
        [{ text: `🗓️ *Matrícula y Cronograma (Base Dinámica)*\n${dynamicParams.matricula_cronograma?.valor}` }],
        estudianteMenuButtons()
      );
    }
    if (lower.includes('tramite') || lower.includes('tupa') || lower.includes('convalid')) {
      return reply(
        [{ text: `📄 *Trámites TUPA y Convalidaciones*\n${dynamicParams.tramites_tupa?.valor}` }],
        estudianteMenuButtons()
      );
    }
    if (lower.includes('q10') || lower.includes('aula')) {
      return reply(
        [
          {
            text: `💻 *Plataforma Q10 Académico*\n${dynamicParams.q10_acceso?.valor}`,
            attachment: {
              type: 'q10_link',
              title: 'Ingresar a Q10 Académico IDC',
              subtitle: 'Acceso oficial de estudiantes, notas y horarios',
              url: 'https://idc.edu.pe/web/',
            },
          },
        ],
        estudianteMenuButtons()
      );
    }
    if (lower.includes('pago') || lower.includes('cuenta')) {
      return reply(
        [{ text: `🏦 *Pagos y Cuentas Institucionales*\n${dynamicParams.pagos_cuentas?.valor}` }],
        estudianteMenuButtons()
      );
    }
    if (lower.includes('secretaria') || lower.includes('otra')) {
      const esc = await handleHumanEscalation(
        state,
        'Secretaría',
        `Estudiante ${state.validatedStudent?.nombres_apellidos ?? ''} (DNI ${state.validatedStudent?.dni ?? ''}) solicita atención de Secretaría.`,
        clockMode
      );
      createdTicket = esc.createdTicket;
      return reply([{ text: esc.text }], estudianteMenuButtons());
    }
  }

  if (state.step === 'egresado_menu') {
    if (lower.includes('titul') || lower.includes('3.1')) {
      return reply(
        [{ text: `📜 *Trámite de Titulación (Base Dinámica)*\n${dynamicParams.titulacion_egresados?.valor}` }],
        egresadoMenuButtons()
      );
    }
    if (lower.includes('bolsa') || lower.includes('convenio') || lower.includes('trabajo')) {
      return reply(
        [
          {
            text:
              '💼 *Bolsa de Trabajo y Convenios IDC*\n' +
              'Accede a convocatorias vigentes de agencias, talleres de moda, estudios de arquitectura y productoras aliadas enviando tu portafolio a *mesadepartes@idc.edu.pe* o desde el portal institucional.',
          },
        ],
        egresadoMenuButtons()
      );
    }
    if (lower.includes('coordinac') || lower.includes('contact')) {
      const esc = await handleHumanEscalation(
        state,
        'Secretaría',
        'Egresado solicita contacto con Coordinación de Titulación y Prácticas.',
        clockMode
      );
      createdTicket = esc.createdTicket;
      return reply([{ text: esc.text }], egresadoMenuButtons());
    }
  }

  if (state.step === 'info_general_menu') {
    if (lower.includes('ubicacion') || lower.includes('mapa') || lower.includes('direccion')) {
      return reply(
        [
          {
            text:
              '📍 *Sede Central IDC*\n' +
              'Jirón Chota N° 1121, Cercado de Lima (a una cuadra de Av. Garcilaso de la Vega / Wilson y Av. España). Referencia: Estación España del Metropolitano.',
            attachment: {
              type: 'maps_link',
              title: 'Jirón Chota 1121 · Cercado de Lima',
              subtitle: 'Abrir ubicación de sede en Google Maps',
              url: 'https://maps.google.com/?q=Jiron+Chota+1121+Cercado+de+Lima',
            },
          },
        ],
        infoGeneralMenuButtons()
      );
    }
    if (lower.includes('horario') || lower.includes('canal') || lower.includes('correo')) {
      return reply(
        [
          {
            text:
              `🕒 *Horarios y Canales Oficiales*\n${dynamicParams.horarios_presenciales?.valor}\n\n` +
              '• Admisión: *admision@idc.edu.pe*\n' +
              '• Mesa de partes: *mesadepartes@idc.edu.pe*\n' +
              '• Teléfono central: *(01) 433-0262*\n' +
              '• WhatsApp oficial: *+51 951 938 932*',
          },
        ],
        infoGeneralMenuButtons()
      );
    }
    if (lower.includes('asesor') || lower.includes('hablar')) {
      const esc = await handleHumanEscalation(
        state,
        'Admisión',
        'Usuario desde Información General solicita hablar con un representante.',
        clockMode
      );
      createdTicket = esc.createdTicket;
      return reply([{ text: esc.text }], infoGeneralMenuButtons());
    }
  }

  // 6. Clasificación inteligente híbrida (ML Local TF-IDF + Naive Bayes + Gemini AI) para lenguaje natural
  mlInsight = await classifyUserUtterance(raw, botMode);

  await createLogConsulta({
    id_sesion: sessionId,
    dni_usuario: state.validatedStudent?.dni ?? state.leadDraft.dni ?? mlInsight.extractedDni,
    tipo_usuario: state.userType,
    intencion_consultada: mlInsight.intent,
    texto_usuario: raw,
    texto_no_entendido: mlInsight.needsFallback ? raw : null,
    confianza_ml: mlInsight.confidence,
    motor_ia: mlInsight.engineUsed,
  });

  // Si la intención no se entendió -> aplicar regla Fallback tras 2 intentos
  if (mlInsight.needsFallback) {
    state.failedAttempts += 1;
    if (state.failedAttempts >= 2) {
      state.step = 'fallback_captura_consulta';
      return reply(
        [
          {
            text:
              '🤔 No logré comprender tu consulta tras 2 intentos.\n' +
              'Por favor *escríbeme tu consulta clara en un solo mensaje* para derivarte con un especialista de Admisión o Secretaría.',
          },
        ],
        [{ id: 'home', label: 'Volver al menú', value: 'menu' }]
      );
    }

    return reply(
      [
        {
          text:
            `No estoy seguro de haber entendido tu consulta (intento ${state.failedAttempts}/2).\n` +
            'Puedes reformularla con más detalle o elegir una ruta del menú:',
        },
      ],
      mainMenuButtons()
    );
  }

  // Intención clasificada exitosamente con el motor Híbrido
  state.failedAttempts = 0;

  if (mlInsight.intent === 'saludo') {
    state.step = 'menu_principal';
    return reply([{ text: welcomeText() }], mainMenuButtons());
  }

  if (
    mlInsight.intent === 'postulante_carreras' ||
    mlInsight.intent === 'postulante_admision' ||
    mlInsight.intent === 'postulante_costos'
  ) {
    state.userType = 'Postulante';
    // Regla estricta del PDF (pág. 5): exigir captura de datos antes de mostrar opciones detalladas de postulante
    if (!state.leadDraft.dni || !state.leadDraft.carrera_interes) {
      state.step = 'postulante_captura_nombre';
      return reply(
        [
          {
            text:
              `🔎 Detecté tu interés en *${mlInsight.label}*.\n` +
              'Según el protocolo de Admisión IDC, antes de mostrarte el detalle y planes PDF debemos registrar tus datos.\n\n' +
              'Por favor escribe tus *nombres y apellidos completos*:',
          },
        ],
        [{ id: 'home', label: 'Volver al menú', value: 'menu' }]
      );
    }
    state.step = 'postulante_menu';
    if (mlInsight.intent === 'postulante_admision') {
      return reply(
        [{ text: `📅 *Admisión IDC*\n${dynamicParams.admision_fechas?.valor}` }],
        postulanteMenuButtons()
      );
    }
    if (mlInsight.intent === 'postulante_costos') {
      return reply(
        [{ text: `💳 *Costos IDC*\n${dynamicParams.admision_costos?.valor}` }],
        postulanteMenuButtons()
      );
    }
    return reply(
      [{ text: '📚 Nuestras 4 carreras profesionales duran 3 años y otorgan Título a Nombre de la Nación.' }],
      postulanteMenuButtons()
    );
  }

  if (
    mlInsight.intent === 'estudiante_matricula' ||
    mlInsight.intent === 'estudiante_q10' ||
    mlInsight.intent === 'estudiante_tramites'
  ) {
    state.userType = 'Estudiante';
    if (!state.validatedStudent) {
      if (mlInsight.extractedDni) {
        const student = await findStudentByDni(mlInsight.extractedDni);
        if (student) {
          state.validatedStudent = student;
          state.step = 'estudiante_menu';
          const firstName = student.nombres_apellidos.split(' ')[0];
          const extra =
            mlInsight.intent === 'estudiante_q10'
              ? dynamicParams.q10_acceso?.valor
              : mlInsight.intent === 'estudiante_tramites'
                ? dynamicParams.tramites_tupa?.valor
                : dynamicParams.matricula_cronograma?.valor;
          return reply(
            [
              {
                text: `🎓 ¡Hola, *${firstName}* (${student.carrera})! Validamos tu DNI.\n\n${extra}`,
              },
            ],
            estudianteMenuButtons()
          );
        }
      }
      state.step = 'estudiante_validar_dni';
      return reply(
        [
          {
            text:
              `🔎 Detecté una consulta de *${mlInsight.label}*.\n` +
              'Por seguridad, primero ingresa tu *DNI (8 dígitos)* para validar tu matrícula en el padrón:',
          },
        ],
        [{ id: 'home', label: 'Volver al menú', value: 'menu' }]
      );
    }

    state.step = 'estudiante_menu';
    if (mlInsight.intent === 'estudiante_q10') {
      return reply([{ text: `💻 ${dynamicParams.q10_acceso?.valor}` }], estudianteMenuButtons());
    }
    if (mlInsight.intent === 'estudiante_tramites') {
      return reply([{ text: `📄 ${dynamicParams.tramites_tupa?.valor}` }], estudianteMenuButtons());
    }
    return reply([{ text: `🗓️ ${dynamicParams.matricula_cronograma?.valor}` }], estudianteMenuButtons());
  }

  if (mlInsight.intent === 'egresado_titulacion') {
    state.userType = 'Egresado';
    state.step = 'egresado_menu';
    return reply(
      [
        {
          text:
            `🎖️ *Egresados · Titulación y Bolsa Laboral*\n${dynamicParams.titulacion_egresados?.valor}`,
        },
      ],
      egresadoMenuButtons()
    );
  }

  if (mlInsight.intent === 'info_general') {
    state.userType = 'Info General';
    state.step = 'info_general_menu';
    return reply(
      [
        {
          text:
            `📍 *Sede Central IDC*: Jr. Chota N° 1121, Cercado de Lima.\n` +
            `🕒 ${dynamicParams.horarios_presenciales?.valor}\n` +
            '📧 admision@idc.edu.pe · Tel: (01) 433-0262',
        },
      ],
      infoGeneralMenuButtons()
    );
  }

  if (mlInsight.intent === 'atencion_humana') {
    const area: 'Admisión' | 'Secretaría' =
      state.userType === 'Estudiante' || state.userType === 'Egresado' ? 'Secretaría' : 'Admisión';
    const esc = await handleHumanEscalation(state, area, raw, clockMode);
    createdTicket = esc.createdTicket;
    return reply([{ text: esc.text }], mainMenuButtons());
  }

  return reply([{ text: welcomeText() }], mainMenuButtons());
}

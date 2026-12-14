import fs from 'node:fs';
import path from 'node:path';
import initSqlJs, { type Database, type SqlValue } from 'sql.js';
import type {
  DynamicParamRecord,
  LeadRecord,
  LogConsultaRecord,
  StudentRecord,
  TicketRecord,
} from '../src/types/idc.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'idc_chatbot.sqlite');

let dbInstance: Database | null = null;

function ensureDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function persistDb() {
  if (!dbInstance) return;
  ensureDir();
  const data = dbInstance.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

export async function exportDbBuffer(): Promise<Buffer> {
  const db = await getDb();
  persistDb();
  return Buffer.from(db.export());
}

function nowLimaIso(): string {
  const now = new Date();
  const lima = new Date(now.getTime() - 5 * 60 * 60 * 1000);
  return lima.toISOString().replace('T', ' ').slice(0, 19);
}

export async function getDb(): Promise<Database> {
  if (dbInstance) return dbInstance;

  ensureDir();
  const SQL = await initSqlJs();

  if (fs.existsSync(DB_FILE)) {
    const fileBuffer = fs.readFileSync(DB_FILE);
    dbInstance = new SQL.Database(fileBuffer);
  } else {
    dbInstance = new SQL.Database();
  }

  dbInstance.run(`
    CREATE TABLE IF NOT EXISTS BD_Estudiantes_Matriculados (
      dni TEXT PRIMARY KEY,
      nombres_apellidos TEXT NOT NULL,
      carrera TEXT NOT NULL,
      ciclo_actual TEXT NOT NULL,
      estado TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS BD_Parametros_Dinamicos (
      clave TEXT PRIMARY KEY,
      categoria TEXT NOT NULL,
      titulo TEXT NOT NULL,
      valor TEXT NOT NULL,
      fecha_actualizacion TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS BD_Leads_Postulantes (
      id_lead INTEGER PRIMARY KEY AUTOINCREMENT,
      fecha_registro TEXT NOT NULL,
      dni TEXT NOT NULL,
      nombres TEXT NOT NULL,
      telefono TEXT NOT NULL,
      carrera_interes TEXT NOT NULL,
      estado_atencion TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS BD_Logs_Consultas (
      id_log INTEGER PRIMARY KEY AUTOINCREMENT,
      id_sesion TEXT NOT NULL,
      dni_usuario TEXT,
      tipo_usuario TEXT NOT NULL,
      intencion_consultada TEXT NOT NULL,
      texto_usuario TEXT NOT NULL,
      texto_no_entendido TEXT,
      confianza_ml REAL NOT NULL,
      motor_ia TEXT NOT NULL,
      timestamp TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS Tickets_Pendientes (
      id_ticket INTEGER PRIMARY KEY AUTOINCREMENT,
      id_sesion TEXT NOT NULL,
      area TEXT NOT NULL,
      tipo_usuario TEXT NOT NULL,
      dni_usuario TEXT,
      nombre_usuario TEXT,
      consulta TEXT NOT NULL,
      estado TEXT NOT NULL,
      horario_estado TEXT NOT NULL,
      fecha_creacion TEXT NOT NULL,
      respuesta_admin TEXT
    );
  `);

  seedInitialData(dbInstance);
  persistDb();
  return dbInstance;
}

function queryAll<T>(db: Database, sql: string, params: SqlValue[] = []): T[] {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as unknown as T);
  }
  stmt.free();
  return rows;
}

function queryOne<T>(db: Database, sql: string, params: SqlValue[] = []): T | null {
  const rows = queryAll<T>(db, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

function execute(db: Database, sql: string, params: SqlValue[] = []) {
  const stmt = db.prepare(sql);
  stmt.bind(params);
  stmt.step();
  stmt.free();
  persistDb();
}

function seedInitialData(db: Database) {
  const studentCount = queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM BD_Estudiantes_Matriculados'
  );
  if ((studentCount?.count ?? 0) === 0) {
    const initialStudents: StudentRecord[] = [
      {
        dni: '71234567',
        nombres_apellidos: 'Valeria Mendoza Quispe',
        carrera: 'Diseño Publicitario',
        ciclo_actual: 'IV Ciclo',
        estado: 'Activo',
      },
      {
        dni: '72345678',
        nombres_apellidos: 'Mateo Paredes Huamán',
        carrera: 'Diseño de Modas',
        ciclo_actual: 'II Ciclo',
        estado: 'Activo',
      },
      {
        dni: '73456789',
        nombres_apellidos: 'Camila Rojas Salazar',
        carrera: 'Diseño de Interiores',
        ciclo_actual: 'VI Ciclo',
        estado: 'Activo',
      },
      {
        dni: '74567890',
        nombres_apellidos: 'Sebastián Chávez Vega',
        carrera: 'Comunicación Audiovisual',
        ciclo_actual: 'V Ciclo',
        estado: 'Activo',
      },
      {
        dni: '75678901',
        nombres_apellidos: 'Lucía Fernández Torres',
        carrera: 'Diseño Publicitario',
        ciclo_actual: 'III Ciclo',
        estado: 'Reserva de matrícula',
      },
      {
        dni: '76789012',
        nombres_apellidos: 'Diego Navarro Castillo',
        carrera: 'Comunicación Audiovisual',
        ciclo_actual: 'VI Ciclo',
        estado: 'Egresado',
      },
    ];
    for (const s of initialStudents) {
      execute(
        db,
        `INSERT INTO BD_Estudiantes_Matriculados (dni, nombres_apellidos, carrera, ciclo_actual, estado)
         VALUES (?, ?, ?, ?, ?)`,
        [s.dni, s.nombres_apellidos, s.carrera, s.ciclo_actual, s.estado]
      );
    }
  }

  const paramCount = queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM BD_Parametros_Dinamicos'
  );
  if ((paramCount?.count ?? 0) === 0) {
    const ts = nowLimaIso();
    const initialParams: DynamicParamRecord[] = [
      {
        clave: 'admision_fechas',
        categoria: 'Admisión',
        titulo: 'Fechas de Admisión Vigentes',
        valor:
          'Proceso de Admisión Ordinario: inscripciones abiertas hasta el 20 de marzo. Evaluación presencial de aptitud creativa: 27 de marzo en Jr. Chota 1121, Cercado de Lima.',
        fecha_actualizacion: ts,
      },
      {
        clave: 'admision_costos',
        categoria: 'Admisión',
        titulo: 'Costos de Postulación y Pensiones',
        valor:
          'El IDC es un Instituto de Educación Superior Tecnológico Público: NO se cobran mensualidades. Derecho único de inscripción y carpeta de admisión: S/ 120.00.',
        fecha_actualizacion: ts,
      },
      {
        clave: 'matricula_cronograma',
        categoria: 'Estudiantes',
        titulo: 'Cronograma de Matrícula',
        valor:
          'Matrícula regular: del 09 al 20 de marzo vía portal Q10 Académico según orden de ciclo. Matrícula extemporánea: del 23 al 25 de marzo previa autorización de Secretaría.',
        fecha_actualizacion: ts,
      },
      {
        clave: 'pagos_cuentas',
        categoria: 'Estudiantes',
        titulo: 'Pagos y Cuentas Oficiales',
        valor:
          'Derecho de matrícula por ciclo: S/ 180.00. Los abonos se realizan en Caja Institucional (Jr. Chota 1121) o mediante el código de recaudación autorizado en Tesorería.',
        fecha_actualizacion: ts,
      },
      {
        clave: 'tramites_tupa',
        categoria: 'Estudiantes',
        titulo: 'Trámites TUPA y Convalidaciones',
        valor:
          'Constancia de estudios: S/ 25.00 (48 h) · Certificado modular/ciclo: S/ 45.00 (5 días hábiles) · Convalidación de unidades didácticas: S/ 80.00 por Mesa de Partes.',
        fecha_actualizacion: ts,
      },
      {
        clave: 'titulacion_egresados',
        categoria: 'Egresados',
        titulo: 'Trámite de Titulación Profesional',
        valor:
          'Requisitos: 6 ciclos aprobados, constancia de Experiencias Formativas en Situaciones Reales de Trabajo (EFSRT) e idioma básico. Carpeta de titulación: S/ 150.00. Entrega de carpetas en Secretaría Académica.',
        fecha_actualizacion: ts,
      },
      {
        clave: 'horarios_presenciales',
        categoria: 'General',
        titulo: 'Horarios Presenciales de Oficinas',
        valor:
          'Caja y Tesorería: L–V 08:30–13:00 y 17:00–20:30 · Secretaría Académica y Mesa de Partes: L–V 08:00–13:00 y 17:00–21:30 · Sede: Jr. Chota 1121, Cercado de Lima.',
        fecha_actualizacion: ts,
      },
      {
        clave: 'q10_acceso',
        categoria: 'Estudiantes',
        titulo: 'Acceso a Plataforma Q10',
        valor:
          'Ingresa a Q10 Académico IDC con tu número de DNI como usuario y clave inicial. Si olvidaste tu acceso, solicita restablecimiento en Secretaría Académica o soporte Q10.',
        fecha_actualizacion: ts,
      },
    ];
    for (const p of initialParams) {
      execute(
        db,
        `INSERT INTO BD_Parametros_Dinamicos (clave, categoria, titulo, valor, fecha_actualizacion)
         VALUES (?, ?, ?, ?, ?)`,
        [p.clave, p.categoria, p.titulo, p.valor, p.fecha_actualizacion]
      );
    }
  }

  const leadCount = queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM BD_Leads_Postulantes'
  );
  if ((leadCount?.count ?? 0) === 0) {
    const ts = nowLimaIso();
    const leads = [
      {
        fecha_registro: ts,
        dni: '78901234',
        nombres: 'Andrea Vargas Lozano',
        telefono: '987654321',
        carrera_interes: 'Diseño de Modas',
        estado_atencion: 'Nuevo',
      },
      {
        fecha_registro: ts,
        dni: '77654321',
        nombres: 'Rodrigo Salas Medina',
        telefono: '965432189',
        carrera_interes: 'Comunicación Audiovisual',
        estado_atencion: 'Contactado',
      },
      {
        fecha_registro: ts,
        dni: '76543210',
        nombres: 'Fiorella Quispe Ramos',
        telefono: '943210987',
        carrera_interes: 'Diseño de Interiores',
        estado_atencion: 'Inscrito',
      },
    ];
    for (const l of leads) {
      execute(
        db,
        `INSERT INTO BD_Leads_Postulantes (fecha_registro, dni, nombres, telefono, carrera_interes, estado_atencion)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          l.fecha_registro,
          l.dni,
          l.nombres,
          l.telefono,
          l.carrera_interes,
          l.estado_atencion,
        ]
      );
    }
  }

  const ticketCount = queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM Tickets_Pendientes'
  );
  if ((ticketCount?.count ?? 0) === 0) {
    const ts = nowLimaIso();
    execute(
      db,
      `INSERT INTO Tickets_Pendientes (id_sesion, area, tipo_usuario, dni_usuario, nombre_usuario, consulta, estado, horario_estado, fecha_creacion, respuesta_admin)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'demo-ses-01',
        'Admisión',
        'Postulante',
        '78901234',
        'Andrea Vargas Lozano',
        'Consulta sobre convalidación por traslado externo para Diseño de Modas.',
        'Pendiente',
        'Fuera de horario',
        ts,
        null,
      ]
    );
    execute(
      db,
      `INSERT INTO Tickets_Pendientes (id_sesion, area, tipo_usuario, dni_usuario, nombre_usuario, consulta, estado, horario_estado, fecha_creacion, respuesta_admin)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        'demo-ses-02',
        'Secretaría',
        'Estudiante',
        '71234567',
        'Valeria Mendoza Quispe',
        'Necesito actualizar mi correo institucional en Q10 para acceder al aula.',
        'Atendido',
        'Turno 1 activo',
        ts,
        'Correo restablecido en Q10 y credenciales enviadas.',
      ]
    );
  }

  const logCount = queryOne<{ count: number }>(
    db,
    'SELECT COUNT(*) as count FROM BD_Logs_Consultas'
  );
  if ((logCount?.count ?? 0) === 0) {
    const ts = nowLimaIso();
    const initialLogs = [
      {
        id_sesion: 'demo-ses-01',
        dni_usuario: '78901234',
        tipo_usuario: 'Postulante',
        intencion_consultada: 'postulante_costos',
        texto_usuario: 'Cuánto cuesta la mensualidad en Diseño de Modas',
        texto_no_entendido: null,
        confianza_ml: 0.91,
        motor_ia: 'ML Local (TF-IDF + Naive Bayes)',
        timestamp: ts,
      },
      {
        id_sesion: 'demo-ses-02',
        dni_usuario: '71234567',
        tipo_usuario: 'Estudiante',
        intencion_consultada: 'estudiante_q10',
        texto_usuario: 'No puedo entrar a mi plataforma Q10 para ver mis notas',
        texto_no_entendido: null,
        confianza_ml: 0.88,
        motor_ia: 'ML Local (TF-IDF + Naive Bayes)',
        timestamp: ts,
      },
      {
        id_sesion: 'demo-ses-03',
        dni_usuario: null,
        tipo_usuario: 'Sin clasificar',
        intencion_consultada: 'fallback_derivacion',
        texto_usuario: 'Quiero saber si prestan cámaras para grabar fuera de Lima',
        texto_no_entendido: 'Quiero saber si prestan cámaras para grabar fuera de Lima',
        confianza_ml: 0.24,
        motor_ia: 'Híbrido (ML + Gemini AI)',
        timestamp: ts,
      },
    ];
    for (const log of initialLogs) {
      execute(
        db,
        `INSERT INTO BD_Logs_Consultas (id_sesion, dni_usuario, tipo_usuario, intencion_consultada, texto_usuario, texto_no_entendido, confianza_ml, motor_ia, timestamp)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          log.id_sesion,
          log.dni_usuario,
          log.tipo_usuario,
          log.intencion_consultada,
          log.texto_usuario,
          log.texto_no_entendido,
          log.confianza_ml,
          log.motor_ia,
          log.timestamp,
        ]
      );
    }
  }
}

export async function listStudents(): Promise<StudentRecord[]> {
  const db = await getDb();
  return queryAll<StudentRecord>(
    db,
    'SELECT dni, nombres_apellidos, carrera, ciclo_actual, estado FROM BD_Estudiantes_Matriculados ORDER BY nombres_apellidos ASC'
  );
}

export async function findStudentByDni(dni: string): Promise<StudentRecord | null> {
  const db = await getDb();
  return queryOne<StudentRecord>(
    db,
    'SELECT dni, nombres_apellidos, carrera, ciclo_actual, estado FROM BD_Estudiantes_Matriculados WHERE dni = ?',
    [dni]
  );
}

export async function upsertStudent(student: StudentRecord): Promise<StudentRecord> {
  const db = await getDb();
  execute(
    db,
    `INSERT INTO BD_Estudiantes_Matriculados (dni, nombres_apellidos, carrera, ciclo_actual, estado)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(dni) DO UPDATE SET
       nombres_apellidos = excluded.nombres_apellidos,
       carrera = excluded.carrera,
       ciclo_actual = excluded.ciclo_actual,
       estado = excluded.estado`,
    [
      student.dni.trim(),
      student.nombres_apellidos.trim(),
      student.carrera.trim(),
      student.ciclo_actual.trim(),
      student.estado.trim(),
    ]
  );
  return student;
}

export async function deleteStudent(dni: string): Promise<void> {
  const db = await getDb();
  execute(db, 'DELETE FROM BD_Estudiantes_Matriculados WHERE dni = ?', [dni]);
}

export async function listLeads(): Promise<LeadRecord[]> {
  const db = await getDb();
  return queryAll<LeadRecord>(
    db,
    'SELECT id_lead, fecha_registro, dni, nombres, telefono, carrera_interes, estado_atencion FROM BD_Leads_Postulantes ORDER BY id_lead DESC'
  );
}

export async function createLead(lead: {
  dni: string;
  nombres: string;
  telefono: string;
  carrera_interes: string;
  estado_atencion?: string;
}): Promise<LeadRecord> {
  const db = await getDb();
  const ts = nowLimaIso();
  const estado = lead.estado_atencion || 'Nuevo';
  execute(
    db,
    `INSERT INTO BD_Leads_Postulantes (fecha_registro, dni, nombres, telefono, carrera_interes, estado_atencion)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [ts, lead.dni.trim(), lead.nombres.trim(), lead.telefono.trim(), lead.carrera_interes.trim(), estado]
  );
  const created = queryOne<LeadRecord>(
    db,
    'SELECT id_lead, fecha_registro, dni, nombres, telefono, carrera_interes, estado_atencion FROM BD_Leads_Postulantes ORDER BY id_lead DESC LIMIT 1'
  );
  return created!;
}

export async function updateLeadStatus(idLead: number, estado_atencion: string): Promise<void> {
  const db = await getDb();
  execute(
    db,
    'UPDATE BD_Leads_Postulantes SET estado_atencion = ? WHERE id_lead = ?',
    [estado_atencion, idLead]
  );
}

export async function deleteLead(idLead: number): Promise<void> {
  const db = await getDb();
  execute(db, 'DELETE FROM BD_Leads_Postulantes WHERE id_lead = ?', [idLead]);
}

export async function listDynamicParams(): Promise<DynamicParamRecord[]> {
  const db = await getDb();
  return queryAll<DynamicParamRecord>(
    db,
    'SELECT clave, categoria, titulo, valor, fecha_actualizacion FROM BD_Parametros_Dinamicos ORDER BY categoria, clave'
  );
}

export async function getDynamicParamMap(): Promise<Record<string, DynamicParamRecord>> {
  const rows = await listDynamicParams();
  const map: Record<string, DynamicParamRecord> = {};
  for (const row of rows) {
    map[row.clave] = row;
  }
  return map;
}

export async function updateDynamicParam(clave: string, valor: string): Promise<DynamicParamRecord | null> {
  const db = await getDb();
  const ts = nowLimaIso();
  execute(
    db,
    'UPDATE BD_Parametros_Dinamicos SET valor = ?, fecha_actualizacion = ? WHERE clave = ?',
    [valor.trim(), ts, clave]
  );
  return queryOne<DynamicParamRecord>(
    db,
    'SELECT clave, categoria, titulo, valor, fecha_actualizacion FROM BD_Parametros_Dinamicos WHERE clave = ?',
    [clave]
  );
}

export async function createLogConsulta(log: Omit<LogConsultaRecord, 'id_log' | 'timestamp'>): Promise<void> {
  const db = await getDb();
  const ts = nowLimaIso();
  execute(
    db,
    `INSERT INTO BD_Logs_Consultas (id_sesion, dni_usuario, tipo_usuario, intencion_consultada, texto_usuario, texto_no_entendido, confianza_ml, motor_ia, timestamp)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      log.id_sesion,
      log.dni_usuario,
      log.tipo_usuario,
      log.intencion_consultada,
      log.texto_usuario,
      log.texto_no_entendido,
      log.confianza_ml,
      log.motor_ia,
      ts,
    ]
  );
}

export async function listLogsConsultas(limit = 100): Promise<LogConsultaRecord[]> {
  const db = await getDb();
  return queryAll<LogConsultaRecord>(
    db,
    'SELECT id_log, id_sesion, dni_usuario, tipo_usuario, intencion_consultada, texto_usuario, texto_no_entendido, confianza_ml, motor_ia, timestamp FROM BD_Logs_Consultas ORDER BY id_log DESC LIMIT ?',
    [limit]
  );
}

export async function createTicket(ticket: {
  id_sesion: string;
  area: string;
  tipo_usuario: string;
  dni_usuario?: string | null;
  nombre_usuario?: string | null;
  consulta: string;
  horario_estado: string;
}): Promise<TicketRecord> {
  const db = await getDb();
  const ts = nowLimaIso();
  execute(
    db,
    `INSERT INTO Tickets_Pendientes (id_sesion, area, tipo_usuario, dni_usuario, nombre_usuario, consulta, estado, horario_estado, fecha_creacion, respuesta_admin)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ticket.id_sesion,
      ticket.area,
      ticket.tipo_usuario,
      ticket.dni_usuario || null,
      ticket.nombre_usuario || null,
      ticket.consulta.trim(),
      'Pendiente',
      ticket.horario_estado,
      ts,
      null,
    ]
  );
  const created = queryOne<TicketRecord>(
    db,
    'SELECT id_ticket, id_sesion, area, tipo_usuario, dni_usuario, nombre_usuario, consulta, estado, horario_estado, fecha_creacion, respuesta_admin FROM Tickets_Pendientes ORDER BY id_ticket DESC LIMIT 1'
  );
  return created!;
}

export async function listTickets(): Promise<TicketRecord[]> {
  const db = await getDb();
  return queryAll<TicketRecord>(
    db,
    'SELECT id_ticket, id_sesion, area, tipo_usuario, dni_usuario, nombre_usuario, consulta, estado, horario_estado, fecha_creacion, respuesta_admin FROM Tickets_Pendientes ORDER BY id_ticket DESC'
  );
}

export async function updateTicket(
  idTicket: number,
  estado: string,
  respuestaAdmin?: string | null
): Promise<void> {
  const db = await getDb();
  execute(
    db,
    'UPDATE Tickets_Pendientes SET estado = ?, respuesta_admin = ? WHERE id_ticket = ?',
    [estado, respuestaAdmin ?? null, idTicket]
  );
}

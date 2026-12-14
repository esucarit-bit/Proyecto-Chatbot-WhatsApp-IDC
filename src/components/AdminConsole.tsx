import { useState } from 'react';
import { Check, Download, EyeOff, Plus, RefreshCw, Search, Trash2 } from 'lucide-react';
import type {
  ClockSimulationMode,
  DynamicParamRecord,
  LeadRecord,
  LogConsultaRecord,
  StudentRecord,
  TicketRecord,
} from '../types/idc';

interface AdminConsoleProps {
  students: StudentRecord[];
  leads: LeadRecord[];
  params: DynamicParamRecord[];
  tickets: TicketRecord[];
  logs: LogConsultaRecord[];
  clockMode: ClockSimulationMode;
  onClockModeChange: (mode: ClockSimulationMode) => void;
  onRefresh: () => Promise<void>;
  onTestDniInChat: (dni: string) => void;
  onHideInternalTools: () => void;
}

type ConsoleTab = 'students' | 'leads' | 'params' | 'tickets' | 'logs';

const CAREERS = [
  'Diseño Publicitario',
  'Diseño de Modas',
  'Diseño de Interiores',
  'Comunicación Audiovisual',
];

export function AdminConsole({
  students,
  leads,
  params,
  tickets,
  logs,
  clockMode,
  onClockModeChange,
  onRefresh,
  onTestDniInChat,
  onHideInternalTools,
}: AdminConsoleProps) {
  const [tab, setTab] = useState<ConsoleTab>('students');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFeedback, setStatusFeedback] = useState<string | null>(null);

  const [studentForm, setStudentForm] = useState<StudentRecord>({
    dni: '',
    nombres_apellidos: '',
    carrera: CAREERS[0],
    ciclo_actual: 'I Ciclo',
    estado: 'Activo',
  });

  const [leadForm, setLeadForm] = useState({
    dni: '',
    nombres: '',
    telefono: '',
    carrera_interes: CAREERS[0],
    estado_atencion: 'Nuevo',
  });

  const [paramDrafts, setParamDrafts] = useState<Record<string, string>>({});
  const [ticketReplies, setTicketReplies] = useState<Record<number, string>>({});

  const showToast = (msg: string) => {
    setStatusFeedback(msg);
    setTimeout(() => setStatusFeedback(null), 3500);
  };

  const handleSaveStudent = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/students', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(studentForm),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(`Error: ${data.error}`);
      return;
    }
    setStudentForm({
      dni: '',
      nombres_apellidos: '',
      carrera: CAREERS[0],
      ciclo_actual: 'I Ciclo',
      estado: 'Activo',
    });
    await onRefresh();
    showToast(`Estudiante con DNI ${data.dni} guardado en SQLite.`);
  };

  const handleDeleteStudent = async (dni: string) => {
    await fetch(`/api/students/${dni}`, { method: 'DELETE' });
    await onRefresh();
    showToast(`Registro DNI ${dni} eliminado.`);
  };

  const handleSaveLead = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/leads', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(leadForm),
    });
    const data = await res.json();
    if (!res.ok) {
      showToast(`Error: ${data.error}`);
      return;
    }
    setLeadForm({
      dni: '',
      nombres: '',
      telefono: '',
      carrera_interes: CAREERS[0],
      estado_atencion: 'Nuevo',
    });
    await onRefresh();
    showToast(`Postulante #${data.id_lead} insertado en BD_Leads_Postulantes.`);
  };

  const handleLeadStatus = async (idLead: number, estado_atencion: string) => {
    await fetch(`/api/leads/${idLead}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado_atencion }),
    });
    await onRefresh();
    showToast(`Estado del lead #${idLead} actualizado a ${estado_atencion}.`);
  };

  const handleDeleteLead = async (idLead: number) => {
    await fetch(`/api/leads/${idLead}`, { method: 'DELETE' });
    await onRefresh();
    showToast(`Lead #${idLead} eliminado.`);
  };

  const handleSaveParam = async (clave: string, fallbackValue: string) => {
    const valor = (paramDrafts[clave] ?? fallbackValue).trim();
    const res = await fetch(`/api/params/${clave}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ valor }),
    });
    if (!res.ok) {
      showToast('No se pudo actualizar el parámetro.');
      return;
    }
    await onRefresh();
    showToast(`Parámetro "${clave}" actualizado en vivo para el portal y el chatbot.`);
  };

  const handleResolveTicket = async (idTicket: number, estado: string) => {
    const respuesta_admin = ticketReplies[idTicket] ?? 'Atendido desde Consola Admisión/Secretaría.';
    await fetch(`/api/tickets/${idTicket}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ estado, respuesta_admin }),
    });
    await onRefresh();
    showToast(`Ticket #${idTicket} marcado como ${estado}.`);
  };

  const filteredStudents = students.filter(
    (s) =>
      s.dni.includes(searchTerm) ||
      s.nombres_apellidos.toLowerCase().includes(searchTerm.toLowerCase()) ||
      s.carrera.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const pendingTicketsCount = tickets.filter((t) => t.estado === 'Pendiente').length;

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 lg:flex-row lg:items-center">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-[#B91C1C]">
            Consola Operativa · Base de Datos SQLite Portable
          </p>
          <h1 className="mt-1 text-2xl font-bold text-[#0B2545] sm:text-3xl">
            Admisión, Secretaría y Pruebas de Datos
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Inserta estudiantes, registra leads, edita parámetros dinámicos y simula los horarios del
            servidor en tiempo real.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex w-full items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs sm:w-auto">
            <span className="font-semibold text-slate-500">Reloj servidor:</span>
            <select
              value={clockMode}
              onChange={(e) => onClockModeChange(e.target.value as ClockSimulationMode)}
              className="font-semibold text-[#0B2545] focus:outline-none"
            >
              <option value="live">Hora real (Lima)</option>
              <option value="turno1">Turno 1 · L-V 10:30</option>
              <option value="turno2">Turno 2 · L-V 19:00</option>
              <option value="fuera_horario">Fuera de horario · 22:30</option>
              <option value="fin_semana">Fin de semana · Sáb 11:00</option>
            </select>
          </div>
          <button
            type="button"
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Actualizar
          </button>
          <a
            href="/api/db/export"
            download="idc_chatbot.sqlite"
            className="inline-flex items-center gap-2 rounded-lg border border-[#0B2545]/30 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-[#0B2545] hover:bg-slate-100"
          >
            <Download className="h-3.5 w-3.5" />
            Descargar .sqlite
          </a>
          <button
            type="button"
            onClick={onHideInternalTools}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100"
          >
            <EyeOff className="h-3.5 w-3.5" />
            Ocultar Consola e IA
          </button>
        </div>
      </div>

      {statusFeedback && (
        <div className="mt-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-medium text-emerald-900">
          {statusFeedback}
        </div>
      )}

      {/* Métricas de BD */}
      <div className="mt-6 grid grid-cols-2 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:grid-cols-5 sm:divide-x sm:divide-y-0">
        <div className="border-r border-slate-200 p-4 sm:border-r-0">
          <p className="text-xs text-slate-500">Estudiantes</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums sm:text-2xl">
            {students.length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Leads Postulantes</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums sm:text-2xl">
            {leads.length}
          </p>
        </div>
        <div className="border-r border-slate-200 p-4 sm:border-r-0">
          <p className="text-xs text-slate-500">Parámetros</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums sm:text-2xl">
            {params.length}
          </p>
        </div>
        <div className="p-4">
          <p className="text-xs text-slate-500">Tickets Pendientes</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#B91C1C] tabular-nums sm:text-2xl">
            {pendingTicketsCount}
          </p>
        </div>
        <div className="col-span-2 p-4 sm:col-span-1">
          <p className="text-xs text-slate-500">Consultas Log</p>
          <p className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums sm:text-2xl">
            {logs.length}
          </p>
        </div>
      </div>

      {/* Pestañas */}
      <div className="mt-6 flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100 p-1">
        {(
          [
            { id: 'students', label: 'Estudiantes (DNI)' },
            { id: 'leads', label: 'Leads Postulantes' },
            { id: 'params', label: 'Parámetros Dinámicos' },
            { id: 'tickets', label: `Tickets (${pendingTicketsCount})` },
            { id: 'logs', label: 'Logs IA/NLP' },
          ] as Array<{ id: ConsoleTab; label: string }>
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              tab === item.id
                ? 'bg-white text-[#0B2545] shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Estudiantes */}
      {tab === 'students' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveStudent}
            className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4"
          >
            <h2 className="text-base font-bold text-[#0B2545]">
              Insertar / Actualizar Estudiante
            </h2>
            <div>
              <label className="block text-xs font-medium text-slate-600">DNI (8 dígitos)</label>
              <input
                type="text"
                maxLength={8}
                required
                value={studentForm.dni}
                onChange={(e) => setStudentForm({ ...studentForm, dni: e.target.value })}
                placeholder="Ej. 70112233"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">
                Nombres y apellidos
              </label>
              <input
                type="text"
                required
                value={studentForm.nombres_apellidos}
                onChange={(e) =>
                  setStudentForm({ ...studentForm, nombres_apellidos: e.target.value })
                }
                placeholder="Ej. Lucero Medina Vega"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Carrera</label>
              <select
                value={studentForm.carrera}
                onChange={(e) => setStudentForm({ ...studentForm, carrera: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {CAREERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600">Ciclo actual</label>
                <select
                  value={studentForm.ciclo_actual}
                  onChange={(e) =>
                    setStudentForm({ ...studentForm, ciclo_actual: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  {['I Ciclo', 'II Ciclo', 'III Ciclo', 'IV Ciclo', 'V Ciclo', 'VI Ciclo'].map(
                    (c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    )
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600">Estado</label>
                <select
                  value={studentForm.estado}
                  onChange={(e) => setStudentForm({ ...studentForm, estado: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
                >
                  <option value="Activo">Activo</option>
                  <option value="Reserva de matrícula">Reserva</option>
                  <option value="Egresado">Egresado</option>
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#133866]"
            >
              <Plus className="h-4 w-4" />
              Guardar en Padrón SQLite
            </button>
          </form>

          <div className="min-w-0 rounded-xl border border-slate-200 bg-white lg:col-span-8">
            <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-[#0B2545]">Padrón de Estudiantes</h2>
              <div className="relative w-full sm:w-64">
                <Search className="absolute top-2.5 left-3 h-4 w-4 text-slate-400" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar por DNI o nombre..."
                  className="w-full rounded-lg border border-slate-300 py-1.5 pr-3 pl-9 text-sm"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">DNI</th>
                    <th className="px-4 py-3">Estudiante</th>
                    <th className="px-4 py-3">Carrera</th>
                    <th className="px-4 py-3">Ciclo / Estado</th>
                    <th className="px-4 py-3 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {filteredStudents.map((s) => (
                    <tr key={s.dni} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-mono font-semibold text-[#0B2545]">
                        {s.dni}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-900">
                        {s.nombres_apellidos}
                      </td>
                      <td className="px-4 py-3 text-slate-600">{s.carrera}</td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        {s.ciclo_actual} · {s.estado}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onTestDniInChat(s.dni)}
                            className="rounded border border-emerald-600/30 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 whitespace-nowrap"
                          >
                            Probar en Chat
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteStudent(s.dni)}
                            className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                            aria-label={`Eliminar estudiante ${s.dni}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredStudents.length === 0 && (
                    <tr>
                      <td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-500">
                        No hay estudiantes que coincidan con tu búsqueda.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: Leads */}
      {tab === 'leads' && (
        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
          <form
            onSubmit={handleSaveLead}
            className="min-w-0 space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-4"
          >
            <h2 className="text-base font-bold text-[#0B2545]">Insertar Lead Manual</h2>
            <div>
              <label className="block text-xs font-medium text-slate-600">DNI (8 dígitos)</label>
              <input
                type="text"
                maxLength={8}
                required
                value={leadForm.dni}
                onChange={(e) => setLeadForm({ ...leadForm, dni: e.target.value })}
                placeholder="Ej. 74561234"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Nombres y apellidos</label>
              <input
                type="text"
                required
                value={leadForm.nombres}
                onChange={(e) => setLeadForm({ ...leadForm, nombres: e.target.value })}
                placeholder="Ej. Piero Castro Díaz"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Teléfono</label>
              <input
                type="text"
                required
                value={leadForm.telefono}
                onChange={(e) => setLeadForm({ ...leadForm, telefono: e.target.value })}
                placeholder="987654321"
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 font-mono text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600">Carrera de interés</label>
              <select
                value={leadForm.carrera_interes}
                onChange={(e) => setLeadForm({ ...leadForm, carrera_interes: e.target.value })}
                className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {CAREERS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B2545] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#133866]"
            >
              <Plus className="h-4 w-4" />
              Registrar Postulante
            </button>
          </form>

          <div className="min-w-0 overflow-x-auto rounded-xl border border-slate-200 bg-white lg:col-span-8">
            <table className="w-full min-w-[600px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3">ID / Fecha</th>
                  <th className="px-4 py-3">Postulante</th>
                  <th className="px-4 py-3">Teléfono</th>
                  <th className="px-4 py-3">Carrera</th>
                  <th className="px-4 py-3">Estado</th>
                  <th className="px-4 py-3 text-right">Eliminar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {leads.map((l) => (
                  <tr key={l.id_lead} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-mono text-xs text-slate-600">
                      #{l.id_lead} · {l.fecha_registro}
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">{l.nombres}</p>
                      <p className="font-mono text-xs text-slate-500">DNI {l.dni}</p>
                    </td>
                    <td className="px-4 py-3 font-mono text-slate-700">{l.telefono}</td>
                    <td className="px-4 py-3 text-slate-700">{l.carrera_interes}</td>
                    <td className="px-4 py-3">
                      <select
                        value={l.estado_atencion}
                        onChange={(e) => void handleLeadStatus(l.id_lead, e.target.value)}
                        className="rounded border border-slate-300 bg-white px-2 py-1 text-xs font-semibold text-slate-800"
                      >
                        <option value="Nuevo">Nuevo</option>
                        <option value="Contactado">Contactado</option>
                        <option value="Inscrito">Inscrito</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => void handleDeleteLead(l.id_lead)}
                        className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label={`Eliminar lead ${l.id_lead}`}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: Parámetros Dinámicos */}
      {tab === 'params' && (
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
          {params.map((p) => (
            <div key={p.clave} className="min-w-0 rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-semibold text-[#B91C1C]">{p.categoria}</p>
                <p className="font-mono text-[11px] text-slate-500">
                  Actualizado: {p.fecha_actualizacion}
                </p>
              </div>
              <h3 className="mt-1 text-base font-bold text-[#0B2545]">{p.titulo}</h3>
              <textarea
                rows={3}
                value={paramDrafts[p.clave] ?? p.valor}
                onChange={(e) =>
                  setParamDrafts((prev) => ({ ...prev, [p.clave]: e.target.value }))
                }
                className="mt-3 w-full rounded-lg border border-slate-300 p-2.5 text-sm text-slate-800 focus:border-[#0B2545] focus:outline-none"
              />
              <div className="mt-3 flex items-center justify-between gap-2">
                <span className="truncate font-mono text-xs text-slate-400">{p.clave}</span>
                <button
                  type="button"
                  onClick={() => void handleSaveParam(p.clave, p.valor)}
                  className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#0B2545] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#133866]"
                >
                  <Check className="h-3.5 w-3.5" />
                  Guardar cambio
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 4: Tickets Pendientes */}
      {tab === 'tickets' && (
        <div className="mt-6 space-y-4">
          {tickets.map((t) => (
            <div key={t.id_ticket} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono font-bold text-[#0B2545]">
                    Ticket #{t.id_ticket}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-slate-800">Área: {t.area}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-600">{t.tipo_usuario}</span>
                  <span aria-hidden="true">·</span>
                  <span className="text-slate-500">{t.horario_estado}</span>
                </div>
                <span
                  className={`font-mono text-xs font-bold ${
                    t.estado === 'Pendiente' ? 'text-[#B91C1C]' : 'text-[#16A34A]'
                  }`}
                >
                  {t.estado} · {t.fecha_creacion}
                </span>
              </div>

              <p className="mt-3 text-sm font-medium text-slate-900">"{t.consulta}"</p>
              {(t.nombre_usuario || t.dni_usuario) && (
                <p className="mt-1 font-mono text-xs text-slate-500">
                  Usuario: {t.nombre_usuario || 'No registrado'} · DNI: {t.dni_usuario || 'N/A'}
                </p>
              )}

              <div className="mt-4 flex flex-col gap-2 sm:flex-row">
                <input
                  type="text"
                  value={ticketReplies[t.id_ticket] ?? t.respuesta_admin ?? ''}
                  onChange={(e) =>
                    setTicketReplies((prev) => ({ ...prev, [t.id_ticket]: e.target.value }))
                  }
                  placeholder="Escribe respuesta o nota de atención..."
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"
                />
                <button
                  type="button"
                  onClick={() => void handleResolveTicket(t.id_ticket, 'Atendido')}
                  className="rounded-lg bg-[#16A34A] px-4 py-2 text-xs font-semibold text-white hover:bg-[#15803D] whitespace-nowrap shrink-0"
                >
                  Marcar Atendido
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* TAB 5: Logs de Consultas */}
      {tab === 'logs' && (
        <div className="mt-6 overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full min-w-[680px] text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-600">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Tipo / DNI</th>
                <th className="px-4 py-3">Texto de Usuario</th>
                <th className="px-4 py-3">Intención Clasificada</th>
                <th className="px-4 py-3 text-right">Confianza</th>
                <th className="px-4 py-3">Motor IA/ML</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {logs.map((log) => (
                <tr key={log.id_log} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-mono text-slate-500 whitespace-nowrap">
                    {log.timestamp}
                  </td>
                  <td className="px-4 py-3 text-slate-700">
                    {log.tipo_usuario}
                    {log.dni_usuario ? ` · ${log.dni_usuario}` : ''}
                  </td>
                  <td className="px-4 py-3 text-slate-900">
                    {log.texto_usuario}
                    {log.texto_no_entendido && (
                      <span className="ml-2 font-mono text-[11px] font-semibold text-[#B91C1C]">
                        [Fallback]
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 font-mono font-semibold text-[#0B2545]">
                    {log.intencion_consultada}
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {(log.confianza_ml * 100).toFixed(0)}%
                  </td>
                  <td className="px-4 py-3 text-slate-600">{log.motor_ia}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

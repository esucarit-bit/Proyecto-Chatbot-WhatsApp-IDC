import {
  ArrowRight,
  BookOpen,
  Calendar,
  ExternalLink,
  GraduationCap,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Unlock,
} from 'lucide-react';
import { HERO_CAMPUS_IMAGE, IDC_CAREERS } from '../data/careers';
import type { CareerInfo, DynamicParamRecord } from '../types/idc';

interface IdcPortalProps {
  params: DynamicParamRecord[];
  showInternalTools: boolean;
  onToggleInternalTools: () => void;
  onOpenCareerPlan: (career: CareerInfo) => void;
  onOpenWhatsappFlow: (initialMessage?: string) => void;
  onGoToConsole: () => void;
}

export function IdcPortal({
  params,
  showInternalTools,
  onToggleInternalTools,
  onOpenCareerPlan,
  onOpenWhatsappFlow,
  onGoToConsole,
}: IdcPortalProps) {
  const paramMap = Object.fromEntries(params.map((p) => [p.clave, p]));

  return (
    <div className="bg-white text-slate-900">
      {/* Hero Institucional IDC */}
      <section id="institucional" className="border-b border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12 lg:py-16">
          <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
            <div className="flex min-w-0 flex-col justify-between lg:col-span-6">
              <div>
                <p className="text-xs font-semibold tracking-wide text-[#B91C1C]">
                  I.E.S.T.P. Diseño y Comunicación · RVM N° 164-2025-MINEDU
                </p>
                <h1 className="mt-3 text-balance text-2xl font-extrabold tracking-tight text-[#0B2545] sm:text-4xl lg:text-5xl lg:leading-[1.1]">
                  Formamos los creativos que transforman la industria visual
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-relaxed text-slate-600 sm:mt-5 sm:text-base">
                  Primer instituto tecnológico público licenciado por el MINEDU en Lima Metropolitana.
                  Estudia una carrera profesional técnica de 3 años sin pagos de mensualidad y obtén
                  tu Título a Nombre de la Nación.
                </p>
              </div>

              <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center">
                <button
                  type="button"
                  onClick={() => onOpenWhatsappFlow('1')}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#0B2545] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#133866] sm:w-auto"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  <span>Consultar Admisión por WhatsApp</span>
                </button>
                <a
                  href="#carreras"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-100 sm:w-auto"
                >
                  <span>Explorar Carreras</span>
                  <ArrowRight className="h-4 w-4 shrink-0" />
                </a>
              </div>
            </div>

            <div className="min-w-0 lg:col-span-6">
              <div className="relative h-full min-h-[220px] overflow-hidden rounded-2xl border border-slate-200 bg-slate-200 sm:min-h-[280px]">
                <img
                  src={HERO_CAMPUS_IMAGE}
                  alt="Estudiantes del Instituto de Diseño y Comunicación trabajando en taller creativo"
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-950/45 to-transparent p-4 text-white sm:p-6">
                  <p className="text-[11px] font-medium text-slate-200 sm:text-xs">
                    Sede Central · Jirón Chota N° 1121, Cercado de Lima
                  </p>
                  <p className="mt-1 text-sm font-semibold sm:text-base">
                    Talleres presenciales de Diseño, Moda, Interiores y Cine
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Tira de evidencia institucional debajo del Hero */}
          <div className="mt-8 grid grid-cols-1 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white sm:mt-10 sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0">
            <div className="p-4 sm:border-r sm:border-slate-200 sm:p-5 lg:border-r-0">
              <p className="font-mono text-xl font-bold text-[#0B2545] tabular-nums sm:text-2xl">
                1965
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Más de 60 años formando profesionales en Lima
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-mono text-xl font-bold text-[#0B2545] tabular-nums sm:text-2xl">
                4 Carreras
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Duración de 3 años · Título a Nombre de la Nación
              </p>
            </div>
            <div className="p-4 sm:border-r sm:border-slate-200 sm:p-5 lg:border-r-0">
              <p className="font-mono text-xl font-bold text-[#16A34A] tabular-nums sm:text-2xl">
                S/ 0.00
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Institución pública sin cuotas de mensualidad
              </p>
            </div>
            <div className="p-4 sm:p-5">
              <p className="font-mono text-xl font-bold text-[#0B2545] tabular-nums sm:text-2xl">
                MINEDU
              </p>
              <p className="mt-1 text-xs font-medium text-slate-600">
                Licenciamiento oficial vigente RVM N° 164-2025
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Sección 01: Carreras Profesionales */}
      <section id="carreras" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="flex flex-col justify-between gap-4 border-b border-slate-200 pb-6 md:flex-row md:items-end">
          <div>
            <p className="text-xs font-semibold text-[#B91C1C]">
              01. Oferta Académica Licenciada
            </p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
              Nuestras Carreras Profesionales Técnicas
            </h2>
          </div>
          <p className="max-w-md text-sm text-slate-600">
            Programas de 6 ciclos académicos orientados a proyectos reales y Experiencias Formativas
            en Situaciones Reales de Trabajo (EFSRT).
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-6 sm:mt-10 sm:gap-8 md:grid-cols-2">
          {IDC_CAREERS.map((career, idx) => (
            <article
              key={career.slug}
              className="group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white transition-colors hover:border-slate-300"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <img
                  src={career.image}
                  alt={career.name}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
              </div>

              <div className="flex flex-1 flex-col justify-between p-5 sm:p-6">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-[#0B2545]">0{idx + 1}</span>
                    <span aria-hidden="true">·</span>
                    <span>{career.duration}</span>
                    <span aria-hidden="true">·</span>
                    <span>Presencial</span>
                  </div>
                  <h3 className="mt-2 text-lg font-bold text-[#0B2545] sm:text-xl">
                    {career.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{career.summary}</p>
                </div>

                <div className="mt-5 flex flex-col gap-2.5 border-t border-slate-100 pt-4 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center">
                  <button
                    type="button"
                    onClick={() => onOpenCareerPlan(career)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50"
                  >
                    <BookOpen className="h-3.5 w-3.5 shrink-0" />
                    <span>Ver Plan de Estudios PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onOpenWhatsappFlow(`Quiero estudiar ${career.name}`)}
                    className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#16A34A] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>Postular por WhatsApp</span>
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Sección 02: Admisión y Parámetros Dinámicos */}
      <section id="admision" className="border-y border-slate-200 bg-slate-50">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="text-xs font-semibold text-[#B91C1C]">
                02. Información Institucional Vigente
              </p>
              <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
                Admisión, Matrícula y Tarifario Vigente
              </h2>
            </div>
            {showInternalTools && (
              <button
                type="button"
                onClick={onGoToConsole}
                className="text-left text-xs font-semibold text-[#0B2545] underline underline-offset-4 hover:text-[#B91C1C]"
              >
                Editar parámetros en Consola de Secretaría →
              </button>
            )}
          </div>

          <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B2545]">
                <Calendar className="h-4 w-4 text-[#B91C1C]" />
                <h3>Proceso de Admisión</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {paramMap.admision_fechas?.valor ||
                  'Inscripciones abiertas para el periodo académico vigente.'}
              </p>
              <div className="mt-4 border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-900">Costos: </span>
                {paramMap.admision_costos?.valor}
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#0B2545]">
                <GraduationCap className="h-4 w-4 text-[#B91C1C]" />
                <h3>Matrícula de Estudiantes y Trámites</h3>
              </div>
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {paramMap.matricula_cronograma?.valor}
              </p>
              <div className="mt-4 border-t border-slate-100 pt-4 text-sm leading-relaxed text-slate-600">
                <span className="font-semibold text-slate-900">Tarifas TUPA: </span>
                {paramMap.tramites_tupa?.valor}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sección 03: Servicios Q10, Estudiantes y Egresados */}
      <section id="servicios" className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-xs font-semibold text-[#B91C1C]">03. Comunidad Académica IDC</p>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-[#0B2545] sm:text-3xl">
              Atención Digital para Estudiantes y Egresados
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-600">
              A través de nuestro asistente oficial en WhatsApp (+51 951 938 932), los estudiantes
              validan su DNI al instante para consultar matrícula, plataforma Q10 y trámites, mientras
              que nuestros egresados gestionan su titulación y bolsa laboral.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:col-span-7">
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div>
                <h3 className="text-lg font-bold text-[#0B2545]">Estudiantes · Q10 Académico</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  Consulta tu estado de matrícula, acceso al campus Q10, horarios de clases,
                  cuentas de pago y requisitos TUPA validando tu DNI de 8 dígitos.
                </p>
              </div>
              <div className="mt-5 flex flex-wrap gap-2 sm:mt-6">
                <button
                  type="button"
                  onClick={() => onOpenWhatsappFlow('2')}
                  className="rounded-lg bg-[#0B2545] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#133866]"
                >
                  Validar DNI en WhatsApp
                </button>
                <a
                  href="https://idc.edu.pe/web/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Web Oficial
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              </div>
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
              <div>
                <h3 className="text-lg font-bold text-[#0B2545]">Egresados · Titulación</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {paramMap.titulacion_egresados?.valor}
                </p>
              </div>
              <div className="mt-5 sm:mt-6">
                <button
                  type="button"
                  onClick={() => onOpenWhatsappFlow('3')}
                  className="rounded-lg border border-[#0B2545] px-4 py-2 text-xs font-semibold text-[#0B2545] transition-colors hover:bg-slate-50"
                >
                  Consultar Titulación y Bolsa
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Sección 04: Ubicación y Canales + Control discreto de acceso interno */}
      <footer className="border-t border-slate-200 bg-[#0B2545] text-white">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-14">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
            <div>
              <p className="text-xs font-semibold text-slate-300">Sede Central</p>
              <div className="mt-2 flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-300" />
                <div>
                  <p className="text-sm font-semibold">Jirón Chota N° 1121, Cercado de Lima</p>
                  <p className="mt-1 text-xs text-slate-300">
                    A una cuadra de Av. Garcilaso de la Vega (Wilson) y Estación España del Metropolitano.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-300">Horarios Presenciales</p>
              <p className="mt-2 text-sm leading-relaxed text-slate-200">
                {paramMap.horarios_presenciales?.valor}
              </p>
            </div>

            <div>
              <p className="text-xs font-semibold text-slate-300">Canales Oficiales</p>
              <div className="mt-2 space-y-1.5 text-sm text-slate-200">
                <p className="flex items-center gap-2">
                  <Phone className="h-3.5 w-3.5 shrink-0 text-slate-300" />
                  <span>Central: (01) 433-0262</span>
                </p>
                <p className="flex items-center gap-2">
                  <MessageCircle className="h-3.5 w-3.5 shrink-0 text-[#4ADE80]" />
                  <span>WhatsApp Bot: +51 951 938 932</span>
                </p>
                <p className="break-all text-xs text-slate-300">
                  admision@idc.edu.pe · mesadepartes@idc.edu.pe
                </p>
              </div>
            </div>
          </div>

          <div className="mt-10 flex flex-col items-start justify-between gap-4 border-t border-white/15 pt-6 text-xs text-slate-300 sm:flex-row sm:items-center">
            <p>
              Instituto de Educación Superior Tecnológico Público "Diseño y Comunicación" · Lima, Perú
            </p>
            <div className="flex flex-wrap items-center gap-4">
              <a
                href="https://idc.edu.pe/web/"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-white hover:underline"
              >
                Sitio oficial idc.edu.pe/web/
                <ExternalLink className="h-3 w-3" />
              </a>

              <button
                type="button"
                onClick={onToggleInternalTools}
                className="inline-flex items-center gap-1.5 rounded border border-white/20 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
                title="Mostrar u ocultar Consola Admin y Laboratorio IA"
              >
                {showInternalTools ? (
                  <>
                    <Unlock className="h-3 w-3" />
                    <span>Ocultar Consola e IA</span>
                  </>
                ) : (
                  <>
                    <Lock className="h-3 w-3" />
                    <span>Acceso Administrativo</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

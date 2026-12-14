import { useCallback, useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { AdminConsole } from './components/AdminConsole';
import { CareerPlanModal } from './components/CareerPlanModal';
import { IdcPortal } from './components/IdcPortal';
import { MlLabAndSnippet } from './components/MlLabAndSnippet';
import { WhatsAppChatbotWidget } from './components/WhatsAppChatbotWidget';
import { IDC_CAREERS } from './data/careers';
import type {
  BotMode,
  CareerInfo,
  ClockSimulationMode,
  DynamicParamRecord,
  LeadRecord,
  LogConsultaRecord,
  StudentRecord,
  TicketRecord,
} from './types/idc';

type ActiveView = 'portal' | 'console' | 'ml_lab';

export default function App() {
  const [activeView, setActiveView] = useState<ActiveView>('portal');
  const [showInternalTools, setShowInternalTools] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const [chatTriggerMessage, setChatTriggerMessage] = useState<string | null>(null);
  const [selectedCareer, setSelectedCareer] = useState<CareerInfo | null>(null);

  const [botMode, setBotMode] = useState<BotMode>('hibrido');
  const [clockMode, setClockMode] = useState<ClockSimulationMode>('live');

  const [students, setStudents] = useState<StudentRecord[]>([]);
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [params, setParams] = useState<DynamicParamRecord[]>([]);
  const [tickets, setTickets] = useState<TicketRecord[]>([]);
  const [logs, setLogs] = useState<LogConsultaRecord[]>([]);

  const refreshDatabaseData = useCallback(async () => {
    try {
      const [sRes, lRes, pRes, tRes, logRes] = await Promise.all([
        fetch('/api/students'),
        fetch('/api/leads'),
        fetch('/api/params'),
        fetch('/api/tickets'),
        fetch('/api/logs'),
      ]);
      if (sRes.ok) setStudents(await sRes.json());
      if (lRes.ok) setLeads(await lRes.json());
      if (pRes.ok) setParams(await pRes.json());
      if (tRes.ok) setTickets(await tRes.json());
      if (logRes.ok) setLogs(await logRes.json());
    } catch {
      // Silencioso en carga inicial si el servidor reinicia
    }
  }, []);

  useEffect(() => {
    void refreshDatabaseData();
  }, [refreshDatabaseData]);

  const handleOpenWhatsappFlow = (initialMessage?: string) => {
    setChatOpen(true);
    if (initialMessage) {
      setChatTriggerMessage(initialMessage);
    }
  };

  const handleOpenCareerPdfBySlug = (slug: string) => {
    const found = IDC_CAREERS.find((c) => c.slug === slug) || IDC_CAREERS[0];
    setSelectedCareer(found);
  };

  const handleNavigatePortalAnchor = (anchorId: string) => {
    setActiveView('portal');
    setTimeout(() => {
      document.getElementById(anchorId)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  const handleHideInternalTools = () => {
    setShowInternalTools(false);
    setActiveView('portal');
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-slate-50 text-slate-900">
      {/* Cabecera institucional de 3 zonas */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-xs">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-8 sm:px-6 sm:py-3.5">
          <button
            type="button"
            onClick={() => setActiveView('portal')}
            className="min-w-0 truncate text-left text-sm font-extrabold tracking-tight text-[#0B2545] sm:text-base"
          >
            IDC · Diseño y Comunicación
          </button>

          <nav className="hidden items-center gap-6 text-sm font-medium text-slate-600 md:flex">
            <button
              type="button"
              onClick={() => handleNavigatePortalAnchor('institucional')}
              className={`transition-colors hover:text-[#0B2545] whitespace-nowrap shrink-0 ${
                activeView === 'portal' ? 'font-semibold text-[#0B2545]' : ''
              }`}
            >
              Portal IDC
            </button>
            <button
              type="button"
              onClick={() => handleNavigatePortalAnchor('carreras')}
              className="transition-colors hover:text-[#0B2545] whitespace-nowrap shrink-0"
            >
              Carreras
            </button>
            <button
              type="button"
              onClick={() => handleNavigatePortalAnchor('admision')}
              className="transition-colors hover:text-[#0B2545] whitespace-nowrap shrink-0"
            >
              Admisión
            </button>
            {!showInternalTools && (
              <button
                type="button"
                onClick={() => handleNavigatePortalAnchor('servicios')}
                className="transition-colors hover:text-[#0B2545] whitespace-nowrap shrink-0"
              >
                Servicios Q10
              </button>
            )}
            {showInternalTools && (
              <>
                <button
                  type="button"
                  onClick={() => setActiveView('console')}
                  className={`transition-colors hover:text-[#0B2545] whitespace-nowrap shrink-0 ${
                    activeView === 'console'
                      ? 'font-semibold text-[#B91C1C] underline underline-offset-4'
                      : ''
                  }`}
                >
                  Consola Admin
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('ml_lab')}
                  className={`transition-colors hover:text-[#0B2545] whitespace-nowrap shrink-0 ${
                    activeView === 'ml_lab'
                      ? 'font-semibold text-[#B91C1C] underline underline-offset-4'
                      : ''
                  }`}
                >
                  Laboratorio IA
                </button>
              </>
            )}
          </nav>

          <button
            type="button"
            onClick={() => handleOpenWhatsappFlow()}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-[#16A34A] px-3 py-2 text-xs font-bold text-white transition-colors hover:bg-[#15803D] whitespace-nowrap sm:gap-2 sm:px-4"
          >
            <MessageCircle className="h-4 w-4" />
            <span>WhatsApp IDC</span>
          </button>
        </div>
      </header>

      {/* Navegación móvil compacta dentro del flujo de página */}
      <div className="flex items-center gap-2 overflow-x-auto border-b border-slate-200 bg-white px-4 py-2 md:hidden">
        <button
          type="button"
          onClick={() => handleNavigatePortalAnchor('institucional')}
          className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
            activeView === 'portal' ? 'bg-[#0B2545] text-white' : 'text-slate-600'
          }`}
        >
          Portal IDC
        </button>
        <button
          type="button"
          onClick={() => handleNavigatePortalAnchor('carreras')}
          className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0"
        >
          Carreras
        </button>
        <button
          type="button"
          onClick={() => handleNavigatePortalAnchor('admision')}
          className="rounded-md px-3 py-1.5 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0"
        >
          Admisión
        </button>
        {showInternalTools && (
          <>
            <button
              type="button"
              onClick={() => setActiveView('console')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeView === 'console' ? 'bg-[#B91C1C] text-white' : 'text-slate-700'
              }`}
            >
              Consola Admin
            </button>
            <button
              type="button"
              onClick={() => setActiveView('ml_lab')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold whitespace-nowrap shrink-0 ${
                activeView === 'ml_lab' ? 'bg-[#B91C1C] text-white' : 'text-slate-700'
              }`}
            >
              Laboratorio IA
            </button>
            <button
              type="button"
              onClick={handleHideInternalTools}
              className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 whitespace-nowrap shrink-0"
            >
              Ocultar
            </button>
          </>
        )}
      </div>

      <main>
        {activeView === 'portal' && (
          <IdcPortal
            params={params}
            showInternalTools={showInternalTools}
            onToggleInternalTools={() => setShowInternalTools((v) => !v)}
            onOpenCareerPlan={(career) => setSelectedCareer(career)}
            onOpenWhatsappFlow={(msg) => handleOpenWhatsappFlow(msg)}
            onGoToConsole={() => {
              setShowInternalTools(true);
              setActiveView('console');
            }}
          />
        )}

        {activeView === 'console' && (
          <AdminConsole
            students={students}
            leads={leads}
            params={params}
            tickets={tickets}
            logs={logs}
            clockMode={clockMode}
            onClockModeChange={setClockMode}
            onRefresh={refreshDatabaseData}
            onTestDniInChat={(dni) => {
              setChatOpen(true);
              setChatTriggerMessage(`Soy estudiante mi DNI es ${dni}`);
            }}
            onHideInternalTools={handleHideInternalTools}
          />
        )}

        {activeView === 'ml_lab' && (
          <MlLabAndSnippet
            botMode={botMode}
            onBotModeChange={setBotMode}
            onHideInternalTools={handleHideInternalTools}
          />
        )}
      </main>

      <CareerPlanModal
        career={selectedCareer}
        onClose={() => setSelectedCareer(null)}
        onConsultWhatsapp={(careerName) => {
          handleOpenWhatsappFlow(`Quiero estudiar ${careerName}`);
        }}
      />

      <WhatsAppChatbotWidget
        isOpen={chatOpen}
        onToggleOpen={setChatOpen}
        showInternalTools={showInternalTools}
        externalTriggerMessage={chatTriggerMessage}
        onClearExternalTrigger={() => setChatTriggerMessage(null)}
        botMode={botMode}
        onBotModeChange={setBotMode}
        clockMode={clockMode}
        onClockModeChange={setClockMode}
        onOpenCareerPdfBySlug={handleOpenCareerPdfBySlug}
        onDataMutated={() => void refreshDatabaseData()}
      />
    </div>
  );
}

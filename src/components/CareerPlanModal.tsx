import { Download, Printer, X } from 'lucide-react';
import type { CareerInfo } from '../types/idc';

interface CareerPlanModalProps {
  career: CareerInfo | null;
  onClose: () => void;
  onConsultWhatsapp: (careerName: string) => void;
}

export function CareerPlanModal({
  career,
  onClose,
  onConsultWhatsapp,
}: CareerPlanModalProps) {
  if (!career) return null;

  const handleDownloadTxtSummary = () => {
    const content = [
      'INSTITUTO DE EDUCACIÓN SUPERIOR TECNOLÓGICO PÚBLICO "DISEÑO Y COMUNICACIÓN" (IDC)',
      'Sede Central: Jirón Chota N° 1121, Cercado de Lima · WhatsApp: +51 951 938 932',
      '-------------------------------------------------------------------------',
      `CARRERA PROFESIONAL: ${career.name.toUpperCase()}`,
      `DURACIÓN: ${career.duration}`,
      `TÍTULO: ${career.degree}`,
      `MODALIDAD: ${career.modality}`,
      '',
      'PERFIL DE EGRESO:',
      career.profile,
      '',
      'PLAN DE ESTUDIOS REFERENCIAL (6 CICLOS):',
      ...career.courses.map((c) => `  - ${c}`),
    ].join('\n');

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Plan_Estudios_${career.slug}_IDC.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="career-modal-title"
    >
      <div className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl">
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-slate-200 bg-white px-6 py-4">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Plan de Estudios Oficial · IDC
            </p>
            <h3 id="career-modal-title" className="text-xl font-bold text-[#0B2545]">
              {career.name}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Cerrar plan de estudios"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-6">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <img
              src={career.image}
              alt={career.name}
              referrerPolicy="no-referrer"
              className="h-52 w-full object-cover"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 rounded-xl border border-slate-200 bg-slate-50 p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-medium text-slate-500">Duración</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{career.duration}</p>
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">Modalidad</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{career.modality}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs font-medium text-slate-500">Certificación</p>
              <p className="mt-0.5 text-sm font-semibold text-slate-900">{career.degree}</p>
            </div>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#0B2545]">Perfil de Egreso</h4>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{career.profile}</p>
          </div>

          <div>
            <h4 className="text-sm font-semibold text-[#0B2545]">Malla Curricular por Ciclos</h4>
            <ul className="mt-2.5 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
              {career.courses.map((course) => (
                <li key={course} className="px-4 py-2.5 text-sm text-slate-700">
                  {course}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadTxtSummary}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-4 w-4" />
                Descargar Ficha
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Printer className="h-4 w-4" />
                Imprimir PDF
              </button>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onConsultWhatsapp(career.name);
              }}
              className="inline-flex items-center gap-2 rounded-lg bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] whitespace-nowrap shrink-0"
            >
              Consultar por WhatsApp
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

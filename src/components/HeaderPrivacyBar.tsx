import { useState } from 'react';
import { ShieldCheck, Trash2, HelpCircle, WifiOff, Lock, X, Cpu } from 'lucide-react';
import { ShinyText } from './reactbits/ShinyText';

interface HeaderPrivacyBarProps {
  hasData: boolean;
  onReset: () => void;
}

export function HeaderPrivacyBar({ hasData, onReset }: HeaderPrivacyBarProps) {
  const [showModal, setShowModal] = useState(false);

  return (
    <>
      <header className="no-print sticky top-0 z-30 border-b border-slate-800/80 bg-slate-950/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-400">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2L8 8h8l-4-6z" />
                <path d="M9 8l-2 13h10L15 8" />
                <path d="M5 21h14" />
                <circle cx="12" cy="13" r="1.5" fill="currentColor" />
              </svg>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-50">Atalaya Moodle</h1>
                <span className="rounded-md border border-slate-700 bg-slate-800/80 px-1.5 py-0.5 text-[11px] font-medium text-slate-300">
                  Local-First
                </span>
              </div>
              <p className="text-xs text-slate-400">Vigilancia temprana del aula virtual</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowModal(true)}
              className="group flex items-center gap-2 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-medium text-emerald-300 transition hover:border-emerald-400/60 hover:bg-emerald-500/15"
            >
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              </span>
              <Lock className="h-3.5 w-3.5" />
              <ShinyText text="100% en tu ordenador · Cero datos en la nube" />
              <HelpCircle className="h-3.5 w-3.5 text-emerald-400/80 transition group-hover:text-emerald-200" />
            </button>

            {hasData && (
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-rose-500/50 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Limpiar memoria</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm"
          onClick={() => setShowModal(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-50">
                    ¿Cómo garantizamos la privacidad del alumnado?
                  </h2>
                  <p className="text-xs text-slate-400">Explicado sin tecnicismos</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 space-y-3.5 text-sm text-slate-300">
              <div className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <Cpu className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
                <div>
                  <p className="font-medium text-slate-100">Todo se calcula dentro de esta pestaña</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    Cuando arrastras tus archivos CSV de Moodle, tu propio navegador los lee y dibuja los gráficos en la
                    memoria RAM de tu ordenador. Ningún nombre ni nota viaja por internet.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-amber-400" />
                <div>
                  <p className="font-medium text-slate-100">Haz la prueba del Wi-Fi</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    Si quieres comprobarlo tú mismo: una vez abierta esta página,{' '}
                    <strong className="text-slate-200">desconecta el cable de red o el Wi-Fi</strong> y suelta tu CSV.
                    Verás que Atalaya Moodle funciona exactamente igual sin internet.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <Trash2 className="mt-0.5 h-5 w-5 shrink-0 text-sky-400" />
                <div>
                  <p className="font-medium text-slate-100">Cero rastro al cerrar</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                    No guardamos bases de datos ni enviamos archivos a servidores. Al cerrar la pestaña o pulsar{' '}
                    <strong className="text-slate-200">Limpiar memoria</strong>, los datos desaparecen al instante.
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-slate-950 transition hover:bg-emerald-400"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

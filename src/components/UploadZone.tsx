import React, { useRef, useState } from 'react';
import { Upload, FileSpreadsheet, GraduationCap, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { SpotlightCard } from './reactbits/SpotlightCard';
import { BlurText } from './reactbits/BlurText';

interface UploadZoneProps {
  logsLoadedName: string | null;
  gradesLoadedName: string | null;
  errorMsg: string | null;
  onLogsFile: (file: File) => void;
  onGradesFile: (file: File) => void;
  onLoadDemo: () => void;
  compact?: boolean;
}

export function UploadZone({
  logsLoadedName,
  gradesLoadedName,
  errorMsg,
  onLogsFile,
  onGradesFile,
  onLoadDemo,
  compact = false,
}: UploadZoneProps) {
  const logsInputRef = useRef<HTMLInputElement>(null);
  const gradesInputRef = useRef<HTMLInputElement>(null);
  const [dragLogs, setDragLogs] = useState(false);
  const [dragGrades, setDragGrades] = useState(false);

  const handleDrop = (e: React.DragEvent, target: 'logs' | 'grades') => {
    e.preventDefault();
    setDragLogs(false);
    setDragGrades(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    if (target === 'logs') onLogsFile(file);
    else onGradesFile(file);
  };

  if (compact) {
    return (
      <div className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/60 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
            <span className="font-medium">Registros:</span>
            <span className="text-slate-300">{logsLoadedName ?? 'Curso de ejemplo'}</span>
          </div>
          <span className="text-slate-700">|</span>
          <div className="flex items-center gap-1.5 text-slate-300">
            <GraduationCap className="h-4 w-4 text-sky-400" />
            <span className="font-medium">Calificaciones:</span>
            <span>{gradesLoadedName ?? 'No cargadas (opcional)'}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={logsInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onLogsFile(f);
              e.target.value = '';
            }}
          />
          <input
            ref={gradesInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onGradesFile(f);
              e.target.value = '';
            }}
          />
          <button
            type="button"
            onClick={() => logsInputRef.current?.click()}
            className="rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
          >
            Cambiar CSV Registros
          </button>
          <button
            type="button"
            onClick={() => gradesInputRef.current?.click()}
            className="rounded-xl border border-sky-500/35 bg-sky-500/10 px-3 py-1.5 text-xs font-medium text-sky-300 transition hover:bg-sky-500/20"
          >
            {gradesLoadedName ? 'Cambiar Calificaciones' : '+ Añadir Calificaciones CSV'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-dot-grid rounded-3xl border border-slate-800/80 bg-slate-950/60 p-6 sm:p-10">
      <div className="mx-auto max-w-3xl text-center">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-300">
          <Sparkles className="h-3.5 w-3.5" />
          Detecta a tiempo quién se descuelga del aula virtual
        </span>
        <h2 className="mt-4 text-2xl font-bold tracking-tight text-slate-50 sm:text-4xl">
          <BlurText text="Suelta tus archivos de Moodle y mira las alertas al instante" />
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-400 sm:text-base">
          Todo el análisis ocurre dentro de tu navegador. Puedes cargar solo los registros de actividad o cruzarlos con
          las calificaciones para evitar falsas alarmas.
        </p>
      </div>

      {errorMsg && (
        <div className="mx-auto mt-6 flex max-w-3xl items-start gap-3 rounded-2xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
          <p>{errorMsg}</p>
        </div>
      )}

      <div className="mx-auto mt-8 grid max-w-4xl gap-5 md:grid-cols-2">
        {/* CSV 1: Registros */}
        <SpotlightCard
          spotlightColor="rgba(16, 185, 129, 0.16)"
          className={`cursor-pointer p-6 transition ${
            dragLogs ? 'border-emerald-400 bg-emerald-500/10' : 'hover:border-emerald-500/50'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragLogs(true);
          }}
          onDragLeave={() => setDragLogs(false)}
          onDrop={(e) => handleDrop(e, 'logs')}
          onClick={() => logsInputRef.current?.click()}
        >
          <input
            ref={logsInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onLogsFile(f);
              e.target.value = '';
            }}
          />
          <div className="flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <span className="rounded-md bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
              Paso 1 · Obligatorio
            </span>
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-100">Registros de actividad (CSV)</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            En Moodle: <strong className="text-slate-300">Informes → Registros → Descargar como CSV</strong>.
          </p>
          <div className="mt-5 flex items-center gap-2 text-xs font-medium text-emerald-300">
            <Upload className="h-4 w-4" />
            <span>{logsLoadedName ? `Cargado: ${logsLoadedName}` : 'Arrastra el archivo aquí o haz clic'}</span>
          </div>
        </SpotlightCard>

        {/* CSV 2: Calificaciones */}
        <SpotlightCard
          spotlightColor="rgba(56, 189, 248, 0.16)"
          className={`cursor-pointer p-6 transition ${
            dragGrades ? 'border-sky-400 bg-sky-500/10' : 'hover:border-sky-500/50'
          }`}
          onDragOver={(e) => {
            e.preventDefault();
            setDragGrades(true);
          }}
          onDragLeave={() => setDragGrades(false)}
          onDrop={(e) => handleDrop(e, 'grades')}
          onClick={() => gradesInputRef.current?.click()}
        >
          <input
            ref={gradesInputRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) onGradesFile(f);
              e.target.value = '';
            }}
          />
          <div className="flex items-start justify-between">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-500/15 text-sky-400">
              <GraduationCap className="h-5 w-5" />
            </div>
            <span className="rounded-md bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-300">
              Paso 2 · Opcional
            </span>
          </div>
          <h3 className="mt-4 text-base font-semibold text-slate-100">Calificaciones del curso (CSV)</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
            En Moodle: <strong className="text-slate-300">Calificaciones → Exportar → Archivo de texto plano</strong>.
          </p>
          <div className="mt-5 flex items-center gap-2 text-xs font-medium text-sky-300">
            <Upload className="h-4 w-4" />
            <span>{gradesLoadedName ? `Cargado: ${gradesLoadedName}` : 'Añadir notas para visión 360°'}</span>
          </div>
        </SpotlightCard>
      </div>

      <div className="mt-8 flex flex-col items-center justify-center gap-2">
        <button
          type="button"
          onClick={onLoadDemo}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-700 bg-slate-900 px-5 py-2.5 text-sm font-medium text-slate-100 transition hover:border-emerald-500/50 hover:bg-slate-800"
        >
          <Sparkles className="h-4 w-4 text-emerald-400" />
          <span>Probar con curso de ejemplo (datos ficticios)</span>
        </button>
        <p className="text-xs text-slate-500">Ideal para enseñar la herramienta a otros compañeros sin mostrar datos reales</p>
      </div>
    </div>
  );
}

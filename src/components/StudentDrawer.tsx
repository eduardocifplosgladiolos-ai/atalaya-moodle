import { useState } from 'react';
import {
  X,
  Printer,
  Copy,
  Check,
  Clock,
  AlertCircle,
  CheckCircle2,
  Lightbulb,
  GraduationCap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  Radar,
  Legend,
} from 'recharts';
import type { StudentAnalytics } from '../types/moodle';

interface StudentDrawerProps {
  student: StudentAnalytics | null;
  onClose: () => void;
}

const DIAS_SEMANA = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];

export function StudentDrawer({ student, onClose }: StudentDrawerProps) {
  const [copied, setCopied] = useState(false);

  if (!student) return null;

  const maxHeat = Math.max(1, ...student.heatmap7x24.flat());

  const handleCopy = () => {
    navigator.clipboard.writeText(student.diagnostico.mensajeSeguimiento);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="print-overlay fixed inset-0 z-40 flex justify-end bg-slate-950/75 backdrop-blur-sm" onClick={onClose}>
      <aside
        className="print-only-panel h-full w-full max-w-2xl overflow-y-auto border-l border-slate-800 bg-slate-900 p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-slate-800 pb-4">
          <div>
            <span className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
              Ficha Individual 360° · Procesado en local
            </span>
            <h2 className="mt-1 text-xl font-bold text-slate-50">{student.nombre}</h2>
            <p className="mt-0.5 text-xs text-slate-400">
              {student.perfilAccion} · Ranking #{student.posicionCohorte.rankingEventos} de{' '}
              {student.posicionCohorte.totalAlumnos} en actividad
            </p>
          </div>

          <div className="no-print flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Imprimir / PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* KPIs rápidos */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-[11px] text-slate-400">Score de riesgo</p>
            <p className="font-mono-num mt-1 text-lg font-bold text-slate-100">{student.scoreRiesgo}/100</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-[11px] text-slate-400">Días sin entrar</p>
            <p className="font-mono-num mt-1 text-lg font-bold text-slate-100">{student.diasInactivo}d</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-[11px] text-slate-400">Momentum 7d</p>
            <p className="mt-1 text-xs font-semibold text-slate-100">{student.momentum.estadoMomentum}</p>
          </div>
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-3">
            <p className="text-[11px] text-slate-400">
              {student.calificaciones ? 'Nota media' : 'Actividad pasiva'}
            </p>
            <p className="font-mono-num mt-1 text-lg font-bold text-slate-100">
              {student.calificaciones?.courseTotal10 !== null && student.calificaciones?.courseTotal10 !== undefined
                ? `${student.calificaciones.courseTotal10.toFixed(1)}/10`
                : `${student.taxonomia.pasivoPct}%`}
            </p>
          </div>
        </div>

        {/* Diagnóstico pedagógico */}
        <div className="mt-5 space-y-3 rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
          <h3 className="text-sm font-semibold text-slate-100">Diagnóstico pedagógico</h3>
          {student.diagnostico.alertas.map((al, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-rose-200">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-400" />
              <span>{al}</span>
            </div>
          ))}
          {student.diagnostico.fortalezas.map((f, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-emerald-200">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-400" />
              <span>{f}</span>
            </div>
          ))}
          {student.diagnostico.recomendaciones.map((r, i) => (
            <div key={i} className="flex items-start gap-2 text-xs text-amber-200">
              <Lightbulb className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span>{r}</span>
            </div>
          ))}

          <div className="no-print mt-3 rounded-xl border border-slate-800 bg-slate-900 p-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium text-slate-400">
                Borrador de mensaje para Moodle / Tutoría
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/15 px-2.5 py-1 text-[11px] font-medium text-emerald-300 hover:bg-emerald-500/25"
              >
                {copied ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
                <span>{copied ? 'Copiado' : 'Copiar texto'}</span>
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">
              {student.diagnostico.mensajeSeguimiento}
            </p>
          </div>
        </div>

        {/* Radar frente a cohorte + Horarios */}
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
            <h3 className="text-xs font-semibold text-slate-200">Comparativa frente al grupo</h3>
            <div className="mt-2 h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RadarChart data={student.radarData}>
                  <PolarGrid stroke="#1e293b" />
                  <PolarAngleAxis dataKey="eje" tick={{ fill: '#94a3b8', fontSize: 10 }} />
                  <Radar name="Alumno" dataKey="alumno" stroke="#10b981" fill="#10b981" fillOpacity={0.35} />
                  <Radar name="Media grupo" dataKey="cohorte" stroke="#64748b" fill="#64748b" fillOpacity={0.15} />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </RadarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-200">Franja de conexión (7×24)</h3>
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-400">
                <Clock className="h-3 w-3" /> {student.franjaHabitual}
              </span>
            </div>
            <div className="mt-4 space-y-1.5">
              {student.heatmap7x24.map((row, dIdx) => (
                <div key={dIdx} className="flex items-center gap-1.5">
                  <span className="w-3 text-[10px] font-medium text-slate-400">{DIAS_SEMANA[dIdx]}</span>
                  <div className="grid flex-1 grid-cols-24 gap-0.5">
                    {row.map((val, hIdx) => {
                      const intensity = val === 0 ? 0 : Math.max(0.22, val / maxHeat);
                      return (
                        <div
                          key={hIdx}
                          title={`${DIAS_SEMANA[dIdx]} ${hIdx}:00h — ${val} eventos`}
                          className={`h-3.5 rounded-[2px] ${val === 0 ? 'heatmap-empty bg-slate-800/80' : 'heatmap-active'}`}
                          style={
                            intensity > 0
                              ? { backgroundColor: `rgba(16, 185, 129, ${intensity})` }
                              : undefined
                          }
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
              <div className="flex justify-between pl-4 pt-1 text-[10px] text-slate-500">
                <span>00h</span>
                <span>06h</span>
                <span>12h</span>
                <span>18h</span>
                <span>23h</span>
              </div>
            </div>
          </div>
        </div>

        {/* Desglose de calificaciones si existe */}
        {student.calificaciones && (
          <div className="mt-5 rounded-2xl border border-slate-800 bg-slate-950/50 p-4">
            <div className="flex items-center gap-2">
              <GraduationCap className="h-4 w-4 text-sky-400" />
              <h3 className="text-xs font-semibold text-slate-200">
                Calificaciones ({student.calificaciones.submittedCount} entregadas ·{' '}
                {student.calificaciones.missingCount} pendientes)
              </h3>
            </div>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {student.calificaciones.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between rounded-xl border border-slate-800/80 bg-slate-900/70 px-3 py-2 text-xs"
                >
                  <span className="truncate pr-2 text-slate-300">{item.taskName}</span>
                  <span
                    className={`font-mono-num shrink-0 font-semibold ${
                      item.normalized10 === null
                        ? 'text-rose-400'
                        : item.normalized10 < 5
                          ? 'text-amber-300'
                          : 'text-emerald-300'
                    }`}
                  >
                    {item.normalized10 === null ? 'Sin entregar' : `${item.normalized10.toFixed(1)}/10`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

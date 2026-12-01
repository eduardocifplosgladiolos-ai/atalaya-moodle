import { useState } from 'react';
import { AlertTriangle, EyeOff, TrendingDown, Copy, Check, ArrowRight, ShieldAlert } from 'lucide-react';
import type { StudentAnalytics } from '../types/moodle';
import { SpotlightCard } from './reactbits/SpotlightCard';

interface TriageAlertsProps {
  students: StudentAnalytics[];
  onSelectStudent: (student: StudentAnalytics) => void;
}

export function TriageAlerts({ students, onSelectStudent }: TriageAlertsProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const criticos = students.filter((s) => s.perfilAccion === 'Riesgo Crítico');
  const espectadores = students.filter((s) => s.perfilAccion === 'Presencia sin Rendimiento');
  const desaceleracion = students.filter((s) => s.perfilAccion === 'Desaceleración Temprana');

  const copyMessage = (e: React.MouseEvent, student: StudentAnalytics) => {
    e.stopPropagation();
    navigator.clipboard.writeText(student.diagnostico.mensajeSeguimiento);
    setCopiedId(student.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (criticos.length === 0 && espectadores.length === 0 && desaceleracion.length === 0) {
    return (
      <SpotlightCard spotlightColor="rgba(16, 185, 129, 0.14)" className="p-5">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
            <Check className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-emerald-300">Sin alertas urgentes en este momento</h3>
            <p className="text-xs text-slate-400">
              Todo el alumnado está por debajo del umbral de inactividad y sin caídas bruscas de ritmo.
            </p>
          </div>
        </div>
      </SpotlightCard>
    );
  }

  const groups = [
    {
      title: 'Riesgo Crítico',
      subtitle: 'Inactividad prolongada o parada en seco',
      items: criticos,
      icon: ShieldAlert,
      accentText: 'text-rose-300',
      badgeBg: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
      spotlight: 'rgba(244, 63, 94, 0.16)',
    },
    {
      title: 'Presencia sin Rendimiento',
      subtitle: 'Entra en Moodle pero solo mira o no entrega',
      items: espectadores,
      icon: EyeOff,
      accentText: 'text-amber-300',
      badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
      spotlight: 'rgba(245, 158, 11, 0.15)',
    },
    {
      title: 'Desaceleración Temprana',
      subtitle: 'Bajón de ritmo reciente respecto a su media',
      items: desaceleracion,
      icon: TrendingDown,
      accentText: 'text-sky-300',
      badgeBg: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
      spotlight: 'rgba(56, 189, 248, 0.15)',
    },
  ].filter((g) => g.items.length > 0);

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-4 w-4 text-amber-400" />
          <h2 className="text-base font-semibold text-slate-100">Bandeja de Alertas Inmediatas</h2>
        </div>
        <span className="text-xs text-slate-400">Haz clic en cualquier alumno para abrir su ficha 360°</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {groups.map((group) => {
          const Icon = group.icon;
          return (
            <SpotlightCard key={group.title} spotlightColor={group.spotlight} className="flex flex-col p-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-800/80 pb-3">
                <div className="flex items-center gap-2.5">
                  <Icon className={`h-4 w-4 ${group.accentText}`} />
                  <div>
                    <h3 className={`text-sm font-semibold ${group.accentText}`}>{group.title}</h3>
                    <p className="text-[11px] text-slate-400">{group.subtitle}</p>
                  </div>
                </div>
                <span className={`font-mono-num rounded-full border px-2 py-0.5 text-xs font-semibold ${group.badgeBg}`}>
                  {group.items.length}
                </span>
              </div>

              <div className="mt-3 space-y-2.5">
                {group.items.slice(0, 4).map((st) => (
                  <div
                    key={st.id}
                    onClick={() => onSelectStudent(st)}
                    className="group cursor-pointer rounded-xl border border-slate-800/90 bg-slate-950/60 p-3 transition hover:border-slate-600 hover:bg-slate-900"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-sm font-medium text-slate-100 group-hover:text-white">{st.nombre}</p>
                      <span className="font-mono-num shrink-0 rounded-md bg-slate-800 px-1.5 py-0.5 text-[11px] text-slate-300">
                        {st.scoreRiesgo}/100
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-400">{st.motivoPrincipal}</p>
                    <div className="mt-2.5 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={(e) => copyMessage(e, st)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-700/80 bg-slate-900 px-2.5 py-1 text-[11px] font-medium text-slate-300 transition hover:border-emerald-500/40 hover:text-emerald-300"
                      >
                        {copiedId === st.id ? (
                          <>
                            <Check className="h-3 w-3 text-emerald-400" />
                            <span className="text-emerald-300">Mensaje copiado</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            <span>Copiar aviso Moodle</span>
                          </>
                        )}
                      </button>
                      <span className="inline-flex items-center gap-1 text-[11px] text-slate-400 group-hover:text-slate-200">
                        Ficha <ArrowRight className="h-3 w-3" />
                      </span>
                    </div>
                  </div>
                ))}
                {group.items.length > 4 && (
                  <p className="pt-1 text-center text-xs text-slate-400">
                    + {group.items.length - 4} más en la tabla inferior
                  </p>
                )}
              </div>
            </SpotlightCard>
          );
        })}
      </div>
    </section>
  );
}

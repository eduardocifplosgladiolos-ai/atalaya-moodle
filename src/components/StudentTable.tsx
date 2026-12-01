import { useMemo, useState } from 'react';
import { Search, Download, UserMinus, ArrowUpDown } from 'lucide-react';
import type { ActionProfile, StudentAnalytics } from '../types/moodle';

interface StudentTableProps {
  students: StudentAnalytics[];
  hasGrades: boolean;
  onSelectStudent: (student: StudentAnalytics) => void;
  onExcludeUser: (normalizedName: string) => void;
}

const PROFILE_BADGE: Record<ActionProfile, string> = {
  'Riesgo Crítico': 'border-rose-500/35 bg-rose-500/15 text-rose-300',
  'Presencia sin Rendimiento': 'border-amber-500/35 bg-amber-500/15 text-amber-300',
  'Desaceleración Temprana': 'border-sky-500/35 bg-sky-500/15 text-sky-300',
  'Autónomo / Al Día': 'border-emerald-500/35 bg-emerald-500/15 text-emerald-300',
};

type SortKey = 'scoreRiesgo' | 'diasInactivo' | 'totalEventos' | 'nota';

export function StudentTable({ students, hasGrades, onSelectStudent, onExcludeUser }: StudentTableProps) {
  const [query, setQuery] = useState('');
  const [profileFilter, setProfileFilter] = useState<string>('Todos');
  const [sortKey, setSortKey] = useState<SortKey>('scoreRiesgo');
  const [sortAsc, setSortAsc] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return students
      .filter((s) => {
        if (q && !s.nombre.toLowerCase().includes(q)) return false;
        if (profileFilter !== 'Todos' && s.perfilAccion !== profileFilter) return false;
        return true;
      })
      .sort((a, b) => {
        let va = 0;
        let vb = 0;
        if (sortKey === 'nota') {
          va = a.calificaciones?.courseTotal10 ?? -1;
          vb = b.calificaciones?.courseTotal10 ?? -1;
        } else {
          va = a[sortKey];
          vb = b[sortKey];
        }
        return sortAsc ? va - vb : vb - va;
      });
  }, [students, query, profileFilter, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortAsc(!sortAsc);
    else {
      setSortKey(key);
      setSortAsc(false);
    }
  };

  const exportCsv = () => {
    const headers = [
      'Estudiante',
      'Perfil',
      'Score Riesgo',
      'Dias Inactivo',
      'Total Eventos',
      'Momentum',
      'Pasivo %',
      ...(hasGrades ? ['Nota Media (/10)', 'Tareas Entregadas', 'Tareas Pendientes'] : []),
      'Motivo Principal',
    ];
    const rows = filtered.map((s) => [
      `"${s.nombre.replace(/"/g, '""')}"`,
      `"${s.perfilAccion}"`,
      s.scoreRiesgo,
      s.diasInactivo,
      s.totalEventos,
      `"${s.momentum.estadoMomentum}"`,
      s.taxonomia.pasivoPct,
      ...(hasGrades
        ? [
            s.calificaciones?.courseTotal10 ?? '',
            s.calificaciones?.submittedCount ?? '',
            s.calificaciones?.missingCount ?? '',
          ]
        : []),
      `"${s.motivoPrincipal.replace(/"/g, '""')}"`,
    ]);
    const csv = [headers.join(';'), ...rows.map((r) => r.join(';'))].join('\n');
    const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `atalaya_moodle_informe_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm font-semibold text-slate-100">Listado completo del grupo</h3>
          <p className="text-xs text-slate-400">
            {filtered.length} de {students.length} estudiantes mostrados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Buscar alumno..."
              className="rounded-xl border border-slate-700 bg-slate-950 py-1.5 pl-8 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-500 focus:outline-none"
            />
          </div>

          <select
            value={profileFilter}
            onChange={(e) => setProfileFilter(e.target.value)}
            className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs text-slate-200 focus:border-emerald-500 focus:outline-none"
          >
            <option value="Todos">Todos los perfiles</option>
            <option value="Riesgo Crítico">Riesgo Crítico</option>
            <option value="Presencia sin Rendimiento">Presencia sin Rendimiento</option>
            <option value="Desaceleración Temprana">Desaceleración Temprana</option>
            <option value="Autónomo / Al Día">Autónomo / Al Día</option>
          </select>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-500/40 hover:text-emerald-300"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Exportar CSV</span>
          </button>
        </div>
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[740px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-800 text-[11px] uppercase tracking-wider text-slate-400">
              <th className="py-2.5 pr-3 font-medium">Estudiante</th>
              <th className="px-3 py-2.5 font-medium">Perfil</th>
              <th className="px-3 py-2.5 font-medium">
                <button type="button" onClick={() => toggleSort('scoreRiesgo')} className="inline-flex items-center gap-1 hover:text-slate-200">
                  Riesgo <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-2.5 font-medium">
                <button type="button" onClick={() => toggleSort('diasInactivo')} className="inline-flex items-center gap-1 hover:text-slate-200">
                  Días sin acceso <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-2.5 font-medium">
                <button type="button" onClick={() => toggleSort('totalEventos')} className="inline-flex items-center gap-1 hover:text-slate-200">
                  Eventos <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="px-3 py-2.5 font-medium">Momentum 7d</th>
              {hasGrades && (
                <th className="px-3 py-2.5 font-medium">
                  <button type="button" onClick={() => toggleSort('nota')} className="inline-flex items-center gap-1 hover:text-slate-200">
                    Nota <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
              )}
              <th className="py-2.5 pl-3 text-right font-medium">Acción</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {filtered.map((st) => (
              <tr
                key={st.id}
                onClick={() => onSelectStudent(st)}
                className="cursor-pointer transition hover:bg-slate-800/50"
              >
                <td className="py-3 pr-3 font-medium text-slate-100">{st.nombre}</td>
                <td className="px-3 py-3">
                  <span className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${PROFILE_BADGE[st.perfilAccion]}`}>
                    {st.perfilAccion}
                  </span>
                </td>
                <td className="px-3 py-3 font-mono-num text-slate-200">{st.scoreRiesgo}/100</td>
                <td className="px-3 py-3 font-mono-num text-slate-300">{st.diasInactivo}d</td>
                <td className="px-3 py-3 font-mono-num text-slate-300">
                  {st.totalEventos} <span className="text-slate-500">({st.taxonomia.pasivoPct}% pas.)</span>
                </td>
                <td className="px-3 py-3 text-slate-300">{st.momentum.estadoMomentum}</td>
                {hasGrades && (
                  <td className="px-3 py-3 font-mono-num text-slate-200">
                    {st.calificaciones?.courseTotal10 !== null && st.calificaciones?.courseTotal10 !== undefined
                      ? `${st.calificaciones.courseTotal10.toFixed(1)}/10`
                      : '—'}
                  </td>
                )}
                <td className="py-3 pl-3 text-right">
                  <button
                    type="button"
                    title="Excluir usuario (ej. si es docente)"
                    onClick={(e) => {
                      e.stopPropagation();
                      onExcludeUser(st.normalizedName);
                    }}
                    className="rounded-lg p-1.5 text-slate-500 transition hover:bg-slate-800 hover:text-rose-300"
                  >
                    <UserMinus className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

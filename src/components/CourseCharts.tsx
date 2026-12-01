import {
  ResponsiveContainer,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Cell,
  ReferenceLine,
  AreaChart,
  Area,
  Legend,
} from 'recharts';
import type { StudentAnalytics, WeeklyPulsePoint } from '../types/moodle';

interface CourseChartsProps {
  students: StudentAnalytics[];
  weeklyPulse: WeeklyPulsePoint[];
  umbralDias: number;
  hasGrades: boolean;
  onSelectStudent: (student: StudentAnalytics) => void;
}

const PROFILE_COLOR: Record<string, string> = {
  'Riesgo Crítico': '#fb7185',
  'Presencia sin Rendimiento': '#fbbf24',
  'Desaceleración Temprana': '#38bdf8',
  'Autónomo / Al Día': '#34d399',
};

export function CourseCharts({
  students,
  weeklyPulse,
  umbralDias,
  hasGrades,
  onSelectStudent,
}: CourseChartsProps) {
  const scatterData = students
    .filter((s) => !hasGrades || (s.calificaciones?.courseTotal10 !== null && s.calificaciones?.courseTotal10 !== undefined))
    .map((s) => ({
      id: s.id,
      nombre: s.nombre,
      x: s.diasInactivo,
      y: hasGrades ? (s.calificaciones?.courseTotal10 ?? 0) : s.totalEventos,
      perfil: s.perfilAccion,
      score: s.scoreRiesgo,
      raw: s,
    }));

  return (
    <section className="grid gap-5 lg:grid-cols-2">
      {/* Mapa de 4 cuadrantes */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-100">
              Mapa de la clase ({hasGrades ? 'Días sin acceso vs. Nota media' : 'Días sin acceso vs. Actividad'})
            </h3>
            <p className="text-xs text-slate-400">
              Pincha en cualquier punto para abrir la ficha del estudiante
            </p>
          </div>
          <div className="flex flex-wrap gap-2 text-[11px]">
            {Object.entries(PROFILE_COLOR).map(([label, color]) => (
              <span key={label} className="inline-flex items-center gap-1 text-slate-300">
                <span className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
                {label.split(' ')[0]}
              </span>
            ))}
          </div>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 24, right: 64, bottom: 16, left: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis
                type="number"
                dataKey="x"
                name="Días inactivo"
                stroke="#94a3b8"
                fontSize={11}
                tickFormatter={(v) => `${v}d`}
              />
              <YAxis
                type="number"
                dataKey="y"
                name={hasGrades ? 'Nota media' : 'Eventos'}
                stroke="#94a3b8"
                fontSize={11}
                domain={hasGrades ? [0, 10] : ['auto', 'auto']}
              />
              <ReferenceLine
                x={umbralDias}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: `Umbral ${umbralDias}d`, fill: '#fbbf24', fontSize: 10, position: 'top' }}
              />
              {hasGrades && (
                <ReferenceLine
                  y={5}
                  stroke="#fb7185"
                  strokeDasharray="4 4"
                  label={{ value: 'Aprobado (5)', fill: '#fb7185', fontSize: 10, position: 'right' }}
                />
              )}
              <Tooltip
                cursor={{ strokeDasharray: '3 3', stroke: '#475569' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const item = payload[0].payload as (typeof scatterData)[number];
                  return (
                    <div className="rounded-xl border border-slate-700 bg-slate-950/95 px-3 py-2 text-xs shadow-xl">
                      <p className="font-semibold text-slate-100">{item.nombre}</p>
                      <p className="text-slate-300">{item.perfil}</p>
                      <p className="mt-1 font-mono-num text-slate-400">
                        Inactivo: {item.x}d · {hasGrades ? `Nota: ${item.y}/10` : `Eventos: ${item.y}`}
                      </p>
                    </div>
                  );
                }}
              />
              <Scatter
                data={scatterData}
                onClick={(point) => {
                  const st = (point as { raw?: StudentAnalytics })?.raw;
                  if (st) onSelectStudent(st);
                }}
                className="cursor-pointer"
              >
                {scatterData.map((entry) => (
                  <Cell key={entry.id} fill={PROFILE_COLOR[entry.perfil] ?? '#94a3b8'} fillOpacity={0.88} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Pulso Semanal */}
      <div className="rounded-2xl border border-slate-800/90 bg-slate-900/70 p-5">
        <div className="mb-4">
          <h3 className="text-sm font-semibold text-slate-100">Pulso semanal del grupo</h3>
          <p className="text-xs text-slate-400">
            Distingue si un bajón es de un alumno aislado o de toda la clase (p. ej. festivos o exámenes)
          </p>
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={weeklyPulse} margin={{ top: 10, right: 16, bottom: 10, left: 0 }}>
              <defs>
                <linearGradient id="gradActivo" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.4} />
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gradPasivo" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.35} />
                  <stop offset="95%" stopColor="#38bdf8" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="semana" stroke="#94a3b8" fontSize={11} />
              <YAxis stroke="#94a3b8" fontSize={11} />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#020617',
                  borderColor: '#334155',
                  borderRadius: '12px',
                  fontSize: '12px',
                }}
              />
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Area
                type="monotone"
                dataKey="pasivos"
                name="Lectura / Consulta"
                stroke="#38bdf8"
                fill="url(#gradPasivo)"
                strokeWidth={2}
              />
              <Area
                type="monotone"
                dataKey="activos"
                name="Entregas / Cuestionarios"
                stroke="#10b981"
                fill="url(#gradActivo)"
                strokeWidth={2}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>
    </section>
  );
}

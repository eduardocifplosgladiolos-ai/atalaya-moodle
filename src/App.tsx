import { useMemo, useState } from 'react';
import {
  Users,
  AlertTriangle,
  Activity,
  GraduationCap,
  SlidersHorizontal,
  UserCheck,
  Calendar,
  Filter,
} from 'lucide-react';
import type { RawLogEvent, StudentAnalytics, StudentGradeSummary } from './types/moodle';
import { createDemoCourseData, parseMoodleGradesCsv, parseMoodleLogsCsv } from './lib/moodleParser';
import { analyzeCourseData } from './lib/analyticsEngine';
import { HeaderPrivacyBar } from './components/HeaderPrivacyBar';
import { UploadZone } from './components/UploadZone';
import { TriageAlerts } from './components/TriageAlerts';
import { CourseCharts } from './components/CourseCharts';
import { StudentTable } from './components/StudentTable';
import { StudentDrawer } from './components/StudentDrawer';
import { UserFilterModal, type UserCandidate } from './components/UserFilterModal';
import { SpotlightCard } from './components/reactbits/SpotlightCard';
import { CountUp } from './components/reactbits/CountUp';

function getAcademicYearStartIso(): string {
  const now = new Date();
  const year = now.getMonth() >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  return `${year}-09-01`;
}

export function App() {
  const [logs, setLogs] = useState<RawLogEvent[] | null>(null);
  const [grades, setGrades] = useState<StudentGradeSummary[]>([]);
  const [logsFileName, setLogsFileName] = useState<string | null>(null);
  const [gradesFileName, setGradesFileName] = useState<string | null>(null);
  const [umbralDias, setUmbralDias] = useState(7);
  const [excludedNames, setExcludedNames] = useState<string[]>([]);
  const [dateFrom, setDateFrom] = useState<string>(getAcademicYearStartIso);
  const [dateTo, setDateTo] = useState<string>('');
  const [onlyWithGrades, setOnlyWithGrades] = useState<boolean>(true);
  const [showUserFilter, setShowUserFilter] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const parsedDateFrom = useMemo(() => {
    if (!dateFrom) return null;
    const [y, m, d] = dateFrom.split('-').map(Number);
    return new Date(y, m - 1, d, 0, 0, 0, 0);
  }, [dateFrom]);

  const parsedDateTo = useMemo(() => {
    if (!dateTo) return null;
    const [y, m, d] = dateTo.split('-').map(Number);
    return new Date(y, m - 1, d, 23, 59, 59, 999);
  }, [dateTo]);

  const analysis = useMemo(() => {
    if (!logs) return null;
    return analyzeCourseData({
      logs,
      grades,
      umbralDias,
      excludedNames,
      dateFrom: parsedDateFrom,
      dateTo: parsedDateTo,
      onlyWithGrades,
    });
  }, [logs, grades, umbralDias, excludedNames, parsedDateFrom, parsedDateTo, onlyWithGrades]);

  // Lista de usuarios candidatos dentro del rango de fechas actual (para el modal de selección)
  const userCandidates: UserCandidate[] = useMemo(() => {
    if (!logs) return [];
    const gradeSet = new Set(grades.map((g) => g.normalizedName));
    const map = new Map<string, UserCandidate>();

    for (const ev of logs) {
      if (parsedDateFrom && ev.timestamp < parsedDateFrom) continue;
      if (parsedDateTo && ev.timestamp > parsedDateTo) continue;

      const existing = map.get(ev.normalizedName);
      const teacherSig =
        /\b(prof|docente|admin)\b/i.test(ev.studentName) ||
        ev.eventName.toLowerCase().includes('calificación actualizada') ||
        ev.eventName.toLowerCase().includes('informe de registro visto');

      if (!existing) {
        map.set(ev.normalizedName, {
          normalizedName: ev.normalizedName,
          displayName: ev.studentName,
          eventCount: 1,
          inGrades: gradeSet.has(ev.normalizedName),
          isLikelyTeacher: teacherSig,
        });
      } else {
        existing.eventCount += 1;
        if (teacherSig) existing.isLikelyTeacher = true;
      }
    }

    return Array.from(map.values()).sort((a, b) => a.displayName.localeCompare(b.displayName, 'es'));
  }, [logs, grades, parsedDateFrom, parsedDateTo]);

  const selectedStudent: StudentAnalytics | null = useMemo(() => {
    if (!analysis || !selectedStudentId) return null;
    return analysis.estudiantes.find((s) => s.id === selectedStudentId) ?? null;
  }, [analysis, selectedStudentId]);

  const handleLogsFile = async (file: File) => {
    try {
      setErrorMsg(null);
      const parsed = await parseMoodleLogsCsv(file);
      setLogs(parsed);
      setLogsFileName(file.name);
      setExcludedNames([]);
      setDateFrom(getAcademicYearStartIso());
      setDateTo('');
      setSelectedStudentId(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo leer el CSV de registros.');
    }
  };

  const handleGradesFile = async (file: File) => {
    try {
      setErrorMsg(null);
      const parsed = await parseMoodleGradesCsv(file);
      setGrades(parsed);
      setGradesFileName(file.name);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo leer el CSV de calificaciones.');
    }
  };

  const handleLoadDemo = () => {
    setErrorMsg(null);
    const demo = createDemoCourseData();
    setLogs(demo.logs);
    setGrades(demo.grades);
    setLogsFileName('curso_ejemplo_registros.csv');
    setGradesFileName('curso_ejemplo_calificaciones.csv');
    setExcludedNames([]);
    setDateFrom(getAcademicYearStartIso());
    setDateTo('');
    setSelectedStudentId(null);
  };

  const handleReset = () => {
    setLogs(null);
    setGrades([]);
    setLogsFileName(null);
    setGradesFileName(null);
    setExcludedNames([]);
    setDateFrom(getAcademicYearStartIso());
    setDateTo('');
    setOnlyWithGrades(true);
    setSelectedStudentId(null);
    setErrorMsg(null);
  };

  const handleExcludeUser = (normName: string) => {
    setExcludedNames((prev) => (prev.includes(normName) ? prev : [...prev, normName]));
    if (selectedStudentId === normName) setSelectedStudentId(null);
  };

  const excludeDetectedTeachers = () => {
    if (!analysis) return;
    setExcludedNames((prev) => Array.from(new Set([...prev, ...analysis.posiblesDocentes])));
  };

  const alertCount = analysis
    ? analysis.estudiantes.filter((s) => s.perfilAccion !== 'Autónomo / Al Día').length
    : 0;

  return (
    <div className="min-h-screen bg-[#070b12] text-slate-100">
      <HeaderPrivacyBar hasData={Boolean(logs)} onReset={handleReset} />

      <main className="no-print mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {!analysis ? (
          <UploadZone
            logsLoadedName={logsFileName}
            gradesLoadedName={gradesFileName}
            errorMsg={errorMsg}
            onLogsFile={handleLogsFile}
            onGradesFile={handleGradesFile}
            onLoadDemo={handleLoadDemo}
          />
        ) : (
          <>
            <UploadZone
              compact
              logsLoadedName={logsFileName}
              gradesLoadedName={gradesFileName}
              errorMsg={errorMsg}
              onLogsFile={handleLogsFile}
              onGradesFile={handleGradesFile}
              onLoadDemo={handleLoadDemo}
            />

            {/* Controles rápidos: umbral + filtro fechas + filtro usuarios */}
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/60 px-4 py-3.5">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-300">
                    <SlidersHorizontal className="h-4 w-4 text-emerald-400" />
                    <span>Umbral de inactividad:</span>
                    <span className="font-mono-num rounded-md bg-emerald-500/15 px-2 py-0.5 font-semibold text-emerald-300">
                      {umbralDias} días
                    </span>
                  </div>
                  <input
                    type="range"
                    min={2}
                    max={21}
                    value={umbralDias}
                    onChange={(e) => setUmbralDias(Number(e.target.value))}
                    className="h-1.5 w-32 cursor-pointer accent-emerald-400"
                  />
                </div>

                {/* Filtro por rango de fechas */}
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <Calendar className="h-3.5 w-3.5 text-sky-400" />
                    <span>Desde:</span>
                    <input
                      type="date"
                      value={dateFrom}
                      onChange={(e) => setDateFrom(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-300">
                    <span>Hasta:</span>
                    <input
                      type="date"
                      value={dateTo}
                      onChange={(e) => setDateTo(e.target.value)}
                      className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-100 focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  {(dateFrom || dateTo) && (
                    <button
                      type="button"
                      onClick={() => {
                        setDateFrom('');
                        setDateTo('');
                      }}
                      className="rounded-lg border border-slate-700 bg-slate-800 px-2 py-1 text-[11px] text-slate-300 hover:bg-slate-700"
                    >
                      Quitar fechas
                    </button>
                  )}
                </div>

                {/* Selector de usuarios + docente */}
                <div className="flex flex-wrap items-center gap-2">
                  {grades.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setOnlyWithGrades((v) => !v)}
                      className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition ${
                        onlyWithGrades
                          ? 'border-sky-500/50 bg-sky-500/20 text-sky-200'
                          : 'border-slate-700 bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <GraduationCap className="h-3.5 w-3.5" />
                      <span>{onlyWithGrades ? 'Solo matriculados (Calificaciones): SÍ' : 'Solo matriculados: NO'}</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => setShowUserFilter(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-emerald-500/35 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:bg-emerald-500/20"
                  >
                    <Filter className="h-3.5 w-3.5" />
                    <span>
                      Filtrar usuarios ({analysis.totalEstudiantes}/{userCandidates.length})
                    </span>
                  </button>

                  {analysis.posiblesDocentes.some((d) => !excludedNames.includes(d)) && (
                    <button
                      type="button"
                      onClick={excludeDetectedTeachers}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-amber-500/35 bg-amber-500/10 px-3 py-1.5 text-xs font-medium text-amber-300 transition hover:bg-amber-500/20"
                    >
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>Ocultar docente</span>
                    </button>
                  )}

                  {excludedNames.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setExcludedNames([])}
                      className="rounded-xl border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs text-slate-300 hover:bg-slate-700"
                    >
                      Restaurar {excludedNames.length} oculto(s)
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* KPIs */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <SpotlightCard className="p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Alumnado analizado</span>
                  <Users className="h-4 w-4 text-emerald-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-50">
                  <CountUp to={analysis.totalEstudiantes} />
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {analysis.totalEventosProcesados.toLocaleString('es-ES')} eventos leídos en local
                </p>
              </SpotlightCard>

              <SpotlightCard spotlightColor="rgba(244, 63, 94, 0.16)" className="p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Con alerta activa</span>
                  <AlertTriangle className="h-4 w-4 text-rose-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-rose-300">
                  <CountUp to={alertCount} />
                </p>
                <p className="mt-1 text-[11px] text-slate-400">Requieren seguimiento o revisión</p>
              </SpotlightCard>

              <SpotlightCard spotlightColor="rgba(245, 158, 11, 0.14)" className="p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Días sin acceso (media)</span>
                  <Activity className="h-4 w-4 text-amber-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-50">
                  <CountUp to={analysis.mediaCohorte.diasInactivo} decimals={1} suffix="d" />
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Media eventos/alumno: {analysis.mediaCohorte.eventos}
                </p>
              </SpotlightCard>

              <SpotlightCard spotlightColor="rgba(56, 189, 248, 0.15)" className="p-4">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>{analysis.tieneCalificaciones ? 'Nota media del grupo' : 'Score riesgo medio'}</span>
                  <GraduationCap className="h-4 w-4 text-sky-400" />
                </div>
                <p className="mt-2 text-2xl font-bold text-slate-50">
                  {analysis.tieneCalificaciones && analysis.mediaCohorte.notaMedia10 !== null ? (
                    <CountUp to={analysis.mediaCohorte.notaMedia10} decimals={1} suffix="/10" />
                  ) : (
                    <CountUp to={analysis.mediaCohorte.scoreRiesgo} suffix="/100" />
                  )}
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  {analysis.tieneCalificaciones ? 'Cruce de notas activo' : 'Añade CSV de notas para afinar'}
                </p>
              </SpotlightCard>
            </section>

            {/* Bandeja de Alertas Inmediatas */}
            <TriageAlerts
              students={analysis.estudiantes}
              onSelectStudent={(st) => setSelectedStudentId(st.id)}
            />

            {/* Gráficos */}
            <CourseCharts
              students={analysis.estudiantes}
              weeklyPulse={analysis.pulsoSemanal}
              umbralDias={umbralDias}
              hasGrades={analysis.tieneCalificaciones}
              onSelectStudent={(st) => setSelectedStudentId(st.id)}
            />

            {/* Tabla completa */}
            <StudentTable
              students={analysis.estudiantes}
              hasGrades={analysis.tieneCalificaciones}
              onSelectStudent={(st) => setSelectedStudentId(st.id)}
              onExcludeUser={handleExcludeUser}
            />
          </>
        )}
      </main>

      <StudentDrawer student={selectedStudent} onClose={() => setSelectedStudentId(null)} />

      <UserFilterModal
        isOpen={showUserFilter}
        candidates={userCandidates}
        excludedNames={excludedNames}
        hasGrades={grades.length > 0}
        onApplyExcluded={setExcludedNames}
        onClose={() => setShowUserFilter(false)}
      />
    </div>
  );
}

export default App;

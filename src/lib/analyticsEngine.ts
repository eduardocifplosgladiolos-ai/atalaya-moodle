import type {
  ActionProfile,
  CourseAnalysisResult,
  MomentumState,
  MomentumStats,
  RawLogEvent,
  RiskLevel,
  StudentAnalytics,
  StudentGradeSummary,
  TaxonomyStats,
  WeeklyPulsePoint,
} from '../types/moodle';

const DAY_MS = 1000 * 60 * 60 * 24;

function classifyEventType(ev: RawLogEvent): 'activo' | 'social' | 'pasivo' {
  const text = `${ev.component} ${ev.eventName} ${ev.context}`.toLowerCase();
  if (
    text.includes('foro') ||
    text.includes('forum') ||
    text.includes('chat') ||
    text.includes('mensaje') ||
    text.includes('discusión') ||
    text.includes('discussion') ||
    text.includes('publicado')
  ) {
    return 'social';
  }
  if (
    text.includes('entrega') ||
    text.includes('enviado') ||
    text.includes('submitted') ||
    text.includes('cuestionario') ||
    text.includes('quiz') ||
    text.includes('intento') ||
    text.includes('attempt') ||
    text.includes('subid') ||
    text.includes('tarea') ||
    text.includes('assign') ||
    text.includes('glosario') ||
    text.includes('taller')
  ) {
    // Si solo "vio" la tarea sin entregar, sigue siendo pasivo
    if (text.includes('visto') || text.includes('viewed')) {
      return 'pasivo';
    }
    return 'activo';
  }
  return 'pasivo';
}

function isLikelyTeacherEvent(ev: RawLogEvent): boolean {
  const text = `${ev.eventName} ${ev.description}`.toLowerCase();
  return (
    text.includes('calificación actualizada') ||
    text.includes('calificado') ||
    text.includes('graded') ||
    text.includes('módulo de curso creado') ||
    text.includes('módulo de curso actualizado') ||
    text.includes('curso actualizado') ||
    text.includes('informe de registro visto') ||
    text.includes('role assigned')
  );
}

function getMonday(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = d.getDay(); // 0=Dom..6=Sab
  const diff = day === 0 ? -6 : 1 - day;
  d.setDate(d.getDate() + diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getCourseWeekInfo(date: Date, courseStartMonday: Date): { index: number; label: string } {
  const evMonday = getMonday(date);
  const index = Math.max(1, Math.round((evMonday.getTime() - courseStartMonday.getTime()) / (7 * DAY_MS)) + 1);
  return {
    index,
    label: `Sem ${String(index).padStart(2, '0')}`,
  };
}

function computeMomentum(events: RawLogEvent[], refDate: Date): MomentumStats {
  const limit7d = new Date(refDate.getTime() - 7 * DAY_MS);
  const recent = events.filter((e) => e.timestamp >= limit7d);
  const previous = events.filter((e) => e.timestamp < limit7d);

  const nRecent = recent.length;
  const nPrev = previous.length;
  const tasa7d = nRecent / 7;

  let tasaHist = tasa7d > 0 ? tasa7d : 1;
  if (nPrev > 0) {
    const minPrev = previous.reduce((min, e) => (e.timestamp < min ? e.timestamp : min), previous[0].timestamp);
    const diasHist = Math.max(1, Math.round((limit7d.getTime() - minPrev.getTime()) / DAY_MS));
    tasaHist = nPrev / diasHist;
  }

  const ratio = tasaHist > 0 ? tasa7d / tasaHist : tasa7d > 0 ? 2 : 0;

  let estadoMomentum: MomentumState = 'Ritmo Estable';
  let descripcion = 'Mantiene un ritmo constante de estudio semanal.';

  if (nRecent === 0 && nPrev > 0) {
    estadoMomentum = 'Parada Crítica';
    descripcion = 'Cero actividad en los últimos 7 días tras haber participado antes.';
  } else if (ratio < 0.35) {
    estadoMomentum = 'Fuerte Desaceleración';
    descripcion = `Su actividad cayó un ${Math.round((1 - ratio) * 100)}% respecto a su ritmo habitual.`;
  } else if (ratio < 0.75) {
    estadoMomentum = 'Desaceleración Leve';
    descripcion = 'Ritmo reciente algo por debajo de su media anterior.';
  } else if (ratio >= 1.6) {
    estadoMomentum = 'Fuerte Aceleración';
    descripcion = `Incremento del ${Math.round((ratio - 1) * 100)}% en su actividad reciente.`;
  } else if (ratio >= 1.2) {
    estadoMomentum = 'En Aceleración';
    descripcion = 'Tendencia de trabajo en ascenso durante la última semana.';
  }

  return {
    eventosUltimos7d: nRecent,
    eventosPrevios: nPrev,
    tasaDiaria7d: Number(tasa7d.toFixed(2)),
    tasaDiariaHistorica: Number(tasaHist.toFixed(2)),
    ratioMomentum: Number(ratio.toFixed(2)),
    estadoMomentum,
    descripcion,
  };
}

function buildHeatmap(events: RawLogEvent[]): { matrix: number[][]; franjaHabitual: string } {
  const matrix = Array.from({ length: 7 }, () => Array.from({ length: 24 }, () => 0));
  const buckets = { madrug: 0, manana: 0, tarde: 0, noche: 0 };

  for (const ev of events) {
    const jsDay = ev.timestamp.getDay(); // 0=Dom..6=Sab
    const dayIdx = jsDay === 0 ? 6 : jsDay - 1; // 0=Lun..6=Dom
    const hour = ev.timestamp.getHours();
    matrix[dayIdx][hour] += 1;

    if (hour < 7) buckets.madrug++;
    else if (hour < 14) buckets.manana++;
    else if (hour < 20) buckets.tarde++;
    else buckets.noche++;
  }

  const maxBucket = Object.entries(buckets).sort((a, b) => b[1] - a[1])[0]?.[0];
  const labels: Record<string, string> = {
    madrug: 'Madrugada (00h–07h)',
    manana: 'Mañanas (07h–14h)',
    tarde: 'Tardes (14h–20h)',
    noche: 'Noches (20h–00h)',
  };

  return { matrix, franjaHabitual: labels[maxBucket ?? 'tarde'] ?? 'Variable' };
}

export function analyzeCourseData(params: {
  logs: RawLogEvent[];
  grades: StudentGradeSummary[];
  umbralDias: number;
  excludedNames: string[];
  dateFrom?: Date | null;
  dateTo?: Date | null;
  onlyWithGrades?: boolean;
}): CourseAnalysisResult {
  const { logs, grades, umbralDias, excludedNames, dateFrom, dateTo, onlyWithGrades = false } = params;
  const excludedSet = new Set(excludedNames);

  const minLogTimeAll = logs.reduce((min, e) => (e.timestamp.getTime() < min ? e.timestamp.getTime() : min), logs[0]?.timestamp.getTime() ?? Date.now());
  const maxLogTimeAll = logs.reduce((max, e) => (e.timestamp.getTime() > max ? e.timestamp.getTime() : max), 0);

  const filteredLogs = logs.filter((ev) => {
    if (dateFrom && ev.timestamp < dateFrom) return false;
    if (dateTo && ev.timestamp > dateTo) return false;
    return true;
  });

  // Referencia temporal: si el último evento del log filtrado tiene más de 2 días respecto a hoy,
  // usamos el último día del archivo filtrado para que el análisis siga siendo coherente.
  const maxLogTime = filteredLogs.reduce(
    (max, e) => (e.timestamp.getTime() > max ? e.timestamp.getTime() : max),
    0
  );
  const maxLogDate = new Date(maxLogTime || maxLogTimeAll);
  const now = new Date();
  const useLogDateAsRef = maxLogTime > 0 && now.getTime() - maxLogTime > 2 * DAY_MS;
  const refDate = useLogDateAsRef
    ? new Date(maxLogDate.getFullYear(), maxLogDate.getMonth(), maxLogDate.getDate(), 23, 59, 59)
    : now;

  // Agrupar por alumno normalizado
  const byStudent = new Map<string, { displayName: string; events: RawLogEvent[]; hasTeacherSignal: boolean }>();
  for (const ev of filteredLogs) {
    const existing = byStudent.get(ev.normalizedName);
    const teacherSig = isLikelyTeacherEvent(ev) || /\b(prof|docente|admin)\b/i.test(ev.studentName);
    if (!existing) {
      byStudent.set(ev.normalizedName, {
        displayName: ev.studentName,
        events: [ev],
        hasTeacherSignal: teacherSig,
      });
    } else {
      existing.events.push(ev);
      if (teacherSig) existing.hasTeacherSignal = true;
    }
  }

  const posiblesDocentes: string[] = [];
  for (const [norm, data] of byStudent.entries()) {
    if (data.hasTeacherSignal) posiblesDocentes.push(norm);
  }

  // Mapa de calificaciones
  const gradeMap = new Map<string, StudentGradeSummary>();
  for (const g of grades) {
    gradeMap.set(g.normalizedName, g);
  }
  const tieneCalificaciones = grades.length > 0;

  // Pulso semanal agregado (sin excluidos), numerado desde el inicio del curso
  const minFilteredTime = filteredLogs.reduce(
    (min, e) => (e.timestamp.getTime() < min ? e.timestamp.getTime() : min),
    filteredLogs[0]?.timestamp.getTime() ?? Date.now()
  );
  const courseStartMonday = getMonday(dateFrom ?? new Date(minFilteredTime));
  const weeklyMap = new Map<number, WeeklyPulsePoint>();

  interface PreStudent {
    norm: string;
    nombre: string;
    events: RawLogEvent[];
    ultimoAcceso: Date;
    primerAcceso: Date;
    diasInactivo: number;
    diasActivos: number;
    frecuenciaDiaria: number;
    diversidad: number;
    taxonomia: TaxonomyStats;
    momentum: MomentumStats;
    calificaciones: StudentGradeSummary | null;
    heatmap7x24: number[][];
    franjaHabitual: string;
  }

  const preStudents: PreStudent[] = [];
  let totalEventosProcesados = 0;
  let estudiantesExcluidos = 0;

  for (const [norm, data] of byStudent.entries()) {
    if (excludedSet.has(norm)) {
      estudiantesExcluidos++;
      continue;
    }
    if (onlyWithGrades && tieneCalificaciones && !gradeMap.has(norm)) {
      estudiantesExcluidos++;
      continue;
    }

    const evs = data.events;
    totalEventosProcesados += evs.length;

    let minT = evs[0].timestamp;
    let maxT = evs[0].timestamp;
    const components = new Set<string>();
    let pasivo = 0;
    let activo = 0;
    let social = 0;

    for (const ev of evs) {
      if (ev.timestamp < minT) minT = ev.timestamp;
      if (ev.timestamp > maxT) maxT = ev.timestamp;
      if (ev.component) components.add(ev.component);

      const kind = classifyEventType(ev);
      if (kind === 'activo') activo++;
      else if (kind === 'social') social++;
      else pasivo++;

      const weekInfo = getCourseWeekInfo(ev.timestamp, courseStartMonday);
      const wp = weeklyMap.get(weekInfo.index) ?? {
        semana: weekInfo.label,
        activos: 0,
        pasivos: 0,
        sociales: 0,
        total: 0,
      };
      if (kind === 'activo') wp.activos++;
      else if (kind === 'social') wp.sociales++;
      else wp.pasivos++;
      wp.total++;
      weeklyMap.set(weekInfo.index, wp);
    }

    const total = evs.length;
    const taxonomia: TaxonomyStats = {
      pasivo,
      activo,
      social,
      pasivoPct: Math.round((pasivo / total) * 100),
      activoPct: Math.round((activo / total) * 100),
      socialPct: Math.round((social / total) * 100),
    };

    const diasInactivo = Math.max(0, Math.floor((refDate.getTime() - maxT.getTime()) / DAY_MS));
    const diasActivos = Math.max(1, Math.floor((maxT.getTime() - minT.getTime()) / DAY_MS) + 1);
    const frecuenciaDiaria = total / diasActivos;
    const momentum = computeMomentum(evs, refDate);
    const { matrix, franjaHabitual } = buildHeatmap(evs);
    const calificaciones = gradeMap.get(norm) ?? null;

    preStudents.push({
      norm,
      nombre: data.displayName,
      events: evs,
      ultimoAcceso: maxT,
      primerAcceso: minT,
      diasInactivo,
      diasActivos,
      frecuenciaDiaria,
      diversidad: Math.max(1, components.size),
      taxonomia,
      momentum,
      calificaciones,
      heatmap7x24: matrix,
      franjaHabitual,
    });
  }

  // Máximos para normalizar scores
  const maxDias = Math.max(umbralDias * 2, ...preStudents.map((s) => s.diasInactivo), 1);
  const maxFreq = Math.max(...preStudents.map((s) => s.frecuenciaDiaria), 0.01);
  const maxDiv = Math.max(...preStudents.map((s) => s.diversidad), 1);
  const maxEventos = Math.max(...preStudents.map((s) => s.events.length), 1);

  const avgEventos =
    preStudents.length > 0 ? preStudents.reduce((acc, s) => acc + s.events.length, 0) / preStudents.length : 0;
  const avgDias =
    preStudents.length > 0 ? preStudents.reduce((acc, s) => acc + s.diasInactivo, 0) / preStudents.length : 0;

  const sortedEventsArr = preStudents.map((s) => s.events.length).sort((a, b) => a - b);
  const sortedDiasArr = preStudents.map((s) => s.diasInactivo).sort((a, b) => a - b);

  const estudiantes: StudentAnalytics[] = preStudents.map((s) => {
    const scoreInact = Math.min(100, (s.diasInactivo / maxDias) * 100);
    const scoreFreq = (1 - s.frecuenciaDiaria / maxFreq) * 100;
    const scoreDiv = (1 - s.diversidad / maxDiv) * 100;

    let scoreRiesgo = scoreInact * 0.4 + scoreFreq * 0.3 + scoreDiv * 0.3;

    // Ajuste holístico si hay calificaciones reales
    const nota = s.calificaciones?.courseTotal10 ?? null;
    const missing = s.calificaciones?.missingCount ?? 0;
    const totalTasks = s.calificaciones?.totalTasks ?? 0;

    if (nota !== null) {
      if (nota >= 7 && missing === 0) {
        scoreRiesgo = Math.max(0, scoreRiesgo - 22); // Autónomo eficiente: baja falsa alarma
      } else if (nota < 5 || (totalTasks > 0 && missing / totalTasks >= 0.5)) {
        scoreRiesgo = Math.min(100, scoreRiesgo + 18); // Refuerza alerta real
      }
    }
    scoreRiesgo = Math.round(scoreRiesgo);

    // Nivel de riesgo
    let nivelRiesgo: RiskLevel = 'Bajo';
    if (s.diasInactivo > umbralDias * 2 || scoreRiesgo >= 70) {
      nivelRiesgo = 'Alto';
    } else if (s.diasInactivo > umbralDias || scoreRiesgo >= 42) {
      nivelRiesgo = 'Medio';
    }

    // Perfil de Acción (Triaje)
    let perfilAccion: ActionProfile = 'Autónomo / Al Día';
    let motivoPrincipal = 'Actividad regular y seguimiento adecuado.';

    const esEspectador = s.taxonomia.pasivoPct >= 85 && s.events.length >= 6;
    const suspendeOFaltaEntregas =
      nota !== null && (nota < 5 || (totalTasks > 0 && missing / totalTasks >= 0.4));

    if (s.diasInactivo > umbralDias || s.momentum.estadoMomentum === 'Parada Crítica') {
      perfilAccion = 'Riesgo Crítico';
      motivoPrincipal =
        nota !== null
          ? `${s.diasInactivo} días sin entrar · ${missing} tareas sin entregar (media ${nota.toFixed(1)})`
          : `${s.diasInactivo} días sin entrar en Moodle`;
    } else if (esEspectador || (suspendeOFaltaEntregas && s.diasInactivo <= umbralDias)) {
      perfilAccion = 'Presencia sin Rendimiento';
      motivoPrincipal =
        nota !== null
          ? `Entra a Moodle (${s.taxonomia.pasivoPct}% lectura), pero media ${nota.toFixed(1)} y ${missing} sin entregar`
          : `${s.taxonomia.pasivoPct}% actividad pasiva (solo mira recursos, sin entregas)`;
    } else if (
      s.momentum.estadoMomentum === 'Fuerte Desaceleración' ||
      s.momentum.estadoMomentum === 'Desaceleración Leve'
    ) {
      perfilAccion = 'Desaceleración Temprana';
      motivoPrincipal = s.momentum.descripcion;
    } else if (nota !== null && nota >= 7 && s.diasInactivo <= umbralDias) {
      perfilAccion = 'Autónomo / Al Día';
      motivoPrincipal = `Buen rendimiento (media ${nota.toFixed(1)}) y ritmo estable.`;
    }

    // Posición en cohorte
    const belowCount = sortedEventsArr.filter((v) => v < s.events.length).length;
    const worseInactCount = sortedDiasArr.filter((v) => v > s.diasInactivo).length;
    const totalN = Math.max(1, preStudents.length);
    const percentilEventos = Math.round((belowCount / totalN) * 100);
    const deltaEventosPct = avgEventos > 0 ? Math.round(((s.events.length - avgEventos) / avgEventos) * 100) : 0;

    // Ranking
    const rankingEventos =
      [...preStudents].sort((a, b) => b.events.length - a.events.length).findIndex((x) => x.norm === s.norm) + 1;

    // Diagnóstico pedagógico y mensaje listo para copiar
    const alertas: string[] = [];
    const fortalezas: string[] = [];
    const recomendaciones: string[] = [];

    if (s.diasInactivo > umbralDias * 2) {
      alertas.push(`Inactividad severa: ${s.diasInactivo} días sin acceder (umbral: ${umbralDias}d).`);
      recomendaciones.push('Contactar de forma prioritaria por mensajería privada o tutoría.');
    } else if (s.diasInactivo > umbralDias) {
      alertas.push(`Inactividad moderada: ${s.diasInactivo} días sin conectar.`);
      recomendaciones.push('Enviar recordatorio cercano sobre las próximas entregas.');
    } else {
      fortalezas.push(`Acceso reciente (hace ${s.diasInactivo} días).`);
    }

    if (s.momentum.estadoMomentum === 'Parada Crítica' || s.momentum.estadoMomentum === 'Fuerte Desaceleración') {
      alertas.push(s.momentum.descripcion);
    } else if (s.momentum.estadoMomentum === 'Fuerte Aceleración' || s.momentum.estadoMomentum === 'En Aceleración') {
      fortalezas.push(s.momentum.descripcion);
    }

    if (esEspectador) {
      alertas.push(`Patrón espectador: el ${s.taxonomia.pasivoPct}% de sus clics son solo lectura sin entregas ni foros.`);
      recomendaciones.push('Proponer una tarea breve de arranque o preguntar si tiene dudas técnicas para subir archivos.');
    } else if (s.taxonomia.activoPct >= 20) {
      fortalezas.push(`Buena proporción de trabajo activo (${s.taxonomia.activoPct}% entregas/cuestionarios).`);
    }

    if (s.calificaciones) {
      if (nota !== null && nota < 5) {
        alertas.push(`Media actual de ${nota.toFixed(1)}/10 con ${missing} de ${totalTasks} actividades sin entregar.`);
        recomendaciones.push('Revisar en tutoría las actividades pendientes de mayor peso.');
      } else if (nota !== null && nota >= 7) {
        fortalezas.push(`Rendimiento sólido en calificaciones (media ${nota.toFixed(1)}/10).`);
      }
    }

    if (recomendaciones.length === 0) {
      recomendaciones.push('Mantener el seguimiento ordinario habitual.');
    }

    const firstName = s.nombre.split(' ')[0];
    const mensajeSeguimiento =
      perfilAccion === 'Riesgo Crítico'
        ? `Hola ${firstName}, he visto que llevas ${s.diasInactivo} días sin entrar en el aula virtual de Moodle y quería comprobar si todo va bien o si has tenido algún problema técnico. Si necesitas que repasemos las tareas pendientes, escríbeme por aquí o lo vemos en clase. ¡Mucho ánimo!`
        : perfilAccion === 'Presencia sin Rendimiento'
          ? `Hola ${firstName}, veo que has estado entrando en Moodle a consultar el material, pero me faltan algunas entregas recientes. ¿Te has atascado en algún punto o tienes dudas con el enunciado? Cuéntame y lo desbloqueamos.`
          : `Hola ${firstName}, he notado que esta semana has bajado un poco el ritmo en Moodle respecto a semanas anteriores. Te escribo por si necesitas apoyo con el tema actual para no perder el hilo. ¡Un saludo!`;

    const radarData = [
      {
        eje: 'Constancia',
        alumno: Math.max(0, Math.round(100 - (s.diasInactivo / maxDias) * 100)),
        cohorte: Math.max(0, Math.round(100 - (avgDias / maxDias) * 100)),
      },
      {
        eje: 'Actividad',
        alumno: Math.round((s.events.length / maxEventos) * 100),
        cohorte: Math.round((avgEventos / maxEventos) * 100),
      },
      {
        eje: 'Entregas',
        alumno: s.calificaciones && totalTasks > 0 ? Math.round(((totalTasks - missing) / totalTasks) * 100) : s.taxonomia.activoPct,
        cohorte: 65,
      },
      {
        eje: 'Variedad',
        alumno: Math.round((s.diversidad / maxDiv) * 100),
        cohorte: 60,
      },
      {
        eje: 'Nota',
        alumno: nota !== null ? Math.round(nota * 10) : Math.min(100, s.taxonomia.activoPct + s.taxonomia.socialPct + 30),
        cohorte: 65,
      },
    ];

    return {
      id: s.norm,
      nombre: s.nombre,
      normalizedName: s.norm,
      ultimoAcceso: s.ultimoAcceso,
      primerAcceso: s.primerAcceso,
      totalEventos: s.events.length,
      diasInactivo: s.diasInactivo,
      diasActivos: s.diasActivos,
      frecuenciaDiaria: Number(s.frecuenciaDiaria.toFixed(2)),
      diversidadActividades: s.diversidad,
      scoreRiesgo,
      nivelRiesgo,
      perfilAccion,
      motivoPrincipal,
      taxonomia: s.taxonomia,
      momentum: s.momentum,
      posicionCohorte: {
        percentilEventos,
        deltaEventosPct,
        percentilRecencia: Math.round((worseInactCount / totalN) * 100),
        deltaInactividadDias: Number((s.diasInactivo - avgDias).toFixed(1)),
        rankingEventos,
        totalAlumnos: totalN,
      },
      diagnostico: {
        tipoEstado: perfilAccion,
        sintesis: motivoPrincipal,
        alertas,
        fortalezas,
        recomendaciones,
        mensajeSeguimiento,
      },
      calificaciones: s.calificaciones,
      heatmap7x24: s.heatmap7x24,
      franjaHabitual: s.franjaHabitual,
      radarData,
    };
  });

  // Ordenar por prioridad: scoreRiesgo descendente
  estudiantes.sort((a, b) => b.scoreRiesgo - a.scoreRiesgo);

  const pulsoSemanal = Array.from(weeklyMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([, point]) => point);

  const notasValidas = estudiantes
    .map((e) => e.calificaciones?.courseTotal10)
    .filter((n): n is number => n !== null && n !== undefined);
  const notaMedia10 =
    notasValidas.length > 0 ? Number((notasValidas.reduce((a, b) => a + b, 0) / notasValidas.length).toFixed(2)) : null;

  const avgScore =
    estudiantes.length > 0
      ? Math.round(estudiantes.reduce((acc, e) => acc + e.scoreRiesgo, 0) / estudiantes.length)
      : 0;

  return {
    fechaReferencia: refDate,
    fechaMinLog: new Date(minLogTimeAll),
    fechaMaxLog: new Date(maxLogTimeAll),
    totalEventosProcesados,
    totalEstudiantes: estudiantes.length,
    estudiantesExcluidos,
    tieneCalificaciones,
    umbralDias,
    estudiantes,
    pulsoSemanal,
    mediaCohorte: {
      eventos: Math.round(avgEventos),
      diasInactivo: Number(avgDias.toFixed(1)),
      scoreRiesgo: avgScore,
      notaMedia10,
    },
    posiblesDocentes,
  };
}

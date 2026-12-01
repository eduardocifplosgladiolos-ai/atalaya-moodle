import Papa from 'papaparse';
import type { RawLogEvent, StudentGradeSummary, GradeItem } from '../types/moodle';

const MESES_ES: Record<string, number> = {
  enero: 0,
  febrero: 1,
  marzo: 2,
  abril: 3,
  mayo: 4,
  junio: 5,
  julio: 6,
  agosto: 7,
  septiembre: 8,
  setiembre: 8,
  octubre: 9,
  noviembre: 10,
  diciembre: 11,
};

export function normalizeName(raw: string): string {
  return raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseMoodleDate(raw: string | undefined | null): Date | null {
  if (!raw) return null;
  const texto = String(raw).trim();
  if (!texto) return null;

  // Formato español largo: "2 de marzo de 2024, 18:35" o "2 de marzo de 2024 18:35:10"
  const matchEs = texto
    .toLowerCase()
    .match(/(\d{1,2})\s+de\s+([a-záéíóú]+)\s+de\s+(\d{4})(?:[,\s]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/);
  if (matchEs) {
    const [, d, mesNombre, y, hh = '12', mm = '0', ss = '0'] = matchEs;
    const mesIdx = MESES_ES[mesNombre];
    if (mesIdx !== undefined) {
      const date = new Date(Number(y), mesIdx, Number(d), Number(hh), Number(mm), Number(ss));
      if (!Number.isNaN(date.getTime())) return date;
    }
  }

  // Formato dd/mm/yyyy o dd/mm/yy [HH:MM(:SS)]
  const matchSlash = texto.match(
    /^(\d{1,2})[/-](\d{1,2})[/-](\d{2,4})(?:[,\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (matchSlash) {
    const [, d, m, yRaw, hh = '12', mm = '0', ss = '0'] = matchSlash;
    const year = yRaw.length === 2 ? Number(`20${yRaw}`) : Number(yRaw);
    const date = new Date(year, Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    if (!Number.isNaN(date.getTime())) return date;
  }

  // Formato ISO yyyy-mm-dd
  const matchIso = texto.match(
    /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[,\sT]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/
  );
  if (matchIso) {
    const [, y, m, d, hh = '12', mm = '0', ss = '0'] = matchIso;
    const date = new Date(Number(y), Number(m) - 1, Number(d), Number(hh), Number(mm), Number(ss));
    if (!Number.isNaN(date.getTime())) return date;
  }

  const parsed = new Date(texto);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

async function readFileSmartText(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const utf8 = new TextDecoder('utf-8', { fatal: false }).decode(buffer);
  // Si hay caracteres de reemplazo típicos de Latin-1/Windows-1252 leído como UTF-8, decodificar como windows-1252
  if (utf8.includes('\uFFFD')) {
    return new TextDecoder('windows-1252').decode(buffer);
  }
  return utf8.replace(/^\uFEFF/, '');
}

function detectHeaderRow(rows: string[][], candidates: string[]): number {
  const lowerCandidates = candidates.map((c) => c.toLowerCase());
  const limit = Math.min(rows.length, 12);
  for (let i = 0; i < limit; i++) {
    const rowLower = rows[i].map((cell) => String(cell ?? '').trim().toLowerCase());
    const hits = lowerCandidates.filter((cand) => rowLower.some((cell) => cell.includes(cand))).length;
    if (hits >= 2) return i;
  }
  return 0;
}

function findColIndex(headers: string[], candidates: string[]): number {
  const lowerHeaders = headers.map((h) => h.trim().toLowerCase());
  for (const cand of candidates) {
    const exact = lowerHeaders.findIndex((h) => h === cand.toLowerCase());
    if (exact !== -1) return exact;
  }
  for (const cand of candidates) {
    const partial = lowerHeaders.findIndex((h) => h.includes(cand.toLowerCase()));
    if (partial !== -1) return partial;
  }
  return -1;
}

export async function parseMoodleLogsCsv(file: File): Promise<RawLogEvent[]> {
  const text = await readFileSmartText(file);
  return parseMoodleLogsText(text);
}

export function parseMoodleLogsText(text: string): RawLogEvent[] {
  const parsed = Papa.parse<string[]>(text, {
    skipEmptyLines: true,
  });

  const rows = parsed.data;
  if (!rows || rows.length < 2) {
    throw new Error('El archivo CSV de registros está vacío o no tiene suficientes filas.');
  }

  const headerIdx = detectHeaderRow(rows, [
    'nombre completo',
    'usuario',
    'hora',
    'fecha',
    'evento',
    'contexto',
    'componente',
    'user full name',
    'time',
    'event name',
  ]);

  const headers = rows[headerIdx].map((h) => String(h ?? '').trim());
  const idxFecha = findColIndex(headers, ['hora', 'fecha', 'time', 'date']);
  const idxUsuario = findColIndex(headers, [
    'nombre completo del usuario',
    'nombre completo',
    'usuario',
    'user full name',
    'full name',
    'user',
  ]);
  const idxComponente = findColIndex(headers, ['componente', 'component']);
  const idxEvento = findColIndex(headers, ['nombre del evento', 'evento', 'event name', 'event']);
  const idxContexto = findColIndex(headers, ['contexto del evento', 'contexto', 'event context', 'context']);
  const idxDesc = findColIndex(headers, ['descripción', 'descripcion', 'description']);

  if (idxUsuario === -1 || idxFecha === -1) {
    throw new Error(
      'No se reconocieron las columnas de usuario y fecha/hora. Asegúrate de exportar "Informes → Registros → Descargar como CSV" en Moodle.'
    );
  }

  const events: RawLogEvent[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 2) continue;

    const rawUser = String(row[idxUsuario] ?? '').trim();
    if (!rawUser || rawUser === '-' || rawUser.toLowerCase() === 'invitado' || rawUser.toLowerCase() === 'guest') {
      continue;
    }

    const timestamp = parseMoodleDate(row[idxFecha]);
    if (!timestamp) continue;

    events.push({
      studentName: rawUser,
      normalizedName: normalizeName(rawUser),
      timestamp,
      component: idxComponente !== -1 ? String(row[idxComponente] ?? '').trim() : 'Sistema',
      eventName: idxEvento !== -1 ? String(row[idxEvento] ?? '').trim() : '',
      context: idxContexto !== -1 ? String(row[idxContexto] ?? '').trim() : '',
      description: idxDesc !== -1 ? String(row[idxDesc] ?? '').trim() : '',
    });
  }

  if (events.length === 0) {
    throw new Error('No se encontraron registros válidos con fecha y usuario en el CSV.');
  }

  return events;
}

export async function parseMoodleGradesCsv(file: File): Promise<StudentGradeSummary[]> {
  const text = await readFileSmartText(file);
  return parseMoodleGradesText(text);
}

function parseNumericGrade(raw: string | undefined): number | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace('%', '').replace(',', '.');
  if (!cleaned || cleaned === '-' || cleaned.toLowerCase() === 'no calificado' || cleaned === 'n/a') {
    return null;
  }
  const num = Number(cleaned);
  return Number.isFinite(num) ? num : null;
}

export function parseMoodleGradesText(text: string): StudentGradeSummary[] {
  const parsed = Papa.parse<string[]>(text, { skipEmptyLines: true });
  const rows = parsed.data;
  if (!rows || rows.length < 2) {
    throw new Error('El CSV de calificaciones está vacío.');
  }

  const headerIdx = detectHeaderRow(rows, ['nombre', 'apellidos', 'correo', 'total del curso', 'first name', 'last name', 'course total']);
  const headers = rows[headerIdx].map((h) => String(h ?? '').trim());

  const idxNombre = findColIndex(headers, ['nombre', 'first name']);
  const idxApellidos = findColIndex(headers, ['apellidos', 'apellido', 'last name', 'surname']);
  const idxNombreCompleto = findColIndex(headers, ['nombre completo', 'estudiante', 'alumno', 'full name']);

  if (idxNombreCompleto === -1 && idxNombre === -1) {
    throw new Error('No se encontró columna de Nombre/Estudiante en el CSV de calificaciones.');
  }

  const ignoredCols = new Set<number>();
  headers.forEach((h, idx) => {
    const low = h.toLowerCase();
    if (
      idx === idxNombre ||
      idx === idxApellidos ||
      idx === idxNombreCompleto ||
      low.includes('número de id') ||
      low.includes('id number') ||
      low.includes('institución') ||
      low.includes('departamento') ||
      low.includes('correo') ||
      low.includes('email') ||
      low.includes('última descarga') ||
      low.includes('last downloaded') ||
      low.includes('retroalimentación') ||
      low.includes('feedback')
    ) {
      ignoredCols.add(idx);
    }
  });

  const idxTotal = findColIndex(headers, ['total del curso', 'course total', 'nota final', 'calificación final']);

  const taskCols = headers
    .map((h, idx) => ({ name: h, idx }))
    .filter((c) => !ignoredCols.has(c.idx) && c.idx !== idxTotal && c.name.length > 0);

  // Detectar escala (0-10 vs 0-100) mirando valores de todo el bloque
  let maxObserved = 10;
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    for (const col of taskCols) {
      const val = parseNumericGrade(row[col.idx]);
      if (val !== null && val > maxObserved) maxObserved = val;
    }
    if (idxTotal !== -1) {
      const tot = parseNumericGrade(row[idxTotal]);
      if (tot !== null && tot > maxObserved) maxObserved = tot;
    }
  }
  const scaleMax = maxObserved > 10.5 ? 100 : 10;

  const summaries: StudentGradeSummary[] = [];
  for (let i = headerIdx + 1; i < rows.length; i++) {
    const row = rows[i];
    if (!row || row.length < 2) continue;

    let studentName = '';
    if (idxNombreCompleto !== -1) {
      studentName = String(row[idxNombreCompleto] ?? '').trim();
    } else {
      const first = idxNombre !== -1 ? String(row[idxNombre] ?? '').trim() : '';
      const last = idxApellidos !== -1 ? String(row[idxApellidos] ?? '').trim() : '';
      studentName = `${first} ${last}`.trim();
    }
    if (!studentName || studentName === '-') continue;

    const items: GradeItem[] = [];
    let submittedCount = 0;
    let missingCount = 0;
    let sumNorm = 0;

    for (const col of taskCols) {
      const val = parseNumericGrade(row[col.idx]);
      if (val === null) {
        missingCount++;
        items.push({ taskName: col.name, score: null, maxScore: scaleMax, normalized10: null });
      } else {
        submittedCount++;
        const norm10 = Math.min(10, Math.max(0, (val / scaleMax) * 10));
        sumNorm += norm10;
        items.push({ taskName: col.name, score: val, maxScore: scaleMax, normalized10: Number(norm10.toFixed(2)) });
      }
    }

    let courseTotal10: number | null = null;
    if (idxTotal !== -1) {
      const rawTot = parseNumericGrade(row[idxTotal]);
      if (rawTot !== null) {
        courseTotal10 = Number(Math.min(10, Math.max(0, (rawTot / scaleMax) * 10)).toFixed(2));
      }
    }
    if (courseTotal10 === null && submittedCount > 0) {
      courseTotal10 = Number((sumNorm / submittedCount).toFixed(2));
    }

    summaries.push({
      studentName,
      normalizedName: normalizeName(studentName),
      courseTotal10,
      submittedCount,
      missingCount,
      totalTasks: taskCols.length,
      items,
    });
  }

  return summaries;
}

export function createDemoCourseData(): { logs: RawLogEvent[]; grades: StudentGradeSummary[] } {
  const now = new Date();
  const logs: RawLogEvent[] = [];
  const grades: StudentGradeSummary[] = [];

  const pushEvent = (
    name: string,
    daysAgo: number,
    hour: number,
    component: string,
    eventName: string,
    context: string
  ) => {
    const d = new Date(now);
    d.setDate(d.getDate() - daysAgo);
    d.setHours(hour, Math.floor(Math.random() * 50), 0, 0);
    logs.push({
      studentName: name,
      normalizedName: normalizeName(name),
      timestamp: d,
      component,
      eventName,
      context,
      description: `${eventName} en ${context}`,
    });
  };

  // Docente de ejemplo para demostrar el filtro rápido
  for (let d = 0; d < 25; d += 2) {
    pushEvent('Prof. Eduardo Martín (Docente)', d, 10, 'Sistema', 'Curso visto', 'Curso: Digitalización Aplicada');
    pushEvent('Prof. Eduardo Martín (Docente)', d, 11, 'Tarea', 'Calificación actualizada', 'Tarea 2: Flujo Digital');
  }

  const demoStudents: Array<{
    name: string;
    pattern: 'critico' | 'espectador' | 'desaceleracion' | 'autonomo' | 'al_dia';
    notas: (number | null)[];
  }> = [
    { name: 'Ayoze Santana Pérez', pattern: 'critico', notas: [4.2, null, null, null] },
    { name: 'Guacimara Rodríguez León', pattern: 'critico', notas: [3.5, 2.8, null, null] },
    { name: 'Nauzet Marrero Dorta', pattern: 'espectador', notas: [4.5, 3.2, null, 3.8] },
    { name: 'Yaiza Betancor Morales', pattern: 'espectador', notas: [5.0, null, 4.0, null] },
    { name: 'Rayco Hernández Cruz', pattern: 'desaceleracion', notas: [7.2, 6.8, 5.5, null] },
    { name: 'Idaira Afonso Suárez', pattern: 'desaceleracion', notas: [6.5, 6.0, null, 5.2] },
    { name: 'Bentayga Sosa Medina', pattern: 'autonomo', notas: [8.8, 9.1, 8.5, 9.0] },
    { name: 'Gara Cabrera Vera', pattern: 'al_dia', notas: [8.2, 8.5, 8.9, 8.7] },
    { name: 'Yeray Armas Trujillo', pattern: 'al_dia', notas: [7.5, 7.9, 8.1, 7.8] },
    { name: 'Haridian González Pérez', pattern: 'al_dia', notas: [9.2, 9.4, 9.0, 9.5] },
    { name: 'Tanausú Brito Navarro', pattern: 'al_dia', notas: [6.8, 7.2, 7.0, 7.5] },
    { name: 'Dácil Mendoza Ramos', pattern: 'al_dia', notas: [7.9, 8.0, 8.4, 8.1] },
  ];

  const taskNames = ['Tarea 1: Diagnóstico', 'Cuestionario Tema 1', 'Tarea 2: Caso Práctico', 'Proyecto Parcial'];

  for (const st of demoStudents) {
    if (st.pattern === 'critico') {
      for (let d = 14; d <= 26; d += 3) {
        pushEvent(st.name, d, 19, 'Recurso', 'Módulo de curso visto', 'Tema 1: Introducción');
      }
    } else if (st.pattern === 'espectador') {
      for (let d = 1; d <= 25; d += 2) {
        pushEvent(st.name, d, 18, 'Recurso', 'Módulo de curso visto', 'Apuntes PDF');
        pushEvent(st.name, d, 18, 'Carpeta', 'Archivo visto', 'Material complementario');
      }
    } else if (st.pattern === 'desaceleracion') {
      for (let d = 8; d <= 26; d += 2) {
        pushEvent(st.name, d, 17, 'Tarea', 'Entrega enviada', 'Tarea 1');
        pushEvent(st.name, d, 17, 'Foro', 'Discusión vista', 'Foro de dudas');
      }
      pushEvent(st.name, 5, 20, 'Sistema', 'Curso visto', 'Curso');
    } else if (st.pattern === 'autonomo') {
      for (let d = 4; d <= 24; d += 5) {
        pushEvent(st.name, d, 21, 'Tarea', 'Entrega enviada', 'Tarea 2');
        pushEvent(st.name, d, 21, 'Cuestionario', 'Intento enviado', 'Cuestionario Tema 1');
      }
    } else {
      for (let d = 0; d <= 25; d += 2) {
        pushEvent(st.name, d, 17 + (d % 4), 'Recurso', 'Módulo de curso visto', 'Tema actual');
        if (d % 4 === 0) {
          pushEvent(st.name, d, 18, 'Tarea', 'Entrega enviada', 'Tarea');
          pushEvent(st.name, d, 19, 'Foro', 'Mensaje publicado', 'Debate semanal');
        }
      }
    }

    const items: GradeItem[] = st.notas.map((n, idx) => ({
      taskName: taskNames[idx],
      score: n,
      maxScore: 10,
      normalized10: n,
    }));
    const valid = st.notas.filter((n): n is number => n !== null);
    const avg = valid.length > 0 ? Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2)) : null;

    grades.push({
      studentName: st.name,
      normalizedName: normalizeName(st.name),
      courseTotal10: avg,
      submittedCount: valid.length,
      missingCount: st.notas.length - valid.length,
      totalTasks: st.notas.length,
      items,
    });
  }

  return { logs, grades };
}

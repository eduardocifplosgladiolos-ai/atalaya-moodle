export type RiskLevel = 'Alto' | 'Medio' | 'Bajo';

export type ActionProfile =
  | 'Riesgo Crítico'
  | 'Presencia sin Rendimiento'
  | 'Desaceleración Temprana'
  | 'Autónomo / Al Día';

export type MomentumState =
  | 'Parada Crítica'
  | 'Fuerte Desaceleración'
  | 'Desaceleración Leve'
  | 'Ritmo Estable'
  | 'En Aceleración'
  | 'Fuerte Aceleración';

export interface RawLogEvent {
  studentName: string;
  normalizedName: string;
  timestamp: Date;
  component: string;
  eventName: string;
  context: string;
  description: string;
}

export interface GradeItem {
  taskName: string;
  score: number | null; // null = no entregado / '-'
  maxScore: number;
  normalized10: number | null;
}

export interface StudentGradeSummary {
  studentName: string;
  normalizedName: string;
  courseTotal10: number | null;
  submittedCount: number;
  missingCount: number;
  totalTasks: number;
  items: GradeItem[];
}

export interface TaxonomyStats {
  pasivo: number;
  activo: number;
  social: number;
  pasivoPct: number;
  activoPct: number;
  socialPct: number;
}

export interface MomentumStats {
  eventosUltimos7d: number;
  eventosPrevios: number;
  tasaDiaria7d: number;
  tasaDiariaHistorica: number;
  ratioMomentum: number;
  estadoMomentum: MomentumState;
  descripcion: string;
}

export interface CohortPosition {
  percentilEventos: number;
  deltaEventosPct: number;
  percentilRecencia: number;
  deltaInactividadDias: number;
  rankingEventos: number;
  totalAlumnos: number;
}

export interface PedagogicalDiagnosis {
  tipoEstado: string;
  sintesis: string;
  alertas: string[];
  fortalezas: string[];
  recomendaciones: string[];
  mensajeSeguimiento: string;
}

export interface StudentAnalytics {
  id: string;
  nombre: string;
  normalizedName: string;
  ultimoAcceso: Date;
  primerAcceso: Date;
  totalEventos: number;
  diasInactivo: number;
  diasActivos: number;
  frecuenciaDiaria: number;
  diversidadActividades: number;
  scoreRiesgo: number;
  nivelRiesgo: RiskLevel;
  perfilAccion: ActionProfile;
  motivoPrincipal: string;
  taxonomia: TaxonomyStats;
  momentum: MomentumStats;
  posicionCohorte: CohortPosition;
  diagnostico: PedagogicalDiagnosis;
  calificaciones: StudentGradeSummary | null;
  heatmap7x24: number[][]; // 7 días (0=Lun..6=Dom) x 24 horas
  franjaHabitual: string;
  radarData: { eje: string; alumno: number; cohorte: number }[];
}

export interface WeeklyPulsePoint {
  semana: string;
  activos: number;
  pasivos: number;
  sociales: number;
  total: number;
}

export interface CourseAnalysisResult {
  fechaReferencia: Date;
  fechaMinLog: Date;
  fechaMaxLog: Date;
  totalEventosProcesados: number;
  totalEstudiantes: number;
  estudiantesExcluidos: number;
  tieneCalificaciones: boolean;
  umbralDias: number;
  estudiantes: StudentAnalytics[];
  pulsoSemanal: WeeklyPulsePoint[];
  mediaCohorte: {
    eventos: number;
    diasInactivo: number;
    scoreRiesgo: number;
    notaMedia10: number | null;
  };
  posiblesDocentes: string[];
}

import { SolicitudSala } from './datosSolicitudes';

/**
 * Módulo de Programación Funcional Pura para el minijuego "¡Carnet, Por Favor!".
 * - Transparencia referencial: ninguna función muta estado externo.
 * - Composición y funciones de orden superior: map, filter, reduce.
 */

export type ReglaValidacion = (solicitud: Readonly<SolicitudSala>) => string | null;

export interface ResultadoDecision {
  readonly solicitudId: string;
  readonly debiaAprobarse: boolean;
  readonly jugadorAprobo: boolean;
  readonly acierto: boolean;
  readonly erroresDetectados: readonly string[];
}

export interface ResumenRonda {
  readonly totalCasos: number;
  readonly aciertos: number;
  readonly errores: number;
  readonly precisionPorcentaje: number;
  readonly puntajeTotal: number;
  readonly monedasGanadas: number;
}

const VIGENCIA_ACTUAL = '2026-2027';
const MIN_ESTUDIANTES_SALA = 2;
const MAX_ESTUDIANTES_SALA = 6;

// --- Reglas individuales como funciones puras ---

export const validarTipoDocumento: ReglaValidacion = (solicitud) =>
  solicitud.documento.tipo === 'carnet-ucab'
    ? null
    : 'Solo se acepta Carnet UCAB (no cédula de identidad ni documentos externos).';

export const validarVigencia: ReglaValidacion = (solicitud) =>
  solicitud.documento.vigencia === VIGENCIA_ACTUAL
    ? null
    : `Carnet vencido o período inválido (${solicitud.documento.vigencia}). Debe ser ${VIGENCIA_ACTUAL}.`;

export const validarIdentidadCoincide: ReglaValidacion = (solicitud) =>
  solicitud.solicitante.trim().toLowerCase() ===
  solicitud.documento.nombreEnDocumento.trim().toLowerCase()
    ? null
    : 'El nombre del carnet no coincide con el solicitante.';

export const validarFotoCoincide: ReglaValidacion = (solicitud) =>
  solicitud.retratoSolicitante.id === solicitud.documento.retratoDocumento.id
    ? null
    : 'La foto del carnet no coincide con el estudiante en el mostrador.';

export const validarCapacidadGrupo: ReglaValidacion = (solicitud) =>
  solicitud.cantidadEstudiantes >= MIN_ESTUDIANTES_SALA &&
  solicitud.cantidadEstudiantes <= MAX_ESTUDIANTES_SALA
    ? null
    : `Las salas grupales requieren entre ${MIN_ESTUDIANTES_SALA} y ${MAX_ESTUDIANTES_SALA} estudiantes.`;

export const validarSelloInstitucional: ReglaValidacion = (solicitud) =>
  solicitud.documento.institucion === 'UCAB Guayana'
    ? null
    : `Sello institucional sospechoso o falso ("${solicitud.documento.institucion}").`;

export const REGLAS_MOSTRADOR: readonly ReglaValidacion[] = [
  validarTipoDocumento,
  validarVigencia,
  validarIdentidadCoincide,
  validarFotoCoincide,
  validarCapacidadGrupo,
  validarSelloInstitucional,
];

/**
 * Aplica todas las reglas puras sobre una solicitud usando map + filter.
 */
export const auditarSolicitud = (
  solicitud: Readonly<SolicitudSala>,
  reglas: readonly ReglaValidacion[] = REGLAS_MOSTRADOR
): readonly string[] =>
  reglas
    .map((regla) => regla(solicitud))
    .filter((error): error is string => error !== null);

/**
 * Evalúa si la decisión del jugador (aprobar o rechazar) fue correcta.
 */
export const evaluarDecisionJugador = (
  solicitud: Readonly<SolicitudSala>,
  jugadorAprobo: boolean
): ResultadoDecision => {
  const erroresDetectados = auditarSolicitud(solicitud);
  const debiaAprobarse = erroresDetectados.length === 0;
  const acierto = debiaAprobarse === jugadorAprobo;

  return {
    solicitudId: solicitud.id,
    debiaAprobarse,
    jugadorAprobo,
    acierto,
    erroresDetectados,
  };
};

/**
 * Calcula estadísticas, puntaje y monedas finales mediante filter + map + reduce.
 */
export const calcularResumenRonda = (
  resultados: readonly ResultadoDecision[]
): ResumenRonda => {
  const totalCasos = resultados.length;
  const aciertos = resultados.filter((r) => r.acierto).length;
  const errores = totalCasos - aciertos;

  const puntajeTotal = resultados
    .map((r): number => (r.acierto ? 100 : 0))
    .reduce((acumulado, puntos) => acumulado + puntos, 0);

  const precisionPorcentaje =
    totalCasos === 0 ? 0 : Math.round((aciertos / totalCasos) * 100);

  const monedasBase = aciertos * 10;
  const bonoPerfecto = totalCasos > 0 && aciertos === totalCasos ? 20 : 0;
  const monedasGanadas = monedasBase + bonoPerfecto;

  return {
    totalCasos,
    aciertos,
    errores,
    precisionPorcentaje,
    puntajeTotal,
    monedasGanadas,
  };
};

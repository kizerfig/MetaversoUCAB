import {
  ANIO_MINIMO_VIGENTE,
  FECHA_TURNO_ACTUAL,
  SolicitudSala,
} from './datosSolicitudes';

/**
 * Núcleo de Programación Funcional Pura para "¡Carnet, Por Favor!" (UCAB Edition).
 * - Funciones puras sin efectos secundarios.
 * - Estructuras inmutables (Readonly / readonly).
 * - Funciones de orden superior: map, filter, reduce.
 */

export type CampoInspeccionable =
  | 'doc-tipo'
  | 'doc-vigencia'
  | 'doc-nombre'
  | 'doc-foto'
  | 'doc-sello'
  | 'doc-cedula'
  | 'planilla-nombre'
  | 'planilla-cedula'
  | 'planilla-grupo'
  | 'planilla-fecha'
  | 'cabina-rostro'
  | 'cabina-reloj'
  | 'regla-carnet'
  | 'regla-vigencia'
  | 'regla-identidad'
  | 'regla-grupo'
  | 'regla-sello';

export interface ViolacionRegla {
  readonly codigo: string;
  readonly protocolo: string;
  readonly camposRelacionados: readonly [CampoInspeccionable, CampoInspeccionable];
}

export type ReglaValidacion = (solicitud: Readonly<SolicitudSala>) => ViolacionRegla | null;

export interface ResultadoEscaneo {
  readonly esDiscrepancia: boolean;
  readonly titulo: string;
  readonly detalle: string;
}

export interface ResultadoDecision {
  readonly solicitudId: string;
  readonly debiaAprobarse: boolean;
  readonly jugadorAprobo: boolean;
  readonly acierto: boolean;
  readonly discrepanciaDetectadaPreviamente: boolean;
  readonly erroresDetectados: readonly string[];
  readonly textoAmonestacion: string | null;
}

export interface ResumenRonda {
  readonly totalCasos: number;
  readonly aciertos: number;
  readonly errores: number;
  readonly discrepanciasAuditadas: number;
  readonly multasMonedas: number;
  readonly precisionPorcentaje: number;
  readonly puntajeTotal: number;
  readonly monedasGanadas: number;
}

const MIN_ESTUDIANTES_SALA = 2;
const MAX_ESTUDIANTES_SALA = 6;

export const validarTipoDocumento: ReglaValidacion = (sol) =>
  sol.documento.tipo === 'carnet-ucab'
    ? null
    : {
        codigo: 'TIPO_DOC',
        protocolo: 'Solo se admite Carnet UCAB oficial (Cédula laminada no válida).',
        camposRelacionados: ['doc-tipo', 'regla-carnet'],
      };

export const validarVigencia: ReglaValidacion = (sol) =>
  sol.documento.anioVencimiento >= ANIO_MINIMO_VIGENTE
    ? null
    : {
        codigo: 'VIGENCIA',
        protocolo: `Carnet vencido (Vence: ${sol.documento.anioVencimiento}). Debe vencer en ${ANIO_MINIMO_VIGENTE} o posterior.`,
        camposRelacionados: ['doc-vigencia', 'regla-vigencia'],
      };

export const validarNombreCoincide: ReglaValidacion = (sol) =>
  sol.planilla.apellidosNombres.trim().toLowerCase() ===
  sol.documento.apellidosNombres.trim().toLowerCase()
    ? null
    : {
        codigo: 'NOMBRE',
        protocolo: 'Los apellidos y nombres de la planilla no coinciden con el carnet.',
        camposRelacionados: ['planilla-nombre', 'doc-nombre'],
      };

export const validarCedulaCoincide: ReglaValidacion = (sol) =>
  sol.planilla.cedulaDeclarada.trim().toLowerCase() ===
  sol.documento.cedula.trim().toLowerCase()
    ? null
    : {
        codigo: 'CEDULA',
        protocolo: 'La CI declarada en la planilla no coincide con la CI del carnet.',
        camposRelacionados: ['planilla-cedula', 'doc-cedula'],
      };

export const validarFotoCoincide: ReglaValidacion = (sol) =>
  sol.retratoVentanilla.id === sol.documento.retratoDocumento.id
    ? null
    : {
        codigo: 'FOTO',
        protocolo: 'Suplantación: La foto del carnet no corresponde al estudiante en cabina.',
        camposRelacionados: ['doc-foto', 'cabina-rostro'],
      };

export const validarCapacidadGrupo: ReglaValidacion = (sol) =>
  sol.planilla.cantidadEstudiantes >= MIN_ESTUDIANTES_SALA &&
  sol.planilla.cantidadEstudiantes <= MAX_ESTUDIANTES_SALA
    ? null
    : {
        codigo: 'GRUPO',
        protocolo: `Grupo inválido (${sol.planilla.cantidadEstudiantes}). Se exigen de 2 a 6 estudiantes.`,
        camposRelacionados: ['planilla-grupo', 'regla-grupo'],
      };

export const validarAutenticidadUcab: ReglaValidacion = (sol) =>
  sol.documento.tipo !== 'carnet-ucab' ||
  (sol.documento.rombosAutenticos && sol.documento.rolSede === 'Estudiante - Guayana')
    ? null
    : {
        codigo: 'SELLO',
        protocolo: `Carnet adulterado: Rombos falsos o sede inválida ("${sol.documento.rolSede}").`,
        camposRelacionados: ['doc-sello', 'regla-sello'],
      };

export const validarFechaPlanilla: ReglaValidacion = (sol) =>
  sol.planilla.fechaSolicitud === FECHA_TURNO_ACTUAL
    ? null
    : {
        codigo: 'FECHA',
        protocolo: `Fecha incorrecta en planilla (${sol.planilla.fechaSolicitud}).`,
        camposRelacionados: ['planilla-fecha', 'cabina-reloj'],
      };

export const REGLAS_MOSTRADOR: readonly ReglaValidacion[] = [
  validarTipoDocumento,
  validarVigencia,
  validarNombreCoincide,
  validarCedulaCoincide,
  validarFotoCoincide,
  validarCapacidadGrupo,
  validarAutenticidadUcab,
  validarFechaPlanilla,
];

export const auditarViolaciones = (
  solicitud: Readonly<SolicitudSala>,
  reglas: readonly ReglaValidacion[] = REGLAS_MOSTRADOR
): readonly ViolacionRegla[] =>
  reglas
    .map((regla) => regla(solicitud))
    .filter((v): v is ViolacionRegla => v !== null);

export const auditarSolicitud = (
  solicitud: Readonly<SolicitudSala>,
  reglas: readonly ReglaValidacion[] = REGLAS_MOSTRADOR
): readonly string[] => auditarViolaciones(solicitud, reglas).map((v) => v.protocolo);

export const verificarDiscrepanciaCampos = (
  solicitud: Readonly<SolicitudSala>,
  campoA: CampoInspeccionable,
  campoB: CampoInspeccionable
): ResultadoEscaneo => {
  const par = new Set<CampoInspeccionable>([campoA, campoB]);
  const tiene = (a: CampoInspeccionable, b: CampoInspeccionable): boolean =>
    par.has(a) && par.has(b);

  if (tiene('doc-tipo', 'regla-carnet')) {
    const ok = solicitud.documento.tipo === 'carnet-ucab';
    return ok
      ? { esDiscrepancia: false, titulo: 'DATOS CONCORDANTES', detalle: 'Documento es Carnet UCAB.' }
      : {
          esDiscrepancia: true,
          titulo: '¡DISCREPANCIA DETECTADA!',
          detalle: 'Presentó Cédula de Identidad; se exige Carnet UCAB.',
        };
  }

  if (tiene('doc-vigencia', 'regla-vigencia') || tiene('doc-vigencia', 'cabina-reloj')) {
    const ok = solicitud.documento.anioVencimiento >= ANIO_MINIMO_VIGENTE;
    return ok
      ? {
          esDiscrepancia: false,
          titulo: 'DATOS CONCORDANTES',
          detalle: `Vence en ${solicitud.documento.anioVencimiento} (Vigente).`,
        }
      : {
          esDiscrepancia: true,
          titulo: '¡DISCREPANCIA DETECTADA!',
          detalle: `Carnet vencido en ${solicitud.documento.anioVencimiento} (estamos a fines de 2026).`,
        };
  }

  if (
    tiene('planilla-nombre', 'doc-nombre') ||
    tiene('doc-nombre', 'regla-identidad') ||
    tiene('planilla-nombre', 'regla-identidad')
  ) {
    const ok =
      solicitud.planilla.apellidosNombres.trim().toLowerCase() ===
      solicitud.documento.apellidosNombres.trim().toLowerCase();
    return ok
      ? { esDiscrepancia: false, titulo: 'DATOS CONCORDANTES', detalle: 'Titular coincide.' }
      : {
          esDiscrepancia: true,
          titulo: '¡DISCREPANCIA DETECTADA!',
          detalle: `"${solicitud.planilla.apellidosNombres}" ≠ "${solicitud.documento.apellidosNombres}".`,
        };
  }

  if (tiene('planilla-cedula', 'doc-cedula')) {
    const ok =
      solicitud.planilla.cedulaDeclarada.trim().toLowerCase() ===
      solicitud.documento.cedula.trim().toLowerCase();
    return ok
      ? { esDiscrepancia: false, titulo: 'DATOS CONCORDANTES', detalle: 'Cédulas coinciden.' }
      : {
          esDiscrepancia: true,
          titulo: '¡DISCREPANCIA DETECTADA!',
          detalle: `${solicitud.planilla.cedulaDeclarada} ≠ ${solicitud.documento.cedula}.`,
        };
  }

  if (tiene('doc-foto', 'cabina-rostro') || tiene('doc-foto', 'regla-identidad')) {
    const ok = solicitud.retratoVentanilla.id === solicitud.documento.retratoDocumento.id;
    return ok
      ? { esDiscrepancia: false, titulo: 'DATOS CONCORDANTES', detalle: 'Fotografía coincide.' }
      : {
          esDiscrepancia: true,
          titulo: '¡DISCREPANCIA DETECTADA!',
          detalle: 'La persona frente a la cabina NO coincide con la foto del carnet.',
        };
  }

  if (tiene('planilla-grupo', 'regla-grupo')) {
    const n = solicitud.planilla.cantidadEstudiantes;
    const ok = n >= MIN_ESTUDIANTES_SALA && n <= MAX_ESTUDIANTES_SALA;
    return ok
      ? { esDiscrepancia: false, titulo: 'DATOS CONCORDANTES', detalle: `${n} estudiantes permitido.` }
      : {
          esDiscrepancia: true,
          titulo: '¡DISCREPANCIA DETECTADA!',
          detalle: `Grupo de ${n} fuera del rango permitido (2 a 6).`,
        };
  }

  if (tiene('doc-sello', 'regla-sello')) {
    const ok =
      solicitud.documento.rombosAutenticos &&
      solicitud.documento.rolSede === 'Estudiante - Guayana';
    return ok
      ? {
          esDiscrepancia: false,
          titulo: 'DATOS CONCORDANTES',
          detalle: 'Rombos UCAB y sede Estudiante - Guayana auténticos.',
        }
      : {
          esDiscrepancia: true,
          titulo: '¡DISCREPANCIA DETECTADA!',
          detalle: `Diseño falso o sede adulterada ("${solicitud.documento.rolSede}").`,
        };
  }

  return {
    esDiscrepancia: false,
    titulo: 'SIN RELACIÓN DIRECTA',
    detalle: 'Compara dos campos relacionados (ej. Foto vs Estudiante, o Vence vs Fecha).',
  };
};

export const evaluarDecisionJugador = (
  solicitud: Readonly<SolicitudSala>,
  jugadorAprobo: boolean,
  discrepanciaDetectadaPreviamente = false,
  amonestacionesPrevias = 0
): ResultadoDecision => {
  const erroresDetectados = auditarSolicitud(solicitud);
  const debiaAprobarse = erroresDetectados.length === 0;
  const acierto = debiaAprobarse === jugadorAprobo;

  let textoAmonestacion: string | null = null;
  if (!acierto) {
    const numeroFalta = amonestacionesPrevias + 1;
    const sancionTexto =
      numeroFalta <= 2
        ? `ADVERTENCIA #${numeroFalta} — Sin multa`
        : `FALTA #${numeroFalta} — Multa: -5 monedas`;

    const causa = jugadorAprobo
      ? erroresDetectados[0] ?? 'Solicitud inválida aprobada.'
      : 'Estudiante UCAB con carnet válido fue rechazado.';

    textoAmonestacion = `${causa} [${sancionTexto}]`;
  }

  return {
    solicitudId: solicitud.id,
    debiaAprobarse,
    jugadorAprobo,
    acierto,
    discrepanciaDetectadaPreviamente,
    erroresDetectados,
    textoAmonestacion,
  };
};

export const calcularResumenRonda = (
  resultados: readonly ResultadoDecision[]
): ResumenRonda => {
  const totalCasos = resultados.length;
  const aciertos = resultados.filter((r) => r.acierto).length;
  const errores = totalCasos - aciertos;

  const discrepanciasAuditadas = resultados.filter(
    (r) => r.acierto && r.discrepanciaDetectadaPreviamente
  ).length;

  const multasMonedas = resultados
    .filter((r) => !r.acierto)
    .map((_r, idx): number => (idx >= 2 ? 5 : 0))
    .reduce((acc, multa) => acc + multa, 0);

  const puntajeTotal = resultados
    .map(
      (r): number =>
        (r.acierto ? 100 : 0) + (r.discrepanciaDetectadaPreviamente && r.acierto ? 25 : 0)
    )
    .reduce((acumulado, puntos) => acumulado + puntos, 0);

  const precisionPorcentaje =
    totalCasos === 0 ? 0 : Math.round((aciertos / totalCasos) * 100);

  const pagoBase = aciertos * 10;
  const bonoAuditoria = discrepanciasAuditadas * 5;
  const bonoTurnoPerfecto = totalCasos > 0 && errores === 0 ? 20 : 0;
  const monedasGanadas = Math.max(0, pagoBase + bonoAuditoria + bonoTurnoPerfecto - multasMonedas);

  return {
    totalCasos,
    aciertos,
    errores,
    discrepanciasAuditadas,
    multasMonedas,
    precisionPorcentaje,
    puntajeTotal,
    monedasGanadas,
  };
};

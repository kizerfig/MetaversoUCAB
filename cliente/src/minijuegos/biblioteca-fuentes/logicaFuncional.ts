import { FuenteAcademica, TOTAL_FUENTES_POR_PARTIDA } from './datosFuentes';

// Constantes inmutables para las reglas de puntaje y monedas del minijuego ODS 4
export const PUNTOS_POR_ACIERTO = 20;
export const BONO_RACHA_MINIMA = 3;
export const PUNTOS_BONO_RACHA = 10;
export const MONEDAS_POR_ACIERTO = 8;
export const BONO_MONEDAS_PERFECTO = 12;

// Resultado inmutable de evaluar una sola fuente
export interface ResultadoEvaluacion {
  readonly fuente: FuenteAcademica;
  readonly respuestaUsuario: boolean;
  readonly acierto: boolean;
  readonly puntosBase: number;
}

// Resumen inmutable de toda la partida
export interface ResumenPartidaFuentes {
  readonly totalEvaluadas: number;
  readonly aciertos: number;
  readonly errores: number;
  readonly porcentajeAcierto: number;
  readonly rachaMaxima: number;
  readonly puntajeBase: number;
  readonly bonoRacha: number;
  readonly puntaje: number;
  readonly monedasGanadas: number;
  readonly esPerfecto: boolean;
  readonly calificacion: string;
}

// 1. Evalúa una respuesta sin modificar la fuente original
export function evaluarRespuesta(
  fuente: FuenteAcademica,
  respuestaUsuario: boolean
): ResultadoEvaluacion {
  const acierto = fuente.esConfiable === respuestaUsuario;

  return {
    fuente,
    respuestaUsuario,
    acierto,
    puntosBase: acierto ? PUNTOS_POR_ACIERTO : 0,
  };
}

// 2. Reordena una copia del catálogo para variar las partidas sin mutar el arreglo original
export function seleccionarFuentesParaPartida(
  catalogo: readonly FuenteAcademica[],
  cantidad: number = TOTAL_FUENTES_POR_PARTIDA
): readonly FuenteAcademica[] {
  const copia = catalogo.map((fuente) => ({
    ...fuente,
    pistas: [...fuente.pistas],
  }));

  for (let i = copia.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const temporal = copia[i];
    copia[i] = copia[j];
    copia[j] = temporal;
  }

  return copia.slice(0, Math.min(cantidad, copia.length));
}

// 3. Calcula la racha más larga de aciertos seguidos usando reduce
export function calcularRachaMaxima(resultados: readonly ResultadoEvaluacion[]): number {
  const estadoFinal = resultados.reduce(
    (estado, item) => {
      if (item.acierto) {
        const nuevaActual = estado.actual + 1;
        return {
          actual: nuevaActual,
          maxima: nuevaActual > estado.maxima ? nuevaActual : estado.maxima,
        };
      } else {
        return {
          actual: 0,
          maxima: estado.maxima,
        };
      }
    },
    { actual: 0, maxima: 0 }
  );

  return estadoFinal.maxima;
}

// 4. Calcula monedas ganadas de forma pura según aciertos y si fue partida perfecta
export function calcularMonedas(aciertos: number, esPerfecto: boolean): number {
  const base = aciertos * MONEDAS_POR_ACIERTO;

  if (esPerfecto && aciertos > 0) {
    return base + BONO_MONEDAS_PERFECTO;
  } else {
    return base;
  }
}

// 5. Devuelve la calificación final según el porcentaje de acierto
export function obtenerEtiquetaCalificacion(porcentaje: number): string {
  if (porcentaje === 100) {
    return 'Investigador/a Experto/a UCAB';
  } else if (porcentaje >= 80) {
    return 'Muy buen criterio académico';
  } else if (porcentaje >= 50) {
    return 'En progreso — revisa las pistas';
  } else {
    return 'Sigue practicando para detectar desinformación';
  }
}

// 6. Filtra los resultados para ver todos o únicamente los errores (función pura)
export function filtrarResultados(
  resultados: readonly ResultadoEvaluacion[],
  soloErrores: boolean
): readonly ResultadoEvaluacion[] {
  if (!soloErrores) {
    return [...resultados];
  } else {
    return resultados.filter((item) => !item.acierto);
  }
}

// 7. Función principal: calcula todo el resumen usando map, filter y reduce
export function calcularResumenPartida(
  resultados: readonly ResultadoEvaluacion[]
): ResumenPartidaFuentes {
  const totalEvaluadas = resultados.length;
  const listaAciertos = resultados.filter((item) => item.acierto);
  const listaErrores = resultados.filter((item) => !item.acierto);

  const aciertos = listaAciertos.length;
  const errores = listaErrores.length;

  const puntajeBase = resultados
    .map((item) => item.puntosBase)
    .reduce((suma, puntos) => suma + puntos, 0);

  const rachaMaxima = calcularRachaMaxima(resultados);
  const bonoRacha = rachaMaxima >= BONO_RACHA_MINIMA ? PUNTOS_BONO_RACHA : 0;
  const puntaje = puntajeBase + bonoRacha;

  const porcentajeAcierto =
    totalEvaluadas > 0 ? Math.round((aciertos / totalEvaluadas) * 100) : 0;

  const esPerfecto = totalEvaluadas > 0 && aciertos === totalEvaluadas;
  const monedasGanadas = calcularMonedas(aciertos, esPerfecto);
  const calificacion = obtenerEtiquetaCalificacion(porcentajeAcierto);

  return {
    totalEvaluadas,
    aciertos,
    errores,
    porcentajeAcierto,
    rachaMaxima,
    puntajeBase,
    bonoRacha,
    puntaje,
    monedasGanadas,
    esPerfecto,
    calificacion,
  };
}

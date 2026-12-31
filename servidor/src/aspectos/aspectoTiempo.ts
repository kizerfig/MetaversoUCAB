import {
  Around,
  AroundContext,
  Aspect,
  on,
  PointcutKind,
} from '@aspectjs/core';
import { MedirTiempo } from './anotaciones';

// Lee la etiqueta y el umbral en ms configurados en @MedirTiempo(etiqueta, umbralMs)
function obtenerConfiguracion(contexto: AroundContext<PointcutKind.METHOD>) {
  const anotacion = contexto.annotations(MedirTiempo).find()[0];

  let etiqueta = contexto.target.label;
  let umbralMs = 0;

  if (anotacion) {
    if (typeof anotacion.args[0] === 'string' && anotacion.args[0] !== '') {
      etiqueta = anotacion.args[0];
    }
    if (typeof anotacion.args[1] === 'number' && anotacion.args[1] >= 0) {
      umbralMs = anotacion.args[1];
    }
  }

  return { etiqueta, umbralMs };
}

// Revisa si el resultado es una promesa (para métodos async)
function esPromesa(valor: unknown): valor is Promise<unknown> {
  return valor instanceof Promise;
}

// Muestra el tiempo que tardó la ejecución según el umbral configurado
function mostrarTiempo(etiqueta: string, inicioMs: number, umbralMs: number, conError: boolean) {
  const duracionMs = Date.now() - inicioMs;

  if (conError) {
    console.warn(`[TIEMPO] ${etiqueta} falló después de ${duracionMs} ms`);
  } else if (umbralMs > 0 && duracionMs > umbralMs) {
    console.warn(`[TIEMPO] ${etiqueta} tardó ${duracionMs} ms (superó umbral de ${umbralMs} ms)`);
  } else {
    console.log(`[TIEMPO] ${etiqueta} tardó ${duracionMs} ms`);
  }
}

// Aspecto POA encargado de medir el tiempo de ejecución de los métodos marcados con @MedirTiempo
@Aspect('AspectoTiempo')
export class AspectoTiempo {
  @Around(on.methods.withAnnotations(MedirTiempo))
  medirEjecucion(contexto: AroundContext<PointcutKind.METHOD>): unknown {
    const { etiqueta, umbralMs } = obtenerConfiguracion(contexto);
    const inicioMs = Date.now();

    try {
      const resultado = contexto.joinpoint(...contexto.args);

      // Si el método es async, medimos cuando la promesa termina
      if (esPromesa(resultado)) {
        return resultado
          .then((valor) => {
            mostrarTiempo(etiqueta, inicioMs, umbralMs, false);
            return valor;
          })
          .catch((error: unknown) => {
            mostrarTiempo(etiqueta, inicioMs, umbralMs, true);
            throw error;
          });
      } else {
        mostrarTiempo(etiqueta, inicioMs, umbralMs, false);
        return resultado;
      }
    } catch (error: unknown) {
      mostrarTiempo(etiqueta, inicioMs, umbralMs, true);
      throw error;
    }
  }
}

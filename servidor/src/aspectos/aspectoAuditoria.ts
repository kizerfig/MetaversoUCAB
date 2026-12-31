import {
  Around,
  AroundContext,
  Aspect,
  on,
  PointcutKind,
} from '@aspectjs/core';
import { Auditable } from './anotaciones';

// Busca el nombre de la acción que se pasó en @Auditable('...')
function obtenerAccion(contexto: AroundContext<PointcutKind.METHOD>): string {
  const anotacion = contexto.annotations(Auditable).find()[0];

  if (anotacion && typeof anotacion.args[0] === 'string' && anotacion.args[0] !== '') {
    return anotacion.args[0];
  } else {
    return contexto.target.label;
  }
}

// Revisa si el resultado es una promesa (para métodos async)
function esPromesa(valor: unknown): valor is Promise<unknown> {
  return valor instanceof Promise;
}

// Aspecto POA encargado de registrar auditoría de los métodos marcados con @Auditable
@Aspect('AspectoAuditoria')
export class AspectoAuditoria {
  @Around(on.methods.withAnnotations(Auditable))
  registrarAuditoria(contexto: AroundContext<PointcutKind.METHOD>): unknown {
    const accion = obtenerAccion(contexto);
    const fecha = new Date().toISOString();

    console.log(`[AUDITORIA] [${fecha}] Inicio -> ${accion} (${contexto.target.label})`);

    try {
      const resultado = contexto.joinpoint(...contexto.args);

      // Si el método es async, esperamos a que termine para registrar si salió bien o falló
      if (esPromesa(resultado)) {
        return resultado
          .then((valor) => {
            console.log(`[AUDITORIA] [${new Date().toISOString()}] OK -> ${accion}`);
            return valor;
          })
          .catch((error: unknown) => {
            const mensaje = error instanceof Error ? error.message : String(error);
            console.error(`[AUDITORIA] [${new Date().toISOString()}] ERROR -> ${accion}: ${mensaje}`);
            throw error;
          });
      } else {
        console.log(`[AUDITORIA] [${new Date().toISOString()}] OK -> ${accion}`);
        return resultado;
      }
    } catch (error: unknown) {
      const mensaje = error instanceof Error ? error.message : String(error);
      console.error(`[AUDITORIA] [${new Date().toISOString()}] ERROR -> ${accion}: ${mensaje}`);
      throw error;
    }
  }
}

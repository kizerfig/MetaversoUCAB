/**
 * Control de Concurrencia (Prevención de Condiciones de Carrera).
 * Serializa operaciones críticas por usuario (ej. acreditar monedas o comprar ítems)
 * mediante una cola de Promesas indexada por usuarioId, sin bloquear a otros jugadores.
 */
export class ControlConcurrencia {
  private readonly colasPorUsuario = new Map<string, Promise<unknown>>();

  async ejecutarEnCola<T>(usuarioId: string, tarea: () => Promise<T>): Promise<T> {
    const promesaAnterior = this.colasPorUsuario.get(usuarioId) ?? Promise.resolve();

    const siguientePromesa = promesaAnterior
      .catch(() => undefined)
      .then(() => tarea());

    this.colasPorUsuario.set(usuarioId, siguientePromesa);

    try {
      return await siguientePromesa;
    } finally {
      if (this.colasPorUsuario.get(usuarioId) === siguientePromesa) {
        this.colasPorUsuario.delete(usuarioId);
      }
    }
  }
}

export const controlConcurrencia = new ControlConcurrencia();

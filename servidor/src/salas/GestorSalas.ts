import {
  IdSala,
  LISTA_SALAS_ACTIVAS,
  SALAS_ACTIVAS,
} from '../../../compartido/constantes/salas';
import {
  AccionAvatar,
  ConfiguracionAvatar,
  EstadoJugador,
  Posicion2D,
} from '../../../compartido/tipos/juego';

// Revisa si un texto corresponde a una de las salas activas del campus
export function esSalaValida(salaId: string): salaId is IdSala {
  return (LISTA_SALAS_ACTIVAS as readonly string[]).includes(salaId);
}

// Crea una copia del estado del jugador para que nadie modifique el mapa por fuera
function copiarJugador(jugador: EstadoJugador): EstadoJugador {
  return {
    usuarioId: jugador.usuarioId,
    nombreUsuario: jugador.nombreUsuario,
    salaActual: jugador.salaActual,
    posicion: {
      x: jugador.posicion.x,
      y: jugador.posicion.y,
    },
    accion: jugador.accion,
    emoji: jugador.emoji,
    avatar: {
      colorPiel: jugador.avatar.colorPiel,
      colorRopa: jugador.avatar.colorRopa,
      ropaId: jugador.avatar.ropaId,
      accesorioId: jugador.avatar.accesorioId,
    },
  };
}

// Administra los jugadores conectados manteniendo cada sala completamente aislada
export class GestorSalas {
  private readonly salas: Map<IdSala, Map<string, EstadoJugador>>;
  private readonly salaPorUsuario: Map<string, IdSala>;

  constructor() {
    this.salas = new Map<IdSala, Map<string, EstadoJugador>>();
    this.salaPorUsuario = new Map<string, IdSala>();

    // Inicializamos un mapa vacío para cada sala activa
    for (const salaId of LISTA_SALAS_ACTIVAS) {
      this.salas.set(salaId, new Map<string, EstadoJugador>());
    }
  }

  // 1. Une al jugador a una sala (si ya estaba en otra, lo saca primero)
  unirJugador(jugador: EstadoJugador): { salaAnterior: IdSala | null; jugador: EstadoJugador } {
    const salaAnterior = this.salaPorUsuario.get(jugador.usuarioId) ?? null;

    if (salaAnterior !== null && salaAnterior !== jugador.salaActual) {
      const mapaAnterior = this.salas.get(salaAnterior);
      if (mapaAnterior) {
        mapaAnterior.delete(jugador.usuarioId);
      }
    }

    const mapaSala = this.salas.get(jugador.salaActual);
    const copia = copiarJugador(jugador);

    if (mapaSala) {
      mapaSala.set(copia.usuarioId, copia);
      this.salaPorUsuario.set(copia.usuarioId, copia.salaActual);
    }

    return {
      salaAnterior: salaAnterior !== copia.salaActual ? salaAnterior : null,
      jugador: copiarJugador(copia),
    };
  }

  // 2. Saca al jugador de la sala en la que se encuentre
  salirJugador(usuarioId: string): { salaId: IdSala; jugador: EstadoJugador } | null {
    const salaId = this.salaPorUsuario.get(usuarioId);

    if (!salaId) {
      return null;
    }

    const mapaSala = this.salas.get(salaId);
    const jugador = mapaSala ? mapaSala.get(usuarioId) : undefined;

    if (mapaSala) {
      mapaSala.delete(usuarioId);
    }
    this.salaPorUsuario.delete(usuarioId);

    if (!jugador) {
      return null;
    }

    return { salaId, jugador: copiarJugador(jugador) };
  }

  // 3. Consultas rápidas de sala y jugadores
  obtenerSalaDeUsuario(usuarioId: string): IdSala | null {
    return this.salaPorUsuario.get(usuarioId) ?? null;
  }

  obtenerJugador(usuarioId: string): EstadoJugador | null {
    const salaId = this.salaPorUsuario.get(usuarioId);
    if (!salaId) {
      return null;
    }

    const jugador = this.salas.get(salaId)?.get(usuarioId);
    if (!jugador) {
      return null;
    }

    return copiarJugador(jugador);
  }

  obtenerJugadoresEnSala(salaId: IdSala): readonly EstadoJugador[] {
    const mapaSala = this.salas.get(salaId);
    if (!mapaSala) {
      return [];
    }

    return Array.from(mapaSala.values()).map((jugador) => copiarJugador(jugador));
  }

  // 4. Actualizaciones de estado del jugador dentro de su sala actual
  actualizarPosicion(usuarioId: string, posicion: Posicion2D): EstadoJugador | null {
    const actual = this.obtenerJugador(usuarioId);
    if (!actual) {
      return null;
    }

    const actualizado: EstadoJugador = {
      ...actual,
      posicion: { x: posicion.x, y: posicion.y },
    };

    this.salas.get(actual.salaActual)?.set(usuarioId, actualizado);
    return copiarJugador(actualizado);
  }

  actualizarAvatar(
    usuarioId: string,
    cambios: Partial<ConfiguracionAvatar>
  ): EstadoJugador | null {
    const actual = this.obtenerJugador(usuarioId);
    if (!actual) {
      return null;
    }

    const actualizado: EstadoJugador = {
      ...actual,
      avatar: {
        colorPiel: cambios.colorPiel ?? actual.avatar.colorPiel,
        colorRopa: cambios.colorRopa ?? actual.avatar.colorRopa,
        ropaId: cambios.ropaId ?? actual.avatar.ropaId,
        accesorioId: cambios.accesorioId !== undefined
          ? cambios.accesorioId
          : actual.avatar.accesorioId,
      },
    };

    this.salas.get(actual.salaActual)?.set(usuarioId, actualizado);
    return copiarJugador(actualizado);
  }

  actualizarAccion(usuarioId: string, accion: AccionAvatar): EstadoJugador | null {
    const actual = this.obtenerJugador(usuarioId);
    if (!actual) {
      return null;
    }

    const actualizado: EstadoJugador = {
      ...actual,
      accion,
    };

    this.salas.get(actual.salaActual)?.set(usuarioId, actualizado);
    return copiarJugador(actualizado);
  }

  actualizarEmoji(usuarioId: string, emoji: string | null): EstadoJugador | null {
    const actual = this.obtenerJugador(usuarioId);
    if (!actual) {
      return null;
    }

    const actualizado: EstadoJugador = {
      ...actual,
      emoji,
    };

    this.salas.get(actual.salaActual)?.set(usuarioId, actualizado);
    return copiarJugador(actualizado);
  }

  // 5. Resumen de cuántos jugadores hay en cada sala
  contarJugadoresPorSala(): Record<IdSala, number> {
    return {
      [SALAS_ACTIVAS.BIBLIOTECA_P2]: this.salas.get(SALAS_ACTIVAS.BIBLIOTECA_P2)?.size ?? 0,
      [SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL]:
        this.salas.get(SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL)?.size ?? 0,
    };
  }
}

import { AccionAvatar, ConfiguracionAvatar } from '../../../compartido/tipos/juego';

/**
 * Mapa tipado de eventos del cliente (Programación Orientada a Eventos - Patrón Pub/Sub).
 * Desacopla el lienzo 2D de Phaser 3 de los menús HTML y de la futura capa WebSockets.
 */
export interface EventosCliente {
  'sala:cambiada': { titulo: string; enSalaJugable: boolean };
  'navegar:campus': undefined;
  'jugador:accion': AccionAvatar;
  'jugador:emoji': string;
  'minijuego:control-salas': undefined;
  'monedas:actualizadas': number;
  'avatar:actualizado': ConfiguracionAvatar;
  'sesion:actualizada': { autenticado: boolean; nombreUsuario?: string };
  'menu:abrir-acceso': { vista?: 'inicio' | 'login' | 'registro' };
  'notificacion:mostrar': string;
}

type Manejador<T> = (carga: T) => void;

export class BusEventosTipado<Mapa extends object> {
  private readonly oyentes = new Map<keyof Mapa, Set<Manejador<never>>>();

  suscribir<K extends keyof Mapa>(evento: K, manejador: Manejador<Mapa[K]>): () => void {
    const conjunto = this.oyentes.get(evento) ?? new Set();
    conjunto.add(manejador as Manejador<never>);
    this.oyentes.set(evento, conjunto);

    return () => {
      conjunto.delete(manejador as Manejador<never>);
    };
  }

  emitir<K extends keyof Mapa>(evento: K, carga: Mapa[K]): void {
    const conjunto = this.oyentes.get(evento);
    if (!conjunto) return;
    conjunto.forEach((manejador) => {
      (manejador as Manejador<Mapa[K]>)(carga);
    });
  }
}

export const busEventos = new BusEventosTipado<EventosCliente>();

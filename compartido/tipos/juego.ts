import { IdSala } from '../constantes/salas';

export type AccionAvatar = 'quieto' | 'caminando' | 'bailando' | 'saludando' | 'sentado';

export interface Posicion2D {
  readonly x: number;
  readonly y: number;
}

export interface ConfiguracionAvatar {
  readonly colorPiel: string;
  readonly colorRopa: string;
  readonly ropaId: string;
  readonly accesorioId: string | null;
}

export interface EstadoJugador {
  readonly usuarioId: string;
  readonly nombreUsuario: string;
  readonly salaActual: IdSala;
  readonly posicion: Posicion2D;
  readonly accion: AccionAvatar;
  readonly emoji: string | null;
  readonly avatar: ConfiguracionAvatar;
}

export interface MensajeChat {
  readonly id: string;
  readonly usuarioId: string;
  readonly nombreUsuario: string;
  readonly salaId: IdSala;
  readonly texto: string;
  readonly marcaTiempo: number;
}

export type CategoriaItem = 'ropa' | 'accesorio' | 'objeto_sala' | 'insignia';

export interface ItemInventario {
  readonly id: string;
  readonly nombre: string;
  readonly categoria: CategoriaItem;
  readonly equipado: boolean;
}

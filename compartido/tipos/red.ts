import { IdSala } from '../constantes/salas';

// Estructuras genéricas compartidas para comunicación HTTP y WebSockets

export interface RespuestaApi<T> {
  readonly exito: boolean;
  readonly datos?: T;
  readonly mensaje?: string;
  readonly marcaTiempo: number;
}

export interface PaqueteSocket<T> {
  readonly evento: string;
  readonly salaId: IdSala;
  readonly usuarioId: string;
  readonly marcaTiempo: number;
  readonly carga: T;
}

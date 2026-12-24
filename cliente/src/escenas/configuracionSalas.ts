import { IdSala, SALAS_ACTIVAS } from '../../../compartido/constantes/salas';

/**
 * Configuración declarativa de salas 2D.
 * Cuando Daniela termine los mapas definitivos (PNG o JSON de Tiled),
 * solo tendrá que conectar sus recursos y coordenadas en este archivo.
 */

export interface ObstaculoSala {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly etiqueta: string;
  readonly color: number;
}

export type TipoAccionZona =
  | 'salir-campus'
  | 'minijuego-control-salas'
  | 'minijuego-fuentes'
  | 'minijuego-kits'
  | 'recoger-objeto';

export interface ZonaInteractivaSala {
  readonly id: string;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly etiqueta: string;
  readonly color: number;
  readonly accion: TipoAccionZona;
  readonly codigoItem?: string;
}

export interface ConfiguracionSala2D {
  readonly id: IdSala;
  readonly titulo: string;
  readonly subtitulo: string;
  readonly colorPiso: number;
  readonly colorPared: number;
  readonly limiteSuperiorPisoY: number;
  readonly puntoAparicion: { readonly x: number; readonly y: number };
  readonly obstaculos: readonly ObstaculoSala[];
  readonly zonas: readonly ZonaInteractivaSala[];
}

export const CONFIGURACION_SALAS: Readonly<Record<IdSala, ConfiguracionSala2D>> = {
  [SALAS_ACTIVAS.BIBLIOTECA_P2]: {
    id: SALAS_ACTIVAS.BIBLIOTECA_P2,
    titulo: '📚 Biblioteca UCAB — Piso 2',
    subtitulo: 'Haz clic en el suelo para moverte · Pisa las zonas brillantes para interactuar',
    colorPiso: 0xe2e8f0,
    colorPared: 0x1e3a8a,
    limiteSuperiorPisoY: 165,
    puntoAparicion: { x: 640, y: 590 },
    obstaculos: [
      {
        x: 640,
        y: 230,
        ancho: 260,
        alto: 66,
        etiqueta: 'Mostrador de Solicitud de Salas',
        color: 0x78350f,
      },
      {
        x: 240,
        y: 340,
        ancho: 200,
        alto: 70,
        etiqueta: 'Estantería de Libros A',
        color: 0x92400e,
      },
      {
        x: 1030,
        y: 340,
        ancho: 200,
        alto: 70,
        etiqueta: 'Estantería de Libros B',
        color: 0x92400e,
      },
      {
        x: 340,
        y: 510,
        ancho: 170,
        alto: 64,
        etiqueta: 'Mesa de Estudio Grupal 1',
        color: 0x475569,
      },
      {
        x: 940,
        y: 510,
        ancho: 170,
        alto: 64,
        etiqueta: 'Mesa de Estudio Grupal 2',
        color: 0x475569,
      },
    ],
    zonas: [
      {
        id: 'zona-mostrador-salas',
        x: 640,
        y: 310,
        ancho: 170,
        alto: 58,
        etiqueta: '🪪 ¡Carnet, Por Favor!\n(Pisa aquí para jugar)',
        color: 0xeab308,
        accion: 'minijuego-control-salas',
      },
      {
        id: 'zona-minijuego-fuentes',
        x: 240,
        y: 420,
        ancho: 165,
        alto: 54,
        etiqueta: '📖 Minijuego Fuentes ODS 4\n(Módulo de Bárbara)',
        color: 0x38bdf8,
        accion: 'minijuego-fuentes',
      },
      {
        id: 'zona-carnet-dorado',
        x: 1030,
        y: 425,
        ancho: 135,
        alto: 50,
        etiqueta: '✨ Objeto: Carnet Dorado',
        color: 0xa855f7,
        accion: 'recoger-objeto',
        codigoItem: 'carnet-dorado',
      },
      {
        id: 'zona-salida-biblioteca',
        x: 640,
        y: 668,
        ancho: 180,
        alto: 48,
        etiqueta: '🚪 Salir al Mapa UCAB',
        color: 0x22c55e,
        accion: 'salir-campus',
      },
    ],
  },

  [SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL]: {
    id: SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
    titulo: '🤝 Desarrollo Estudiantil UCAB',
    subtitulo: 'Espacio de bienestar, becas y voluntariado universitario',
    colorPiso: 0xfef3c7,
    colorPared: 0x0f766e,
    limiteSuperiorPisoY: 165,
    puntoAparicion: { x: 640, y: 590 },
    obstaculos: [
      {
        x: 640,
        y: 235,
        ancho: 280,
        alto: 64,
        etiqueta: 'Coordinación de Voluntariado',
        color: 0x115e59,
      },
      {
        x: 280,
        y: 420,
        ancho: 190,
        alto: 70,
        etiqueta: 'Sofás de Descanso Estudiantil',
        color: 0x0284c7,
      },
      {
        x: 990,
        y: 420,
        ancho: 190,
        alto: 70,
        etiqueta: 'Mesas de Asesoría y Becas',
        color: 0x334155,
      },
    ],
    zonas: [
      {
        id: 'zona-minijuego-kits',
        x: 640,
        y: 315,
        ancho: 185,
        alto: 58,
        etiqueta: '📦 Minijuego Kits Solidarios\n(Módulo de Nataly)',
        color: 0xf97316,
        accion: 'minijuego-kits',
      },
      {
        id: 'zona-pin-voluntariado',
        x: 280,
        y: 510,
        ancho: 150,
        alto: 50,
        etiqueta: '✨ Objeto: Pin Voluntariado',
        color: 0xa855f7,
        accion: 'recoger-objeto',
        codigoItem: 'pin-voluntariado',
      },
      {
        id: 'zona-salida-desarrollo',
        x: 640,
        y: 668,
        ancho: 180,
        alto: 48,
        etiqueta: '🚪 Salir al Mapa UCAB',
        color: 0x22c55e,
        accion: 'salir-campus',
      },
    ],
  },
};

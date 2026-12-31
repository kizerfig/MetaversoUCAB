import { IdSala, SALAS_ACTIVAS } from '../../../compartido/constantes/salas';

export type TipoNPC = 'guia' | 'reactivo';

export interface PuntoPatrulla {
  readonly x: number;
  readonly y: number;
}

export interface AreaMovimientoNPC {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export type AccionDialogoNPC =
  | { readonly tipo: 'minijuego-control-salas'; readonly etiqueta: string }
  | { readonly tipo: 'minijuego-fuentes'; readonly etiqueta: string }
  | { readonly tipo: 'minijuego-kits'; readonly etiqueta: string };

export interface ConfiguracionNPC {
  readonly id: string;
  readonly salaId: IdSala;
  readonly nombre: string;
  readonly cargo: string;
  readonly tipo: TipoNPC;
  readonly clavePhaserWalk: string;
  readonly rutaWalkPng: string;
  readonly rutaTrainerPng: string;
  readonly x: number;
  readonly y: number;
  readonly colorInsignia: number;
  /** Algunos sheets (ej. walk_bianca, walk_encina) tienen las filas izquierda/derecha intercambiadas. */
  readonly invertirHorizontal?: boolean;
  readonly dialogoGuia?: readonly string[];
  readonly acciones?: readonly AccionDialogoNPC[];
  readonly frasesReactivas?: readonly string[];
  readonly rutaPatrulla?: readonly PuntoPatrulla[];
  /** Si es true, camina libremente por toda la sala rodeando muebles y paredes. */
  readonly pasearTodaLaSala?: boolean;
  /** Área libre opcional (si no usa pasearTodaLaSala). */
  readonly areaMovimiento?: AreaMovimientoNPC;
}

/**
 * Catálogo declarativo de los 4 NPCs vivos del Metaverso UCAB Guayana.
 * Reutiliza el pack oficial de sprites Pokémon BW ya disponible en /recursos/sprites/.
 */
export const CATALOGO_NPCS: readonly ConfiguracionNPC[] = [
  // =========================================================================
  // BIBLIOTECA (PISO 2)
  // =========================================================================
  {
    id: 'npc-lic-carmen',
    salaId: SALAS_ACTIVAS.BIBLIOTECA_P2,
    nombre: 'Lic. Carmen',
    cargo: 'Guía de Biblioteca · Piso 2',
    tipo: 'guia',
    clavePhaserWalk: 'poke_walk_encina',
    rutaWalkPng: '/recursos/sprites/walk_encina.png',
    rutaTrainerPng: '/recursos/sprites/trainer_bibliotecaria.png',
    x: 470,
    y: 285,
    colorInsignia: 0xfacc15,
    invertirHorizontal: true,
    dialogoGuia: [
      '¡Hola, ucabista! Bienvenido a la Biblioteca (Piso 2). Aquí cuidamos el acceso a las salas de estudio y la calidad de la investigación.',
      'Puedes probar el mostrador "¡Carnet, Por Favor!" (ODS 4 y ODS 16) o practicar con "Detector de Fuentes Académicas" (ODS 4) para ganar monedas.',
    ],
    acciones: [
      { tipo: 'minijuego-control-salas', etiqueta: '🪪 Jugar ¡Carnet, Por Favor!' },
      { tipo: 'minijuego-fuentes', etiqueta: '📖 Detector de Fuentes (ODS 4)' },
    ],
  },
  {
    id: 'npc-estudiante-tesista',
    salaId: SALAS_ACTIVAS.BIBLIOTECA_P2,
    nombre: 'Estudiante Tesista',
    cargo: 'Tesista de Ingeniería',
    tipo: 'reactivo',
    clavePhaserWalk: 'poke_walk_n',
    rutaWalkPng: '/recursos/sprites/walk_n.png',
    rutaTrainerPng: '/recursos/sprites/trainer_tesista_m.png',
    x: 820,
    y: 415,
    colorInsignia: 0x38bdf8,
    frasesReactivas: [
      '¿Alguien vio mi cita en formato APA?',
      'Ojalá me aprueben la sala grupal hoy...',
      'Si el carnet está vencido, no lo dejan pasar.',
      'Revisa bien las fuentes antes de entregar la tesis.',
      'Dicen que hay un Carnet Dorado por las estanterías.',
    ],
    pasearTodaLaSala: true,
  },

  // =========================================================================
  // DESARROLLO ESTUDIANTIL
  // =========================================================================
  {
    id: 'npc-prof-andres',
    salaId: SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
    nombre: 'Prof. Andrés',
    cargo: 'Coordinador · Desarrollo Estudiantil',
    tipo: 'guia',
    clavePhaserWalk: 'poke_walk_cheren',
    rutaWalkPng: '/recursos/sprites/walk_cheren.png',
    rutaTrainerPng: '/recursos/sprites/trainer_profesor.png',
    x: 460,
    y: 295,
    colorInsignia: 0xfacc15,
    dialogoGuia: [
      '¡Qué bueno verte por Desarrollo Estudiantil! Aquí impulsamos el bienestar, las becas y el voluntariado en Guayana.',
      'En "Kits Solidarios UCAB" (ODS 3 y ODS 10) podrás organizar insumos comunitarios para apoyar a quienes más lo necesitan.',
    ],
    acciones: [
      { tipo: 'minijuego-kits', etiqueta: '📦 Jugar Kits Solidarios (ODS 3/10)' },
    ],
  },
  {
    id: 'npc-delegada-estudiantil',
    salaId: SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
    nombre: 'Delegada Estudiantil',
    cargo: 'Voluntariado UCAB Guayana',
    tipo: 'reactivo',
    clavePhaserWalk: 'poke_walk_bianca',
    rutaWalkPng: '/recursos/sprites/walk_bianca.png',
    rutaTrainerPng: '/recursos/sprites/trainer_guia_f.png',
    x: 820,
    y: 395,
    colorInsignia: 0x4ade80,
    invertirHorizontal: true,
    frasesReactivas: [
      '¡Súmate a la jornada de kits solidarios!',
      'Recuerda recoger el Pin de Voluntariado por los sofás.',
      'Entre todos hacemos un campus más inclusivo.',
      '¿Necesitas info de becas o bienestar? Pregunta al Prof. Andrés.',
      '¡Gracias por apoyar los ODS en la UCAB!',
    ],
    pasearTodaLaSala: true,
  },
];

export function obtenerNPCsPorSala(salaId: IdSala): readonly ConfiguracionNPC[] {
  return CATALOGO_NPCS.filter((npc) => npc.salaId === salaId);
}

// Identificadores oficiales de las 2 salas activas del Metaverso UCAB Guayana

export const SALAS_ACTIVAS = {
  BIBLIOTECA_P2: 'biblioteca-p2',
  DESARROLLO_ESTUDIANTIL: 'desarrollo-estudiantil',
} as const;

export type IdSala = (typeof SALAS_ACTIVAS)[keyof typeof SALAS_ACTIVAS];

export const LISTA_SALAS_ACTIVAS: readonly IdSala[] = [
  SALAS_ACTIVAS.BIBLIOTECA_P2,
  SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
];

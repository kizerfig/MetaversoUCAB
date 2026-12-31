export type GeneroSpritePokemon = 'hombre' | 'mujer';

export interface PersonajePokemonCatalogo {
  readonly ropaId: string;
  readonly nombre: string;
  readonly genero: GeneroSpritePokemon;
  readonly clavePhaserWalk: string;
  readonly rutaWalkPng: string;
  readonly rutaTrainerPng: string;
}

export const CATALOGO_PERSONAJES_POKEMON: readonly PersonajePokemonCatalogo[] = [
  {
    ropaId: 'chico-hilbert',
    nombre: 'Hilbert',
    genero: 'hombre',
    clavePhaserWalk: 'poke_walk_hilbert',
    rutaWalkPng: '/recursos/sprites/walk_hilbert.png',
    rutaTrainerPng: '/recursos/sprites/trainer_hilbert.png',
  },
  {
    ropaId: 'chico-cheren',
    nombre: 'Cheren',
    genero: 'hombre',
    clavePhaserWalk: 'poke_walk_cheren',
    rutaWalkPng: '/recursos/sprites/walk_cheren.png',
    rutaTrainerPng: '/recursos/sprites/trainer_cheren.png',
  },
  {
    ropaId: 'chico-n',
    nombre: 'N',
    genero: 'hombre',
    clavePhaserWalk: 'poke_walk_n',
    rutaWalkPng: '/recursos/sprites/walk_n.png',
    rutaTrainerPng: '/recursos/sprites/trainer_n.png',
  },
  {
    ropaId: 'chica-hilda',
    nombre: 'Hilda',
    genero: 'mujer',
    clavePhaserWalk: 'poke_walk_hilda',
    rutaWalkPng: '/recursos/sprites/walk_hilda.png',
    rutaTrainerPng: '/recursos/sprites/trainer_hilda.png',
  },
  {
    ropaId: 'chica-bianca',
    nombre: 'Bel',
    genero: 'mujer',
    clavePhaserWalk: 'poke_walk_bianca',
    rutaWalkPng: '/recursos/sprites/walk_bianca.png',
    rutaTrainerPng: '/recursos/sprites/trainer_bianca.png',
  },
  {
    ropaId: 'chica-encina',
    nombre: 'Encina',
    genero: 'mujer',
    clavePhaserWalk: 'poke_walk_encina',
    rutaWalkPng: '/recursos/sprites/walk_encina.png',
    rutaTrainerPng: '/recursos/sprites/trainer_profesora.png',
  },
];

export function resolverPersonajePokemon(ropaId?: string | null): PersonajePokemonCatalogo {
  if (!ropaId) return CATALOGO_PERSONAJES_POKEMON[0];
  const exacto = CATALOGO_PERSONAJES_POKEMON.find((p) => p.ropaId === ropaId);
  if (exacto) return exacto;
  if (ropaId.startsWith('chica')) {
    return CATALOGO_PERSONAJES_POKEMON.find((p) => p.ropaId === 'chica-hilda')!;
  }
  return CATALOGO_PERSONAJES_POKEMON[0];
}

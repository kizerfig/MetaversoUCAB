import {
  CATALOGO_PERSONAJES_POKEMON,
  PersonajePokemonCatalogo,
} from './catalogoSpritesPokemon';

export interface OpcionColorAvatar {
  readonly hex: string;
  readonly nombre: string;
}

// Reglas oficiales de personalización del jugador (Crear Cuenta y Editar Avatar):
// - Solo 2 personajes base: Hombre (Hilbert) y Mujer (Hilda).
// - 2 tonos de piel: Blanco y Moreno.
// - 3 colores de ropa: Morado, Verde y Blanco.

export const TONOS_PIEL_OFICIALES: readonly OpcionColorAvatar[] = [
  { hex: '#f1c27d', nombre: 'Blanco' },
  { hex: '#8d5524', nombre: 'Moreno' },
];

export const COLORES_ROPA_OFICIALES: readonly OpcionColorAvatar[] = [
  { hex: '#7c3aed', nombre: 'Morado' },
  { hex: '#159960', nombre: 'Verde' },
  { hex: '#f8fafc', nombre: 'Blanco' },
];

export const IDS_PROTAGONISTAS_JUGABLES = new Set(['chico-hilbert', 'chica-hilda']);

export function obtenerProtagonistasJugables(): readonly PersonajePokemonCatalogo[] {
  return CATALOGO_PERSONAJES_POKEMON.filter((p) => IDS_PROTAGONISTAS_JUGABLES.has(p.ropaId));
}

export function resolverProtagonistaPorId(ropaId?: string | null): PersonajePokemonCatalogo {
  if (ropaId && ropaId.startsWith('chica')) {
    return CATALOGO_PERSONAJES_POKEMON.find((p) => p.ropaId === 'chica-hilda')!;
  }
  return CATALOGO_PERSONAJES_POKEMON.find((p) => p.ropaId === 'chico-hilbert')!;
}

export function normalizarColorPiel(hex?: string | null): string {
  const limpio = (hex ?? '').trim().toLowerCase();
  if (limpio === '#8d5524') return '#8d5524';
  return '#f1c27d';
}

export function normalizarColorRopa(hex?: string | null): string {
  const limpio = (hex ?? '').trim().toLowerCase();
  if (limpio === '#159960') return '#159960';
  if (limpio === '#f8fafc') return '#f8fafc';
  return '#7c3aed';
}

type RGB = readonly [number, number, number];

function hexARgb(hex: string): RGB {
  const limpio = hex.replace('#', '');
  return [
    parseInt(limpio.slice(0, 2), 16),
    parseInt(limpio.slice(2, 4), 16),
    parseInt(limpio.slice(4, 6), 16),
  ];
}

function colorCercano(r: number, g: number, b: number, objetivo: RGB, tol = 14): boolean {
  return (
    Math.abs(r - objetivo[0]) <= tol &&
    Math.abs(g - objetivo[1]) <= tol &&
    Math.abs(b - objetivo[2]) <= tol
  );
}

interface TernaRopa {
  readonly luz: RGB;
  readonly medio: RGB;
  readonly sombra: RGB;
}

const PALETA_ROPA_DESTINO: Readonly<Record<string, TernaRopa>> = {
  '#7c3aed': {
    luz: hexARgb('#b794f4'),
    medio: hexARgb('#7c3aed'),
    sombra: hexARgb('#4c1d95'),
  },
  '#159960': {
    luz: hexARgb('#4ade80'),
    medio: hexARgb('#159960'),
    sombra: hexARgb('#0d5c3a'),
  },
  '#f8fafc': {
    luz: hexARgb('#ffffff'),
    medio: hexARgb('#e2e8f0'),
    sombra: hexARgb('#94a3b8'),
  },
};

// Paletas originales extraídas de los PNGs de Pokémon BW (walk y trainer)
const PIEL_ORIGINAL: ReadonlyArray<{ readonly orig: RGB; readonly moreno: RGB }> = [
  { orig: hexARgb('#f8d0b8'), moreno: hexARgb('#b8784c') },
  { orig: hexARgb('#d8a078'), moreno: hexARgb('#925934') },
  { orig: hexARgb('#d09870'), moreno: hexARgb('#8c5330') },
  { orig: hexARgb('#b08058'), moreno: hexARgb('#724124') },
  { orig: hexARgb('#a88070'), moreno: hexARgb('#6c3e26') },
];

const ROPA_HILBERT_ORIGINAL: ReadonlyArray<{ readonly orig: RGB; readonly nivel: keyof TernaRopa }> = [
  // walk_hilbert.png (chaqueta azul)
  { orig: hexARgb('#70a0e0'), nivel: 'luz' },
  { orig: hexARgb('#4078c0'), nivel: 'medio' },
  { orig: hexARgb('#385098'), nivel: 'sombra' },
  // trainer_hilbert.png (chaqueta azul)
  { orig: hexARgb('#7098d8'), nivel: 'luz' },
  { orig: hexARgb('#487098'), nivel: 'medio' },
  { orig: hexARgb('#285890'), nivel: 'sombra' },
];

const ROPA_HILDA_ORIGINAL: ReadonlyArray<{ readonly orig: RGB; readonly nivel: keyof TernaRopa }> = [
  // walk_hilda.png (bolso, detalles y visera rosada)
  { orig: hexARgb('#e85898'), nivel: 'luz' },
  { orig: hexARgb('#c05080'), nivel: 'medio' },
  { orig: hexARgb('#804060'), nivel: 'sombra' },
  // trainer_hilda.png (gorra y bolso rosados)
  { orig: hexARgb('#c04868'), nivel: 'medio' },
  { orig: hexARgb('#803048'), nivel: 'sombra' },
];

/**
 * Recolorea en vivo un sprite (walk_* o trainer_*) de Hilbert o Hilda
 * cambiando exactamente su tono de piel (Blanco / Moreno) y ropa (Morado / Verde / Blanco).
 */
export function dibujarSpriteRecoloreadoEnCanvas(
  imagen: HTMLImageElement,
  ropaId: string,
  colorPiel: string,
  colorRopa: string
): HTMLCanvasElement {
  const ancho = imagen.naturalWidth || imagen.width;
  const alto = imagen.naturalHeight || imagen.height;
  const canvas = document.createElement('canvas');
  canvas.width = ancho;
  canvas.height = alto;

  const ctx = canvas.getContext('2d');
  if (!ctx || ancho === 0 || alto === 0) return canvas;

  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(imagen, 0, 0);

  const imgData = ctx.getImageData(0, 0, ancho, alto);
  const d = imgData.data;

  const esMoreno = normalizarColorPiel(colorPiel) === '#8d5524';
  const ropaKey = normalizarColorRopa(colorRopa);
  const paletaRopa = PALETA_ROPA_DESTINO[ropaKey] ?? PALETA_ROPA_DESTINO['#7c3aed'];
  const esMujer = resolverProtagonistaPorId(ropaId).genero === 'mujer';
  const mapaRopa = esMujer ? ROPA_HILDA_ORIGINAL : ROPA_HILBERT_ORIGINAL;

  for (let i = 0; i < d.length; i += 4) {
    if (d[i + 3] < 20) continue;
    const r = d[i];
    const g = d[i + 1];
    const b = d[i + 2];

    let reemplazado = false;

    if (esMoreno) {
      for (const p of PIEL_ORIGINAL) {
        if (colorCercano(r, g, b, p.orig, 12)) {
          d[i] = p.moreno[0];
          d[i + 1] = p.moreno[1];
          d[i + 2] = p.moreno[2];
          reemplazado = true;
          break;
        }
      }
    }

    if (!reemplazado) {
      for (const entry of mapaRopa) {
        if (colorCercano(r, g, b, entry.orig, 14)) {
          const nuevo = paletaRopa[entry.nivel];
          d[i] = nuevo[0];
          d[i + 1] = nuevo[1];
          d[i + 2] = nuevo[2];
          break;
        }
      }
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return canvas;
}

const cacheImagenesBase = new Map<string, Promise<HTMLImageElement>>();
const cacheDataUrlRecoloreado = new Map<string, string>();

function cargarImagenBase(ruta: string): Promise<HTMLImageElement> {
  const existente = cacheImagenesBase.get(ruta);
  if (existente) return existente;

  const promesa = new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = ruta;
  });
  cacheImagenesBase.set(ruta, promesa);
  return promesa;
}

/**
 * Obtiene un Data URL PNG recoloreado (con caché) para usar en cualquier <img> o background-image.
 */
export async function obtenerSpriteRecoloreadoDataUrl(
  rutaBase: string,
  ropaId: string,
  colorPiel: string,
  colorRopa: string
): Promise<string> {
  const clave = `${rutaBase}|${ropaId}|${normalizarColorPiel(colorPiel)}|${normalizarColorRopa(colorRopa)}`;
  const cacheado = cacheDataUrlRecoloreado.get(clave);
  if (cacheado) return cacheado;

  const img = await cargarImagenBase(rutaBase);
  const canvas = dibujarSpriteRecoloreadoEnCanvas(img, ropaId, colorPiel, colorRopa);
  const dataUrl = canvas.toDataURL('image/png');
  cacheDataUrlRecoloreado.set(clave, dataUrl);
  return dataUrl;
}

/**
 * Devuelve la clave de textura única para registrar en Phaser 3.
 */
export function obtenerClaveTexturaJugador(
  ropaId: string,
  colorPiel: string,
  colorRopa: string
): string {
  const p = resolverProtagonistaPorId(ropaId).ropaId;
  const piel = normalizarColorPiel(colorPiel).replace('#', '');
  const ropa = normalizarColorRopa(colorRopa).replace('#', '');
  return `av_${p}_${piel}_${ropa}`;
}

import { PuntoPatrulla } from './catalogoNPCs';

export interface ObstaculoRectangulo {
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
}

export interface LimitesNavegacionSala {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly obstaculos: readonly ObstaculoRectangulo[];
}

const TAMANO_CELDA = 32;
const COLUMNAS = 40; // 40 * 32 = 1280
const FILAS = 23; // 23 * 32 = 736 (cubre 720px)
const MARGEN_X = 26;
const MARGEN_Y = 22;

function claveCelda(col: number, fila: number): number {
  return fila * COLUMNAS + col;
}

function dentroDeRectangulo(
  x: number,
  y: number,
  rect: ObstaculoRectangulo,
  margenX: number,
  margenY: number
): boolean {
  return (
    x >= rect.x - rect.ancho / 2 - margenX &&
    x <= rect.x + rect.ancho / 2 + margenX &&
    y >= rect.y - rect.alto / 2 - margenY &&
    y <= rect.y + rect.alto / 2 + margenY
  );
}

/**
 * Comprueba si un punto del mapa es caminable sin invadir paredes ni muebles.
 */
export function estaPuntoLibre(
  x: number,
  y: number,
  limites: LimitesNavegacionSala
): boolean {
  if (x < limites.minX || x > limites.maxX || y < limites.minY || y > limites.maxY) {
    return false;
  }
  return !limites.obstaculos.some((obs) =>
    dentroDeRectangulo(x, y, obs, MARGEN_X, MARGEN_Y)
  );
}

function celdaACoordenadas(col: number, fila: number): PuntoPatrulla {
  return {
    x: col * TAMANO_CELDA + TAMANO_CELDA / 2,
    y: fila * TAMANO_CELDA + TAMANO_CELDA / 2,
  };
}

function coordenadasACelda(x: number, y: number): { col: number; fila: number } {
  return {
    col: Math.max(0, Math.min(COLUMNAS - 1, Math.floor(x / TAMANO_CELDA))),
    fila: Math.max(0, Math.min(FILAS - 1, Math.floor(y / TAMANO_CELDA))),
  };
}

/**
 * Busca la celda libre más cercana si el punto inicial/final cae al borde de un mueble.
 */
function encontrarCeldaLibreCercana(
  colInicial: number,
  filaInicial: number,
  esLibre: (c: number, f: number) => boolean
): { col: number; fila: number } | null {
  if (esLibre(colInicial, filaInicial)) {
    return { col: colInicial, fila: filaInicial };
  }

  for (let radio = 1; radio <= 5; radio++) {
    for (let dc = -radio; dc <= radio; dc++) {
      for (let df = -radio; df <= radio; df++) {
        const c = colInicial + dc;
        const f = filaInicial + df;
        if (c >= 0 && c < COLUMNAS && f >= 0 && f < FILAS && esLibre(c, f)) {
          return { col: c, fila: f };
        }
      }
    }
  }
  return null;
}

/**
 * Calcula una ruta válida (BFS en grilla 32x32) rodeando todos los obstáculos de la sala.
 * Permite movimientos en 8 direcciones sin cortar esquinas de muebles.
 */
export function calcularRutaEnSala(
  origen: PuntoPatrulla,
  destino: PuntoPatrulla,
  limites: LimitesNavegacionSala
): readonly PuntoPatrulla[] {
  const esLibre = (c: number, f: number): boolean => {
    const p = celdaACoordenadas(c, f);
    return estaPuntoLibre(p.x, p.y, limites);
  };

  const inicioRaw = coordenadasACelda(origen.x, origen.y);
  const finRaw = coordenadasACelda(destino.x, destino.y);
  const inicio = encontrarCeldaLibreCercana(inicioRaw.col, inicioRaw.fila, esLibre);
  const fin = encontrarCeldaLibreCercana(finRaw.col, finRaw.fila, esLibre);

  if (!inicio || !fin) return [];
  if (inicio.col === fin.col && inicio.fila === fin.fila) return [];

  const cola: Array<{ col: number; fila: number }> = [inicio];
  const visitado = new Set<number>([claveCelda(inicio.col, inicio.fila)]);
  const padre = new Map<number, number>();

  const direcciones = [
    { dc: 1, df: 0 },
    { dc: -1, df: 0 },
    { dc: 0, df: 1 },
    { dc: 0, df: -1 },
    { dc: 1, df: 1 },
    { dc: 1, df: -1 },
    { dc: -1, df: 1 },
    { dc: -1, df: -1 },
  ];

  const claveFin = claveCelda(fin.col, fin.fila);
  let encontrado = false;

  while (cola.length > 0) {
    const actual = cola.shift()!;
    const kActual = claveCelda(actual.col, actual.fila);
    if (kActual === claveFin) {
      encontrado = true;
      break;
    }

    for (const dir of direcciones) {
      const nc = actual.col + dir.dc;
      const nf = actual.fila + dir.df;
      if (nc < 0 || nc >= COLUMNAS || nf < 0 || nf >= FILAS) continue;

      const kn = claveCelda(nc, nf);
      if (visitado.has(kn)) continue;
      if (!esLibre(nc, nf)) continue;

      // En diagonal, evita rozar esquinas de obstáculos
      if (dir.dc !== 0 && dir.df !== 0) {
        if (!esLibre(actual.col + dir.dc, actual.fila) || !esLibre(actual.col, actual.fila + dir.df)) {
          continue;
        }
      }

      visitado.add(kn);
      padre.set(kn, kActual);
      cola.push({ col: nc, fila: nf });
    }
  }

  if (!encontrado) return [];

  // Reconstruir camino desde el destino hasta el origen
  const camino: PuntoPatrulla[] = [];
  let cursor = claveFin;
  const claveInicio = claveCelda(inicio.col, inicio.fila);

  while (cursor !== claveInicio) {
    const c = cursor % COLUMNAS;
    const f = Math.floor(cursor / COLUMNAS);
    camino.push(celdaACoordenadas(c, f));
    const prev = padre.get(cursor);
    if (prev === undefined) break;
    cursor = prev;
  }

  camino.reverse();

  // Simplificación ligera: conserva solo los puntos donde cambia la dirección
  if (camino.length <= 2) return camino;

  const simplificado: PuntoPatrulla[] = [];
  for (let i = 0; i < camino.length; i++) {
    if (i === 0 || i === camino.length - 1) {
      simplificado.push(camino[i]);
      continue;
    }
    const prev = camino[i - 1];
    const curr = camino[i];
    const next = camino[i + 1];
    const dir1x = Math.sign(curr.x - prev.x);
    const dir1y = Math.sign(curr.y - prev.y);
    const dir2x = Math.sign(next.x - curr.x);
    const dir2y = Math.sign(next.y - curr.y);
    if (dir1x !== dir2x || dir1y !== dir2y) {
      simplificado.push(curr);
    }
  }

  return simplificado;
}

/**
 * Elige un destino caminable aleatorio en toda la sala y calcula la ruta hasta él.
 */
export function generarPaseoAleatorioEnSala(
  origen: PuntoPatrulla,
  limites: LimitesNavegacionSala,
  distanciaMinima = 110
): readonly PuntoPatrulla[] {
  for (let intento = 0; intento < 24; intento++) {
    const x =
      limites.minX + Math.floor(Math.random() * Math.max(1, limites.maxX - limites.minX));
    const y =
      limites.minY + Math.floor(Math.random() * Math.max(1, limites.maxY - limites.minY));

    if (!estaPuntoLibre(x, y, limites)) continue;
    if (Math.hypot(x - origen.x, y - origen.y) < distanciaMinima) continue;

    const ruta = calcularRutaEnSala(origen, { x, y }, limites);
    if (ruta.length > 0) return ruta;
  }

  return [];
}

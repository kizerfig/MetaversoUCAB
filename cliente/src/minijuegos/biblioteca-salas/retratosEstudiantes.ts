import { PerfilPixelEstudiante } from './datosSolicitudes';

/**
 * Motor Gráfico 2D Estilo Pokémon (GBA / NDS Gen 4-5):
 * 1) Chibis Overworld "cuchis" (matriz pixel-art artesanal 18x24 con cabeza redonda grande,
 *    ojitos bajos expresivos, mejillas, peinados esponjosos y ciclo de caminata de 4 cuadros).
 * 2) Trainer Sprites de cuerpo 3/4 para la cabina (96x112 rasterizado con cuantización de
 *    contorno pixel-art nítido de 1px #181420, poses de entrenador Pokémon, chaquetas, morrales,
 *    ojos anime detallados y respiración animada).
 */

const CONTORNO_HEX = '#181420';
const CONTORNO_RGB = [24, 20, 32] as const;

function px(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string
): void {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function oscurecerHex(hex: string, factor = 0.74): string {
  const limpio = hex.replace('#', '');
  const num = Number.parseInt(limpio, 16);
  if (Number.isNaN(num)) return '#1e293b';
  const r = Math.max(0, Math.min(255, Math.round(((num >> 16) & 255) * factor)));
  const g = Math.max(0, Math.min(255, Math.round(((num >> 8) & 255) * factor)));
  const b = Math.max(0, Math.min(255, Math.round((num & 255) * factor)));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

function aclararHex(hex: string, factor = 1.25): string {
  const limpio = hex.replace('#', '');
  const num = Number.parseInt(limpio, 16);
  if (Number.isNaN(num)) return '#94a3b8';
  const r = Math.min(255, Math.round(((num >> 16) & 255) * factor + 18));
  const g = Math.min(255, Math.round(((num >> 8) & 255) * factor + 18));
  const b = Math.min(255, Math.round((num & 255) * factor + 18));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

/**
 * Cuantiza el canal alfa de un canvas de baja resolución y dibuja un contorno pixel-art
 * limpio de 1px estilo sprite oficial de Nintendo DS (elimina cualquier borde borroso).
 */
function cuantizarContornoPixelArt(ctx: CanvasRenderingContext2D, w: number, h: number): void {
  const img = ctx.getImageData(0, 0, w, h);
  const d = img.data;
  const solido = new Uint8Array(w * h);

  for (let i = 0; i < w * h; i++) {
    const a = d[i * 4 + 3];
    if (a >= 115) {
      d[i * 4 + 3] = 255;
      solido[i] = 1;
    } else {
      d[i * 4 + 3] = 0;
    }
  }

  // Añadir borde exterior de 1px oscuro en píxeles vacíos adyacentes a píxeles sólidos
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = y * w + x;
      if (solido[idx]) continue;
      if (
        solido[idx - 1] ||
        solido[idx + 1] ||
        solido[idx - w] ||
        solido[idx + w]
      ) {
        const p = idx * 4;
        d[p] = CONTORNO_RGB[0];
        d[p + 1] = CONTORNO_RGB[1];
        d[p + 2] = CONTORNO_RGB[2];
        d[p + 3] = 255;
      }
    }
  }

  ctx.putImageData(img, 0, 0);
}

// Caché de frames de Trainers para consumo mínimo de CPU
const cacheTrainers = new Map<string, HTMLCanvasElement>();

function obtenerSpriteTrainerCacheado(
  perfil: Readonly<PerfilPixelEstudiante>,
  poseHabla: boolean,
  parpadeando: boolean,
  nervioso: boolean
): HTMLCanvasElement {
  const clave = `${perfil.id}_${poseHabla ? 1 : 0}_${parpadeando ? 1 : 0}_${nervioso ? 1 : 0}`;
  const existente = cacheTrainers.get(clave);
  if (existente) return existente;

  // Resolución nativa de Trainer Sprite de Nintendo DS: 88x104 px
  const c = document.createElement('canvas');
  c.width = 88;
  c.height = 104;
  const g = c.getContext('2d')!;

  const trazo = (fn: () => void, relleno: string, lineaInterna = true): void => {
    g.beginPath();
    fn();
    g.fillStyle = relleno;
    g.fill();
    if (lineaInterna) {
      g.lineWidth = 1.35;
      g.strokeStyle = CONTORNO_HEX;
      g.stroke();
    }
  };

  // --- 1. CABELLO TRASERO (Largo / Rizado / Moño) ---
  if (perfil.estiloCabello === 'largo') {
    trazo(() => {
      g.moveTo(27, 25);
      g.quadraticCurveTo(20, 48, 23, 64);
      g.lineTo(64, 64);
      g.quadraticCurveTo(68, 48, 60, 25);
      g.closePath();
    }, perfil.cabello);
  } else if (perfil.estiloCabello === 'rizado') {
    for (const [rx, ry, rr] of [
      [25, 32, 9],
      [62, 32, 9],
      [23, 43, 9],
      [64, 43, 9],
      [27, 52, 8],
      [60, 52, 8],
    ] as const) {
      trazo(() => g.arc(rx, ry, rr, 0, Math.PI * 2), perfil.cabello, false);
    }
  } else if (perfil.estiloCabello === 'moño') {
    trazo(() => g.arc(45, 11, 8.5, 0, Math.PI * 2), perfil.cabello);
    trazo(() => g.rect(39, 16, 12, 3), '#eab308', false);
  }

  // --- 2. PIERNAS Y ZAPATOS DE ENTRENADOR POKÉMON (Pose 3/4 dinámica) ---
  // Pierna izquierda y derecha ligeramente abiertas como Hilbert/Red/Bianca
  trazo(() => {
    g.moveTo(31, 74);
    g.lineTo(27, 94);
    g.lineTo(37, 94);
    g.lineTo(41, 75);
    g.closePath();
  }, '#27303f');

  trazo(() => {
    g.moveTo(46, 75);
    g.lineTo(49, 94);
    g.lineTo(59, 94);
    g.lineTo(56, 74);
    g.closePath();
  }, '#1e2533');

  // Zapatos deportivos bicolor estilo Pokémon Trainer
  trazo(() => {
    g.ellipse(31, 96, 8, 4.2, 0, 0, Math.PI * 2);
  }, perfil.ropa);
  px(g, 25, 96, 8, 2, '#f8fafc');

  trazo(() => {
    g.ellipse(55, 96, 8, 4.2, 0, 0, Math.PI * 2);
  }, perfil.ropa);
  px(g, 51, 96, 8, 2, '#f8fafc');

  // --- 3. BRAZO TRASERO Y CHALECO / CHAQUETA DE ENTRENADOR ---
  // Brazo izquierdo (apoyado en cadera o sosteniendo carpeta UCAB)
  trazo(() => {
    g.moveTo(29, 49);
    g.quadraticCurveTo(17, 58, 22, 70);
    g.lineTo(29, 68);
    g.quadraticCurveTo(25, 59, 32, 53);
    g.closePath();
  }, perfil.sombraRopa);
  // Mano izquierda
  trazo(() => g.arc(25, 70, 4.2, 0, Math.PI * 2), perfil.piel);

  // Torso (Chaqueta abierta estilo Pokémon Trainer sobre franela interior)
  trazo(() => {
    g.moveTo(29, 47);
    g.lineTo(58, 47);
    g.lineTo(57, 76);
    g.lineTo(30, 76);
    g.closePath();
  }, perfil.ropa);

  // Sombra lateral cel-shaded en el torso
  trazo(() => {
    g.moveTo(30, 48);
    g.lineTo(37, 48);
    g.lineTo(36, 75);
    g.lineTo(30, 75);
    g.closePath();
  }, perfil.sombraRopa, false);

  // Franela/camisa interior + detalles de entrenador universitario
  if (perfil.tipoPrenda === 'formal') {
    trazo(() => {
      g.moveTo(39, 47);
      g.lineTo(48, 47);
      g.lineTo(46, 74);
      g.lineTo(41, 74);
      g.closePath();
    }, '#f8fafc', false);
    px(g, 43, 49, 2, 20, '#b91c1c'); // corbata
  } else {
    // Franela interior clara estilo Red/Hilbert/Cheren
    trazo(() => {
      g.moveTo(38, 48);
      g.lineTo(49, 48);
      g.lineTo(48, 75);
      g.lineTo(39, 75);
      g.closePath();
    }, '#f1f5f9', false);
    // Franja deportiva en el pecho
    px(g, 39, 55, 9, 3, perfil.detalleRopa);
  }

  // Correas de morral estilo Entrenador Pokémon en los hombros
  px(g, 31, 48, 3, 18, '#eab308');
  px(g, 53, 48, 3, 18, '#eab308');

  // Cinta portacarnet UCAB
  if (perfil.carnetColgado) {
    px(g, 40, 48, 1, 13, '#0284c7');
    px(g, 46, 48, 1, 13, '#15803d');
    px(g, 41, 61, 5, 6, '#ffffff');
    px(g, 41, 61, 5, 2, '#0284c7');
  }

  // Brazo derecho (gesto dinámico de entrenador)
  trazo(() => {
    g.moveTo(57, 49);
    g.quadraticCurveTo(68, 57, 63, 69);
    g.lineTo(56, 68);
    g.quadraticCurveTo(60, 58, 55, 53);
    g.closePath();
  }, perfil.ropa);
  trazo(() => g.arc(60, 70, 4.2, 0, Math.PI * 2), perfil.piel);

  // Audífonos al cuello
  if (perfil.audifonosCuello) {
    trazo(() => g.arc(36, 47, 3.6, 0, Math.PI * 2), '#38bdf8');
    trazo(() => g.arc(51, 47, 3.6, 0, Math.PI * 2), '#38bdf8');
  }

  // Cuello esbelto anime
  trazo(() => {
    g.rect(39, 41, 9, 8);
  }, perfil.sombraPiel);

  // --- 4. CABEZA Y ROSTRO ANIME POKÉMON (Mentón afilado suave, no cuadrado) ---
  // Orejas
  trazo(() => g.arc(27, 33, 3.5, 0, Math.PI * 2), perfil.sombraPiel);
  trazo(() => g.arc(60, 33, 3.5, 0, Math.PI * 2), perfil.piel);

  trazo(() => {
    g.moveTo(28, 23);
    g.lineTo(59, 23);
    g.quadraticCurveTo(60, 36, 53, 42);
    g.quadraticCurveTo(43.5, 46.5, 34, 42);
    g.quadraticCurveTo(27, 36, 28, 23);
    g.closePath();
  }, perfil.piel);

  // Sombra anime suave en mejilla izquierda
  px(g, 29, 26, 3, 12, perfil.sombraPiel);
  // Rubor sutil estilo Pokémon
  px(g, 32, 36, 3, 2, '#f4978e');
  px(g, 52, 36, 3, 2, '#f4978e');

  // --- 5. OJOS ANIME POKÉMON TRAINER ---
  if (parpadeando) {
    px(g, 33, 33, 6, 2, CONTORNO_HEX);
    px(g, 48, 33, 6, 2, CONTORNO_HEX);
  } else {
    for (const ex of [33, 48]) {
      px(g, ex, 29, 6, 2, CONTORNO_HEX); // pestaña superior
      px(g, ex, 31, 6, 5, '#ffffff'); // esclera blanca
      px(g, ex + 1, 31, 4, 5, perfil.colorOjos); // iris grande
      px(g, ex + 2, 32, 2, 3, CONTORNO_HEX); // pupila
      px(g, ex + 1, 31, 2, 2, '#ffffff'); // brillo vivo superior
      px(g, ex + 4, 34, 1, 1, '#ffffff'); // micro-reflejo inferior
    }
  }

  // Cejas
  if (nervioso) {
    px(g, 33, 27, 5, 1, CONTORNO_HEX);
    px(g, 49, 27, 5, 1, CONTORNO_HEX);
  } else {
    px(g, 33, 27, 6, 1, perfil.cabello);
    px(g, 48, 27, 6, 1, perfil.cabello);
  }

  // Nariz y boca anime
  px(g, 43, 35, 2, 2, perfil.sombraPiel);
  if (poseHabla) {
    px(g, 41, 39, 5, 3, '#be123c');
    px(g, 42, 39, 3, 1, '#fda4af');
  } else if (nervioso) {
    px(g, 40, 39, 7, 1, CONTORNO_HEX);
  } else {
    px(g, 41, 39, 5, 1, '#7c2d12');
    px(g, 46, 38, 1, 1, '#7c2d12');
  }

  // Barba opcional limpia
  if (perfil.barba) {
    trazo(() => {
      g.moveTo(32, 38);
      g.quadraticCurveTo(43.5, 47, 55, 38);
      g.quadraticCurveTo(43.5, 43, 32, 38);
    }, perfil.cabello, false);
  }

  // Lentes estilizados
  if (perfil.lentes) {
    g.strokeStyle = '#1e293b';
    g.lineWidth = 1.4;
    g.strokeRect(32, 29, 8, 7);
    g.strokeRect(47, 29, 8, 7);
    px(g, 40, 32, 7, 1, '#1e293b');
  }

  // --- 6. CABELLO ANIME CON PICOS / GORRA DE ENTRENADOR POKÉMON ---
  if (perfil.estiloCabello === 'gorra') {
    // Mechones laterales tipo Red / Hilbert bajo la gorra
    trazo(() => {
      g.moveTo(27, 24);
      g.lineTo(22, 30);
      g.lineTo(28, 30);
      g.closePath();
    }, perfil.cabello, false);
    trazo(() => {
      g.moveTo(60, 24);
      g.lineTo(65, 30);
      g.lineTo(59, 30);
      g.closePath();
    }, perfil.cabello, false);

    // Copa de la gorra Pokémon (bicolor con emblema frontal)
    trazo(() => {
      g.arc(43.5, 22, 17, Math.PI, 0);
      g.closePath();
    }, '#b91c1c');
    trazo(() => {
      g.arc(43.5, 22, 9.5, Math.PI, 0);
      g.closePath();
    }, '#f8fafc', false);
    // Visera curva
    trazo(() => {
      g.moveTo(25, 22);
      g.quadraticCurveTo(44, 18, 64, 24);
      g.quadraticCurveTo(44, 25, 25, 23);
      g.closePath();
    }, '#1e293b');
  } else {
    // Cabello con mechones dinámicos en punta estilo Pokémon Trainer
    trazo(() => {
      g.moveTo(25, 28);
      g.quadraticCurveTo(23, 13, 36, 11);
      g.lineTo(39, 7);
      g.lineTo(44, 11);
      g.lineTo(51, 7);
      g.lineTo(53, 11);
      g.quadraticCurveTo(64, 14, 62, 28);
      // Flequillo en puntas sobre la frente
      g.lineTo(56, 23);
      g.lineTo(52, 29);
      g.lineTo(47, 23);
      g.lineTo(42, 29);
      g.lineTo(37, 23);
      g.lineTo(31, 28);
      g.closePath();
    }, perfil.cabello);

    // Brillo anime en la coronilla
    px(g, 34, 14, 7, 2, perfil.brilloCabello);
    px(g, 46, 14, 6, 2, perfil.brilloCabello);
  }

  // Gota de sudor anime cuando lo atrapan mintiendo
  if (nervioso) {
    trazo(() => {
      g.moveTo(64, 16);
      g.quadraticCurveTo(69, 23, 64, 26);
      g.quadraticCurveTo(59, 23, 64, 16);
    }, '#38bdf8');
    px(g, 63, 21, 2, 2, '#ffffff');
  }

  // Convertir todo a Pixel-Art puro con delineado de 1px estilo Nintendo DS
  cuantizarContornoPixelArt(g, 88, 104);

  cacheTrainers.set(clave, c);
  return c;
}

/**
 * Dibuja el Trainer Sprite Pokémon en la cabina o en la foto del carnet.
 */
export function dibujarTrainerPokemonUcab(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  perfil: Readonly<PerfilPixelEstudiante>,
  opciones?: {
    tick?: number;
    hablando?: boolean;
    parpadeando?: boolean;
    nervioso?: boolean;
    modoFoto?: boolean;
  }
): void {
  const tick = opciones?.tick ?? 0;
  const modoFoto = opciones?.modoFoto ?? false;
  const bob = modoFoto ? 0 : Math.round(Math.sin(tick * 0.1) * 1);

  if (!modoFoto) {
    px(ctx, ox + 22, oy + 96, 44, 5, 'rgba(15,23,42,0.28)');
  }

  const sprite = obtenerSpriteTrainerCacheado(
    perfil,
    opciones?.hablando ?? false,
    opciones?.parpadeando ?? false,
    opciones?.nervioso ?? false
  );
  ctx.drawImage(sprite, Math.round(ox), Math.round(oy + bob));
}

/**
 * Matrices artesanales 16x22 para Chibis Overworld "cuchis" idénticos a Pokémon FireRed/HGSS/BW:
 * Leyenda de paleta:
 * '.' = transparente, 'O' = contorno oscuro, 'H' = cabello, 'L' = brillo cabello, 'D' = sombra cabello,
 * 'C' = gorra principal, 'V' = visera/detalle gorra, 'S' = piel, 'P' = sombra/rubor mejilla,
 * 'E' = ojito oscuro, 'W' = brillo blanco, 'R' = camisa/ropa, 'A' = detalle ropa, 'B' = pantalón, 'Z' = zapato
 */
const MATRIZ_CHIBI_ABAJO_IDLE = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHLLLLLLHHO..',
  '.OHHHHHHHHHHHHO.',
  '.OHDHHHHHHHHHDO.',
  '.OHHHSWWWWSHHHO.',
  '.OHHSSSSSSSSSHO.',
  '.ODSSESSSSESSSO.',
  '..OPSSSMMMSSPO..',
  '...OSSSSSSSSO...',
  '....OOOOOOOO....',
  '...OORRRRRROO...',
  '..OSRRRRRRRRSO..',
  '..OSRRAARRARSO..',
  '..OORRRRRRRROO..',
  '...OOBBBBBBOO...',
  '...OBBO..OBBO...',
  '...OZZO..OZZO...',
  '....OO....OO....',
];

const MATRIZ_CHIBI_ABAJO_PASO1 = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHLLLLLLHHO..',
  '.OHHHHHHHHHHHHO.',
  '.OHDHHHHHHHHHDO.',
  '.OHHHSWWWWSHHHO.',
  '.OHHSSSSSSSSSHO.',
  '.ODSSESSSSESSSO.',
  '..OPSSSMMMSSPO..',
  '...OSSSSSSSSO...',
  '....OOOOOOOO....',
  '..OSRRRRRRRRRO..',
  '..OORRRRRRRRRSO.',
  '...ORRAARRARSO..',
  '...OORRRRRRROO..',
  '...OBBBO.OBBO...',
  '...OZZZO..OO....',
  '....OOO.........',
  '................',
];

const MATRIZ_CHIBI_ABAJO_PASO2 = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHLLLLLLHHO..',
  '.OHHHHHHHHHHHHO.',
  '.OHDHHHHHHHHHDO.',
  '.OHHHSWWWWSHHHO.',
  '.OHHSSSSSSSSSHO.',
  '.ODSSESSSSESSSO.',
  '..OPSSSMMMSSPO..',
  '...OSSSSSSSSO...',
  '....OOOOOOOO....',
  '..ORRRRRRRRRSO..',
  '.OSRRRRRRRRROO..',
  '..OSRRAARRARO...',
  '..OORRRRRRROO...',
  '...OBBO.OBBBO...',
  '....OO..OZZZO...',
  '.........OOO....',
  '................',
];

const MATRIZ_CHIBI_ARRIBA_IDLE = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHLLLLLLHHO..',
  '.OHHHHHHHHHHHHO.',
  '.OHHHHHHHHHHHHO.',
  '.OHHHHHHHHHHHHO.',
  '.OHDHHHHHHHHHDO.',
  '.OHDHHHHHHHHHDO.',
  '..ODDDDDDDDDDO..',
  '...OOOOOOOOOO...',
  '....OSSSSSSO....',
  '...OORRRRRROO...',
  '..OSRRRRRRRRSO..',
  '..OSRRRRRRRRSO..',
  '..OORRRRRRRROO..',
  '...OOBBBBBBOO...',
  '...OBBO..OBBO...',
  '...OZZO..OZZO...',
  '....OO....OO....',
];

const MATRIZ_CHIBI_IZQ_IDLE = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHLLLLLLHHO..',
  '.OHHHHHHHHHHHHO.',
  '.OHHHHHHHHHHHDO.',
  '..OHSSSSSSSSDO..',
  '..OSSSSSSSSHDO..',
  '..OSESSSSSHHDO..',
  '..OPSSSSSHHHDO..',
  '...OSSSSSSOOO...',
  '....OOOOOO......',
  '....ORRRRRRO....',
  '....ORRRRRRO....',
  '...OORRSSRRRO...',
  '...OORRRRRRRO...',
  '....OOBBBBBO....',
  '....OBBOOBBO....',
  '....OZZOOZZO....',
  '.....OO..OO.....',
];

const MATRIZ_CHIBI_IZQ_PASO = [
  '....OOOOOOOO....',
  '...OHHHHHHHHO...',
  '..OHHLLLLLLHHO..',
  '.OHHHHHHHHHHHHO.',
  '.OHHHHHHHHHHHDO.',
  '..OHSSSSSSSSDO..',
  '..OSSSSSSSSHDO..',
  '..OSESSSSSHHDO..',
  '..OPSSSSSHHHDO..',
  '...OSSSSSSOOO...',
  '....OOOOOO......',
  '....ORRRRRRO....',
  '...OSRRRRRRRO...',
  '...OORRRRRRSO...',
  '....OORRRRRO....',
  '...OBBBO.OBBBO..',
  '...OZZZO.OZZZO..',
  '....OOO...OOO...',
  '................',
];

/**
 * Dibuja un Chibi Overworld "cuchi" estilo Pokémon GBA/DS (16x19 dentro de caja 24x24)
 * usando matrices pixel-art auténticas.
 */
export function dibujarChibiPokemonOverworld(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  colores: {
    piel: string;
    cabello: string;
    ropa: string;
    acento?: string;
    direccion?: 'abajo' | 'arriba' | 'izquierda' | 'derecha';
    cuadroPaso?: number;
    gorra?: boolean;
    lentes?: boolean;
    sentado?: boolean;
    saludando?: boolean;
  }
): void {
  const dir = colores.direccion ?? 'abajo';
  const paso = (colores.cuadroPaso ?? 0) % 4;
  const sentado = colores.sentado ?? false;

  // Sombra redondita bajo los pies
  px(ctx, ox + 6, oy + 20, 12, 3, 'rgba(15,23,42,0.28)');

  let matriz = MATRIZ_CHIBI_ABAJO_IDLE;
  let espejarX = false;

  if (dir === 'abajo') {
    matriz =
      paso === 1
        ? MATRIZ_CHIBI_ABAJO_PASO1
        : paso === 3
          ? MATRIZ_CHIBI_ABAJO_PASO2
          : MATRIZ_CHIBI_ABAJO_IDLE;
  } else if (dir === 'arriba') {
    matriz = MATRIZ_CHIBI_ARRIBA_IDLE;
  } else if (dir === 'izquierda') {
    matriz = paso === 1 || paso === 3 ? MATRIZ_CHIBI_IZQ_PASO : MATRIZ_CHIBI_IZQ_IDLE;
  } else {
    matriz = paso === 1 || paso === 3 ? MATRIZ_CHIBI_IZQ_PASO : MATRIZ_CHIBI_IZQ_IDLE;
    espejarX = true;
  }

  const cabPrincipal = colores.gorra ? '#c81e1e' : colores.cabello;
  const cabBrillo = colores.gorra ? '#f8fafc' : aclararHex(colores.cabello, 1.3);
  const cabSombra = colores.gorra ? '#7f1d1d' : oscurecerHex(colores.cabello, 0.72);

  const mapaColor: Record<string, string> = {
    O: CONTORNO_HEX,
    H: cabPrincipal,
    L: cabBrillo,
    D: cabSombra,
    W: colores.gorra ? '#1e293b' : colores.piel,
    S: colores.piel,
    M: colores.piel,
    P: '#f4978e', // mejillas sonrojadas cuchis
    E: colores.lentes ? '#0284c7' : CONTORNO_HEX,
    R: colores.ropa,
    A: colores.acento ?? '#fde047',
    B: '#2b3548',
    Z: '#dc2626',
  };

  const yOffset = oy + 2 + (sentado ? 2 : paso === 1 || paso === 3 ? -1 : 0);
  const filasDibujar = sentado ? 16 : matriz.length;

  for (let fila = 0; fila < filasDibujar; fila++) {
    const linea = matriz[fila];
    for (let col = 0; col < 16; col++) {
      const ch = linea[espejarX ? 15 - col : col];
      if (ch === '.' || !mapaColor[ch]) continue;
      px(ctx, ox + 4 + col, yOffset + fila, 1, 1, mapaColor[ch]);
    }
  }

  if (colores.saludando && dir === 'abajo') {
    px(ctx, ox + 17, yOffset + 9, 3, 4, CONTORNO_HEX);
    px(ctx, ox + 18, yOffset + 10, 1, 2, colores.piel);
  }
}

/**
 * Genera la fotografía para el Carnet UCAB o la Cédula de Identidad con el Trainer Pokémon.
 */
export function generarFotoDocumentoPixelUrl(
  perfil: Readonly<PerfilPixelEstudiante>,
  esCedula: boolean
): string {
  const c = document.createElement('canvas');
  c.width = 76;
  c.height = 82;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // En la cédula venezolana el fondo de la foto es blanco puro; en el carnet UCAB es gris muy claro
  px(ctx, 0, 0, 76, 82, esCedula ? '#ffffff' : '#e5e9f0');

  dibujarTrainerPokemonUcab(ctx, -6, 2, perfil, { modoFoto: true });

  return c.toDataURL();
}

export function generarRombosUcabSvg(autenticos: boolean, escala = 1): string {
  const c1 = autenticos ? '#eab308' : '#ef4444';
  const c2 = autenticos ? '#0284c7' : '#9333ea';
  const c3 = autenticos ? '#15803d' : '#f97316';
  const w = Math.round(30 * escala);
  const h = Math.round(18 * escala);
  return `
    <svg width="${w}" height="${h}" viewBox="0 0 30 18" xmlns="http://www.w3.org/2000/svg" style="display:inline-block;vertical-align:middle;">
      <polygon points="5,1 9,5 9,13 5,17 1,13 1,5" fill="${c1}"/>
      <polygon points="15,1 19,5 19,13 15,17 11,13 11,5" fill="${c2}"/>
      <polygon points="25,1 29,5 29,13 25,17 21,13 21,5" fill="${c3}"/>
    </svg>
  `;
}

/**
 * Cabina (220x192 px) con fondo Biblioteca UCAB Guayana pegado al suelo
 * y el Trainer Pokémon 3/4 entrando hasta el mostrador de madera caoba.
 */
export function renderizarCabinaBibliotecaPixel(
  canvas: HTMLCanvasElement,
  estado: {
    estudiante: Readonly<PerfilPixelEstudiante> | null;
    progresoEntrada: number;
    persianaAbierta: number;
    hablando: boolean;
    parpadeando: boolean;
    nervioso: boolean;
    tick: number;
  }
): void {
  if (canvas.width !== 220 || canvas.height !== 192) {
    canvas.width = 220;
    canvas.height = 192;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  // 1. Pared crema Biblioteca UCAB
  px(ctx, 0, 0, 220, 102, '#e6e2d8');
  px(ctx, 0, 0, 220, 15, '#d2cdc1');
  px(ctx, 32, 5, 28, 5, '#82888e');
  px(ctx, 124, 5, 28, 5, '#82888e');

  // 2. Piso de baldosas brillantes crema pegado al suelo
  px(ctx, 0, 102, 220, 50, '#f1ede3');
  for (let y = 102; y < 152; y += 12) {
    for (let x = 0; x < 220; x += 22) {
      if (((x / 22 + (y - 102) / 12) | 0) % 2 === 0) {
        px(ctx, x, y, 22, 12, '#e6e0d2');
      }
    }
  }
  px(ctx, 0, 100, 220, 2, CONTORNO_HEX);

  // 3. Estanterías de abedul con libros de colores
  for (let sx = 16; sx <= 48; sx += 28) {
    px(ctx, sx - 1, 32, 24, 69, CONTORNO_HEX);
    px(ctx, sx, 33, 22, 67, '#d4a373');
    px(ctx, sx + 2, 36, 18, 61, '#4a3525');
    const coloresLibros = ['#0284c7', '#eab308', '#15803d', '#b85d3b', '#f8fafc'];
    for (let ry = 38; ry <= 86; ry += 13) {
      px(ctx, sx + 2, ry + 9, 18, 2, '#d4a373');
      for (let bx = 0; bx < 16; bx += 3) {
        px(ctx, sx + 2 + bx, ry, 2, 9, coloresLibros[(ry + bx + sx) % coloresLibros.length]);
      }
    }
  }

  // 4. Baranda negra curva + Pedestal ovalado con Busto Blanco UCAB
  px(ctx, 118, 72, 56, 28, CONTORNO_HEX);
  px(ctx, 119, 73, 54, 26, '#9aa0a6');
  px(ctx, 117, 69, 58, 5, CONTORNO_HEX);
  px(ctx, 118, 70, 56, 3, '#c08552');
  px(ctx, 141, 48, 11, 21, CONTORNO_HEX);
  px(ctx, 142, 62, 9, 7, '#9c6644');
  px(ctx, 142, 55, 9, 7, '#f8fafc');
  px(ctx, 143, 49, 7, 6, '#ffffff');
  px(ctx, 106, 80, 82, 2, CONTORNO_HEX);
  for (let rx = 108; rx <= 184; rx += 12) {
    px(ctx, rx, 80, 2, 20, CONTORNO_HEX);
  }

  // 5. Columna cilíndrica gris de concreto
  px(ctx, 82, 0, 20, 108, CONTORNO_HEX);
  px(ctx, 83, 0, 18, 107, '#94999e');
  px(ctx, 83, 0, 4, 107, '#787d82');
  px(ctx, 96, 0, 4, 107, '#b2b7bc');

  // 6. Marcos laterales de madera oscura de la cabina
  px(ctx, 0, 0, 14, 148, '#2c221e');
  px(ctx, 13, 0, 2, 148, CONTORNO_HEX);
  for (let my = 28; my <= 126; my += 18) {
    px(ctx, 7, my, 6, 1, '#a8a29e');
  }
  px(ctx, 206, 0, 14, 148, '#2c221e');
  px(ctx, 205, 0, 2, 148, CONTORNO_HEX);

  // 7. Trainer Pokémon UCAB entrando sobre el suelo hasta el centro
  if (estado.estudiante) {
    const posX = Math.round(-60 + estado.progresoEntrada * 126); // se detiene en x=66
    const reboteCaminata =
      estado.progresoEntrada < 1
        ? Math.round(Math.abs(Math.sin(estado.progresoEntrada * Math.PI * 6)) * 4)
        : 0;

    dibujarTrainerPokemonUcab(ctx, posX, 49 - reboteCaminata, estado.estudiante, {
      tick: estado.tick,
      hablando: estado.hablando,
      parpadeando: estado.parpadeando,
      nervioso: estado.nervioso,
    });
  }

  // 8. Persiana metálica de seguridad
  const altoPersiana = Math.round((1 - estado.persianaAbierta) * 146);
  if (altoPersiana > 0) {
    px(ctx, 15, 0, 190, altoPersiana, '#3f464d');
    for (let py = 7; py < altoPersiana - 6; py += 8) {
      px(ctx, 15, py, 190, 1, CONTORNO_HEX);
      px(ctx, 15, py + 1, 190, 1, '#64748b');
    }
    if (altoPersiana >= 6) {
      px(ctx, 15, altoPersiana - 6, 190, 2, '#eab308');
      px(ctx, 15, altoPersiana - 4, 190, 2, '#0284c7');
      px(ctx, 15, altoPersiana - 2, 190, 2, '#15803d');
    }
  }

  // 9. Mostrador frontal clásico de madera caoba
  px(ctx, 0, 146, 220, 2, CONTORNO_HEX);
  px(ctx, 0, 148, 220, 7, '#6b3e26');
  px(ctx, 0, 155, 220, 2, CONTORNO_HEX);
  px(ctx, 0, 157, 220, 35, '#3e2315');
  // Intercomunicador
  px(ctx, 94, 162, 32, 20, CONTORNO_HEX);
  px(ctx, 95, 163, 30, 18, '#52525b');
  for (let gy = 166; gy <= 178; gy += 3) {
    px(ctx, 99, gy, 22, 1, CONTORNO_HEX);
  }
  // Ranura de entrega
  px(ctx, 26, 150, 44, 3, CONTORNO_HEX);
}

/**
 * Vista superior (420x60 px) con los nuevos Chibis Pokémon "cuchis" en la fila y mesas.
 */
export function renderizarFilaSuperiorPixel(
  canvas: HTMLCanvasElement,
  restantesEnFila: number,
  tickAnim: number
): void {
  if (canvas.width !== 420 || canvas.height !== 60) {
    canvas.width = 420;
    canvas.height = 60;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;

  px(ctx, 0, 0, 420, 60, '#efece2');
  for (let y = 10; y < 60; y += 12) {
    for (let x = 0; x < 420; x += 16) {
      if (((x / 16 + (y - 10) / 12) | 0) % 2 === 0) {
        px(ctx, x, y, 16, 12, '#e4dfd1');
      }
    }
  }

  // Pared superior ladrillo terracota UCAB (como el mapa de Daniela)
  px(ctx, 0, 0, 420, 9, '#b85d3b');
  px(ctx, 0, 9, 420, 2, '#7c3a21');

  for (let sx = 12; sx <= 96; sx += 28) {
    px(ctx, sx, 13, 22, 11, CONTORNO_HEX);
    px(ctx, sx + 1, 14, 20, 9, '#d4a373');
    px(ctx, sx + 2, 16, 18, 4, '#0284c7');
    px(ctx, sx + 6, 16, 5, 4, '#eab308');
    px(ctx, sx + 14, 16, 4, 4, '#15803d');
  }

  px(ctx, 184, 15, 46, 16, CONTORNO_HEX);
  px(ctx, 185, 16, 44, 14, '#9aa0a6');
  px(ctx, 187, 18, 40, 10, '#c08552');
  px(ctx, 204, 15, 6, 8, CONTORNO_HEX);
  px(ctx, 205, 16, 4, 6, '#ffffff');

  const mesas = [
    { x: 268, c1: '#0284c7', c2: '#15803d' },
    { x: 326, c1: '#6d28d9', c2: '#b85d3b' },
    { x: 382, c1: '#0c2340', c2: '#eab308' },
  ];
  for (const m of mesas) {
    dibujarChibiPokemonOverworld(ctx, m.x - 16, 24, {
      piel: '#f4c79c',
      cabello: '#362016',
      ropa: m.c1,
      direccion: 'derecha',
      sentado: true,
    });
    dibujarChibiPokemonOverworld(ctx, m.x + 18, 24, {
      piel: '#e2a977',
      cabello: '#181512',
      ropa: m.c2,
      direccion: 'izquierda',
      sentado: true,
    });
    px(ctx, m.x, 29, 24, 15, CONTORNO_HEX);
    px(ctx, m.x + 1, 30, 22, 13, '#5c3324');
    px(ctx, m.x + 4, 33, 6, 5, '#f8fafc');
    px(ctx, m.x + 14, 34, 6, 5, '#f8fafc');
  }

  px(ctx, 134, 33, 36, 27, CONTORNO_HEX);
  px(ctx, 135, 34, 34, 26, '#3e2315');
  px(ctx, 135, 34, 34, 5, '#b85d3b');
  px(ctx, 145, 36, 14, 2, '#fde047');

  const paletaFila = [
    { piel: '#e2a977', cabello: '#1e1916', ropa: '#0c2340', gorra: false },
    { piel: '#c88851', cabello: '#171412', ropa: '#b85d3b', gorra: false },
    { piel: '#e6b17e', cabello: '#4a2c18', ropa: '#15803d', gorra: false },
    { piel: '#f8d5b4', cabello: '#7c2d12', ropa: '#6d28d9', gorra: false },
    { piel: '#e4b684', cabello: '#1e242b', ropa: '#1e293b', gorra: false },
    { piel: '#efc292', cabello: '#232020', ropa: '#0284c7', gorra: true },
    { piel: '#f5cda7', cabello: '#1c1613', ropa: '#0c2340', gorra: false },
    { piel: '#f4c79c', cabello: '#362016', ropa: '#0284c7', gorra: false },
  ];

  for (let i = 0; i < restantesEnFila; i++) {
    const fx = 108 - i * 17;
    if (fx < 2) break;
    const est = paletaFila[i % paletaFila.length];
    const cuadroIdle = Math.floor((tickAnim + i * 9) / 18) % 2 === 0 ? 0 : 1;
    dibujarChibiPokemonOverworld(ctx, fx, 31, {
      piel: est.piel,
      cabello: est.cabello,
      ropa: est.ropa,
      gorra: est.gorra,
      direccion: 'abajo',
      cuadroPaso: cuadroIdle,
    });
  }
}

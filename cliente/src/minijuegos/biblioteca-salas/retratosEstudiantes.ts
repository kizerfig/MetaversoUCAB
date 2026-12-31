import { PerfilPixelEstudiante } from './datosSolicitudes';

/**
 * Renderizador 1:1 con sprites auténticos de Pokémon extraídos en PNG transparente
 * (/recursos/sprites/trainer_*.png y /recursos/sprites/walk_*.png) + escenarios planos
 * de la Biblioteca UCAB Guayana.
 */

const CONTORNO_HEX = '#181420';

const MAPA_TRAINER_POR_PERFIL: Readonly<Record<string, string>> = {
  jeanpaul: '/recursos/sprites/trainer_hilbert.png',
  maria: '/recursos/sprites/trainer_hilda.png',
  carlos: '/recursos/sprites/trainer_mochilero.png',
  andres: '/recursos/sprites/trainer_n.png',
  sofia: '/recursos/sprites/trainer_bianca.png',
  luis: '/recursos/sprites/trainer_tesista_m.png',
  gabriel: '/recursos/sprites/trainer_cheren.png',
  diego: '/recursos/sprites/trainer_joven.png',
  valeria: '/recursos/sprites/trainer_bibliotecaria.png',
};

const LISTA_WALK_FILA: readonly string[] = [
  '/recursos/sprites/walk_hilbert.png',
  '/recursos/sprites/walk_hilda.png',
  '/recursos/sprites/walk_cheren.png',
  '/recursos/sprites/walk_bianca.png',
  '/recursos/sprites/walk_n.png',
  '/recursos/sprites/walk_encina.png',
];

const cacheImagenes = new Map<string, HTMLImageElement>();

function obtenerImagenSprite(ruta: string): HTMLImageElement {
  const existente = cacheImagenes.get(ruta);
  if (existente) return existente;
  const img = new Image();
  img.src = ruta;
  cacheImagenes.set(ruta, img);
  return img;
}

export function precargarSpritesPokemon1a1(): Promise<void> {
  const rutas = [
    ...new Set([
      ...Object.values(MAPA_TRAINER_POR_PERFIL),
      ...LISTA_WALK_FILA,
      '/recursos/sprites/trainer_estudiante_m.png',
      '/recursos/sprites/trainer_estudiante_f.png',
      '/recursos/sprites/trainer_profesor.png',
      '/recursos/sprites/trainer_profesora.png',
    ]),
  ];

  return Promise.all(
    rutas.map(
      (ruta) =>
        new Promise<void>((resolve) => {
          const img = obtenerImagenSprite(ruta);
          if (img.complete && img.naturalWidth > 0) {
            resolve();
            return;
          }
          img.addEventListener('load', () => resolve(), { once: true });
          img.addEventListener('error', () => resolve(), { once: true });
        })
    )
  ).then(() => undefined);
}

// Iniciar precarga apenas se importa el módulo
void precargarSpritesPokemon1a1();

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

function rutaTrainerDePerfil(perfil: Readonly<PerfilPixelEstudiante>): string {
  if (MAPA_TRAINER_POR_PERFIL[perfil.id]) {
    return MAPA_TRAINER_POR_PERFIL[perfil.id];
  }
  return perfil.estiloCabello === 'largo' || perfil.estiloCabello === 'moño'
    ? '/recursos/sprites/trainer_hilda.png'
    : '/recursos/sprites/trainer_hilbert.png';
}

/**
 * Dibuja el sprite 1:1 oficial de Entrenador Pokémon en la cabina o en la foto del documento.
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
  const img = obtenerImagenSprite(rutaTrainerDePerfil(perfil));
  const modoFoto = opciones?.modoFoto ?? false;
  const tick = opciones?.tick ?? 0;
  const bob = modoFoto && !opciones?.hablando ? 0 : opciones?.hablando ? (tick >> 2) % 2 : 0;

  if (!img.complete || img.naturalWidth === 0) return;
  ctx.imageSmoothingEnabled = false;

  if (modoFoto) {
    // Encuadre centrado de cabeza y torso del sprite DS 84x96 para la foto del documento
    const recorteY = 8;
    const recorteAlto = Math.min(img.naturalHeight - recorteY, 54);
    const escalaFoto = 1.45;
    const dw = Math.round(img.naturalWidth * escalaFoto);
    const dh = Math.round(recorteAlto * escalaFoto);
    const dx = Math.round((76 - dw) / 2);
    const dy = 4;
    ctx.drawImage(img, 0, recorteY, img.naturalWidth, recorteAlto, dx, dy, dw, dh);
    return;
  }

  // En la cabina: escala 1.15x nítida (los nuevos sprites Barubary tienen 96px reales de alto)
  const escala = 1.12;
  const dw = Math.round(img.naturalWidth * escala);
  const dh = Math.round(img.naturalHeight * escala);
  const dx = Math.round(ox + (88 - dw) / 2);
  const dy = Math.round(oy + 102 - dh - bob);

  px(ctx, dx + 18, oy + 96, Math.max(24, dw - 36), 5, 'rgba(15,23,42,0.28)');
  ctx.drawImage(img, dx, dy, dw, dh);
}

/**
 * Genera la fotografía para el Carnet UCAB o la Cédula de Identidad con el sprite 1:1 de Pokémon.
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

  px(ctx, 0, 0, 76, 82, esCedula ? '#ffffff' : '#e5e9f0');
  dibujarTrainerPokemonUcab(ctx, 0, 0, perfil, { modoFoto: true });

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
 * y el sprite 1:1 de Entrenador Pokémon entrando hasta el mostrador de madera caoba.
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

  // 2. Piso de baldosas crema pegado al suelo
  px(ctx, 0, 102, 220, 50, '#f1ede3');
  for (let y = 102; y < 152; y += 12) {
    for (let x = 0; x < 220; x += 22) {
      if (((x / 22 + (y - 102) / 12) | 0) % 2 === 0) {
        px(ctx, x, y, 22, 12, '#e6e0d2');
      }
    }
  }
  px(ctx, 0, 100, 220, 2, CONTORNO_HEX);

  // 3. Estanterías con libros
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

  // 4. Baranda + Pedestal UCAB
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

  // 5. Columna gris
  px(ctx, 82, 0, 20, 108, CONTORNO_HEX);
  px(ctx, 83, 0, 18, 107, '#94999e');
  px(ctx, 83, 0, 4, 107, '#787d82');
  px(ctx, 96, 0, 4, 107, '#b2b7bc');

  // 6. Marcos laterales de madera oscura
  px(ctx, 0, 0, 14, 148, '#2c221e');
  px(ctx, 13, 0, 2, 148, CONTORNO_HEX);
  px(ctx, 206, 0, 14, 148, '#2c221e');
  px(ctx, 205, 0, 2, 148, CONTORNO_HEX);

  // 7. Entrenador Pokémon 1:1 entrando sobre el piso
  if (estado.estudiante) {
    const posX = Math.round(-60 + estado.progresoEntrada * 126);
    const reboteCaminata =
      estado.progresoEntrada < 1
        ? Math.round(Math.abs(Math.sin(estado.progresoEntrada * Math.PI * 6)) * 4)
        : 0;

    dibujarTrainerPokemonUcab(ctx, posX, 46 - reboteCaminata, estado.estudiante, {
      tick: estado.tick,
      hablando: estado.hablando,
      parpadeando: estado.parpadeando,
      nervioso: estado.nervioso,
    });
  }

  // 8. Persiana metálica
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

  // 9. Mostrador frontal de madera caoba
  px(ctx, 0, 146, 220, 2, CONTORNO_HEX);
  px(ctx, 0, 148, 220, 7, '#6b3e26');
  px(ctx, 0, 155, 220, 2, CONTORNO_HEX);
  px(ctx, 0, 157, 220, 35, '#3e2315');
  px(ctx, 94, 162, 32, 20, CONTORNO_HEX);
  px(ctx, 95, 163, 30, 18, '#52525b');
  for (let gy = 166; gy <= 178; gy += 3) {
    px(ctx, 99, gy, 22, 1, CONTORNO_HEX);
  }
  px(ctx, 26, 150, 44, 3, CONTORNO_HEX);
}

/**
 * Vista superior (420x60 px) usando los sprites Overworld 1:1 de Pokémon en la fila y mesas.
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

  // Mesas con sprites Pokémon 1:1 a ambos lados
  const xsMesas = [268, 326, 382];
  xsMesas.forEach((mx, idx) => {
    const imgIzq = obtenerImagenSprite(LISTA_WALK_FILA[idx % LISTA_WALK_FILA.length]);
    const imgDer = obtenerImagenSprite(LISTA_WALK_FILA[(idx + 1) % LISTA_WALK_FILA.length]);

    if (imgIzq.complete && imgIzq.naturalWidth > 0) {
      // Fila 2 = mirando a la derecha (x=0, y=128, 64x64 -> 26x26)
      ctx.drawImage(imgIzq, 0, 128, 64, 64, mx - 22, 22, 26, 26);
    }
    if (imgDer.complete && imgDer.naturalWidth > 0) {
      // Fila 1 = mirando a la izquierda (x=0, y=64, 64x64 -> 26x26)
      ctx.drawImage(imgDer, 0, 64, 64, 64, mx + 20, 22, 26, 26);
    }

    px(ctx, mx, 29, 24, 15, CONTORNO_HEX);
    px(ctx, mx + 1, 30, 22, 13, '#5c3324');
    px(ctx, mx + 4, 33, 6, 5, '#f8fafc');
    px(ctx, mx + 14, 34, 6, 5, '#f8fafc');
  });

  // Mostrador
  px(ctx, 134, 33, 36, 27, CONTORNO_HEX);
  px(ctx, 135, 34, 34, 26, '#3e2315');
  px(ctx, 135, 34, 34, 5, '#b85d3b');
  px(ctx, 145, 36, 14, 2, '#fde047');

  // Fila de espera con sprites Pokémon 1:1
  for (let i = 0; i < restantesEnFila; i++) {
    const fx = 104 - i * 19;
    if (fx < 0) break;
    const img = obtenerImagenSprite(LISTA_WALK_FILA[i % LISTA_WALK_FILA.length]);
    if (img.complete && img.naturalWidth > 0) {
      const colPaso = Math.floor((tickAnim + i * 11) / 24) % 2 === 0 ? 0 : 1;
      // Fila 2 = mirando hacia la derecha (hacia el mostrador)
      ctx.drawImage(img, colPaso * 64, 128, 64, 64, fx, 26, 28, 28);
    }
  }
}

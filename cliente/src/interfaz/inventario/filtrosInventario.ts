import { DatosInventarioApi } from '../../red/clienteApi';

export type ItemInventarioCliente = DatosInventarioApi['items'][number];
export type ItemCatalogoCliente = DatosInventarioApi['catalogo'][number];
export type PuntajeCliente = DatosInventarioApi['puntajesRecientes'][number];

export type FiltroCategoria = 'todos' | 'ropa' | 'accesorio' | 'objeto_sala' | 'insignia';
export type CriterioOrdenTienda = 'precio-asc' | 'precio-desc' | 'nombre';

export interface EstadisticasInventario {
  readonly totalPoseidos: number;
  readonly totalCatalogo: number;
  readonly porcentajeColeccion: number;
  readonly partidasJugadas: number;
  readonly mejorPuntaje: number;
  readonly monedasGanadasHistorial: number;
}

const ETIQUETAS_CATEGORIA: Readonly<Record<string, string>> = {
  ropa: 'Ropa',
  accesorio: 'Accesorio',
  objeto_sala: 'Objeto de sala',
  insignia: 'Insignia',
};

const NOMBRES_MINIJUEGO: Readonly<Record<string, string>> = {
  'biblioteca-salas': '¡Carnet, Por Favor! (Biblioteca)',
  'biblioteca-fuentes': 'Detector de Fuentes (ODS 4)',
  'desarrollo-kits': 'Kits Solidarios UCAB (ODS 3/10)',
};

export function obtenerEtiquetaCategoria(categoria: string): string {
  return ETIQUETAS_CATEGORIA[categoria] ?? categoria;
}

/**
 * Devuelve un ícono SVG nítido específico para cada ítem (sin depender de emojis),
 * con fallback limpio por categoría para futuros ítems del catálogo.
 */
export function obtenerIconoItemSvg(codigo: string, categoria: string): string {
  switch (codigo) {
    case 'lentes-estudio':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="6.5" cy="14" r="3.5" fill="rgba(255,212,59,0.2)"/>
        <circle cx="17.5" cy="14" r="3.5" fill="rgba(255,212,59,0.2)"/>
        <path d="M10 14h4"/>
        <path d="M3 14l1.2-5.5A2 2 0 0 1 6.1 7H8"/>
        <path d="M21 14l-1.2-5.5A2 2 0 0 0 17.9 7H16"/>
      </svg>`;
    case 'gorra-ucab':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M4 15a7 7 0 0 1 14 0v1H4z" fill="rgba(255,212,59,0.2)"/>
        <path d="M18 14h3.5a1 1 0 0 1 .4 1.9L18 17H4"/>
        <circle cx="11" cy="7.5" r="1" fill="#ffd43b"/>
      </svg>`;
    case 'camisa-ucab':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#63c2ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 4l4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4z" fill="rgba(99,194,255,0.2)"/>
      </svg>`;
    case 'sueter-ingenieria':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M9 4h6l5 4-2 9-2-1v4H8v-4l-2 1-2-9z" fill="rgba(74,222,128,0.2)"/>
        <path d="M9 4c.8 1.8 5.2 1.8 6 0"/>
      </svg>`;
    case 'chaqueta-guayana':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M8 4h8l4 4-2 10-2-1v3H8v-3l-2 1-2-10z" fill="rgba(255,212,59,0.2)"/>
        <path d="M12 4v16"/>
      </svg>`;
    case 'carnet-dorado':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" fill="rgba(255,212,59,0.2)"/>
        <circle cx="8.5" cy="11" r="2"/>
        <path d="M6 16c.5-1.5 1.8-2 2.5-2s2 .5 2.5 2"/>
        <path d="M13.5 10h5M13.5 13.5h4"/>
      </svg>`;
    case 'pin-voluntariado':
      return `<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <circle cx="12" cy="9" r="5" fill="rgba(74,222,128,0.2)"/>
        <path d="M9.5 13.5L8 21l4-2 4 2-1.5-7.5"/>
      </svg>`;
  }

  switch (categoria) {
    case 'accesorio':
      return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6.5" cy="14" r="3.5"/><circle cx="17.5" cy="14" r="3.5"/><path d="M10 14h4"/></svg>`;
    case 'objeto_sala':
      return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ffd43b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polygon points="12 3 14.8 8.8 21 9.7 16.5 14 17.6 20.2 12 17.2 6.4 20.2 7.5 14 3 9.7 9.2 8.8 12 3" fill="rgba(255,212,59,0.2)"/></svg>`;
    default:
      return `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#63c2ff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 4l4 2 4-2 4 3-2 4-2-1v10H8V10l-2 1-2-4z" fill="rgba(99,194,255,0.2)"/></svg>`;
  }
}

export interface SpritesItemCatalogo {
  readonly icono: string;
  readonly grande: string;
}

const RUTA_ACCESORIOS = '/recursos/accesorios';

const MAPA_SPRITES_ITEM: Readonly<Record<string, SpritesItemCatalogo>> = {
  'lentes-estudio': {
    icono: `${RUTA_ACCESORIOS}/lentes_icono.png`,
    grande: `${RUTA_ACCESORIOS}/lentes_grande.png`,
  },
  'gorra-ucab': {
    icono: `${RUTA_ACCESORIOS}/gorra_azul_icono.png`,
    grande: `${RUTA_ACCESORIOS}/gorra_azul_grande.png`,
  },
  'sueter-ingenieria': {
    icono: `${RUTA_ACCESORIOS}/sueter_ceinf_icono.png`,
    grande: `${RUTA_ACCESORIOS}/sueter_ceinf_grande.png`,
  },
  'chaqueta-guayana': {
    icono: `${RUTA_ACCESORIOS}/chaqueta_ucab_icono.png`,
    grande: `${RUTA_ACCESORIOS}/chaqueta_ucab_grande.png`,
  },
};

export function obtenerSpritesItem(codigo: string): SpritesItemCatalogo | null {
  return MAPA_SPRITES_ITEM[codigo] ?? null;
}

/**
 * Renderiza el sprite pixel-art real (versión 'icono' o 'grande') si existe PNG;
 * de lo contrario cae de forma limpia al ícono SVG.
 */
export function renderizarIconoItemHtml(
  codigo: string,
  categoria: string,
  tamano: 'icono' | 'grande' = 'icono'
): string {
  const sprites = obtenerSpritesItem(codigo);
  if (sprites) {
    const src = tamano === 'grande' ? sprites.grande : sprites.icono;
    const dim = tamano === 'grande' ? 'max-width:130px;max-height:112px;' : 'max-width:36px;max-height:36px;';
    return `<img src="${src}" alt="${codigo}" style="${dim}width:auto;height:auto;image-rendering:pixelated;display:block;object-fit:contain;" />`;
  }

  const svg = obtenerIconoItemSvg(codigo, categoria);
  if (tamano === 'grande') {
    return `<div style="transform:scale(2.4);display:flex;align-items:center;justify-content:center;">${svg}</div>`;
  }
  return svg;
}

export function obtenerNombreMinijuego(codigo: string): string {
  return NOMBRES_MINIJUEGO[codigo] ?? codigo;
}

function normalizarTexto(texto: string): string {
  return texto
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Función pura: filtra los ítems poseídos por categoría y texto de búsqueda sin mutar el arreglo.
 */
export function filtrarItemsInventario(
  items: readonly ItemInventarioCliente[],
  categoria: FiltroCategoria,
  busqueda: string
): readonly ItemInventarioCliente[] {
  const termino = normalizarTexto(busqueda);
  return items.filter((item) => {
    const coincideCategoria = categoria === 'todos' || item.categoria === categoria;
    const coincideTexto =
      termino.length === 0 || normalizarTexto(item.nombre).includes(termino);
    return coincideCategoria && coincideTexto;
  });
}

/**
 * Función pura: filtra y ordena el catálogo de la tienda (sin mutar la entrada).
 */
export function filtrarYOrdenarCatalogo(
  catalogo: readonly ItemCatalogoCliente[],
  categoria: FiltroCategoria,
  busqueda: string,
  orden: CriterioOrdenTienda
): readonly ItemCatalogoCliente[] {
  const termino = normalizarTexto(busqueda);
  const filtrados = catalogo.filter((item) => {
    // En la tienda se muestran ítems canjeables (ropa/accesorio/insignia); los objetos de sala se encuentran explorando
    if (categoria === 'todos' && item.categoria === 'objeto_sala') return false;
    const coincideCategoria = categoria === 'todos' || item.categoria === categoria;
    const coincideTexto =
      termino.length === 0 ||
      normalizarTexto(item.nombre).includes(termino) ||
      normalizarTexto(item.descripcion ?? '').includes(termino);
    return coincideCategoria && coincideTexto;
  });

  return [...filtrados].sort((a, b) => {
    switch (orden) {
      case 'precio-desc':
        return b.precio - a.precio;
      case 'nombre':
        return a.nombre.localeCompare(b.nombre, 'es');
      case 'precio-asc':
      default:
        return a.precio - b.precio;
    }
  });
}

/**
 * Función pura: filtra el historial de puntajes por código de minijuego.
 */
export function filtrarPuntajesPorMinijuego(
  puntajes: readonly PuntajeCliente[],
  codigoMinijuego: string
): readonly PuntajeCliente[] {
  if (codigoMinijuego === 'todos') return puntajes;
  return puntajes.filter((p) => p.minijuegoCodigo === codigoMinijuego);
}

/**
 * Función pura (reduce/filter): calcula métricas globales de la mochila e historial.
 */
export function calcularEstadisticasInventario(
  items: readonly ItemInventarioCliente[],
  catalogo: readonly ItemCatalogoCliente[],
  puntajes: readonly PuntajeCliente[]
): EstadisticasInventario {
  const totalPoseidos = items.length;
  const totalCatalogo = catalogo.length;
  const porcentajeColeccion =
    totalCatalogo === 0 ? 0 : Math.min(100, Math.round((totalPoseidos / totalCatalogo) * 100));

  const partidasJugadas = puntajes.length;
  const mejorPuntaje = puntajes.reduce(
    (maximo, actual) => (actual.puntaje > maximo ? actual.puntaje : maximo),
    0
  );
  const monedasGanadasHistorial = puntajes.reduce(
    (acumulado, actual) => acumulado + actual.monedasGanadas,
    0
  );

  return {
    totalPoseidos,
    totalCatalogo,
    porcentajeColeccion,
    partidasJugadas,
    mejorPuntaje,
    monedasGanadasHistorial,
  };
}

/**
 * Función pura: devuelve solo los accesorios que el jugador realmente posee o son gratuitos.
 */
export function obtenerAccesoriosDesbloqueados(
  items: readonly ItemInventarioCliente[],
  catalogo: readonly ItemCatalogoCliente[]
): readonly ItemCatalogoCliente[] {
  const codigosPoseidos = new Set(items.map((item) => item.codigo));
  return catalogo.filter(
    (item) =>
      item.categoria === 'accesorio' &&
      (codigosPoseidos.has(item.codigo) || item.precio === 0)
  );
}

/**
 * Datos de ejemplo basados exactamente en servidor/prisma/seed.ts.
 * Se usan únicamente en modo vista previa cuando el usuario navega como invitado o sin backend local.
 */
export const DATOS_VISTA_PREVIA_INVENTARIO: DatosInventarioApi = {
  monedas: 70,
  items: [
    {
      id: 'preview-1',
      codigo: 'camisa-ucab',
      nombre: 'Camisa Institucional UCAB',
      categoria: 'ropa',
      equipado: true,
    },
    {
      id: 'preview-2',
      codigo: 'lentes-estudio',
      nombre: 'Lentes de Lectura',
      categoria: 'accesorio',
      equipado: false,
    },
    {
      id: 'preview-3',
      codigo: 'carnet-dorado',
      nombre: 'Carnet Dorado de Biblioteca',
      categoria: 'objeto_sala',
      equipado: false,
    },
  ],
  catalogo: [
    {
      id: 'cat-1',
      codigo: 'camisa-ucab',
      nombre: 'Camisa Institucional UCAB',
      categoria: 'ropa',
      precio: 0,
      descripcion: 'Camisa clásica de bienvenida al campus Guayana.',
    },
    {
      id: 'cat-2',
      codigo: 'sueter-ingenieria',
      nombre: 'Suéter Ingeniería Informática',
      categoria: 'ropa',
      precio: 50,
      descripcion: 'Suéter oficial para las largas sesiones de programación.',
    },
    {
      id: 'cat-3',
      codigo: 'chaqueta-guayana',
      nombre: 'Chaqueta UCAB Guayana',
      categoria: 'ropa',
      precio: 80,
      descripcion: 'Chaqueta azul y amarilla edición especial del campus.',
    },
    {
      id: 'cat-4',
      codigo: 'lentes-estudio',
      nombre: 'Lentes de Lectura',
      categoria: 'accesorio',
      precio: 30,
      descripcion: 'Ideales para concentrarse en la Biblioteca Piso 2.',
    },
    {
      id: 'cat-5',
      codigo: 'gorra-ucab',
      nombre: 'Gorra Ucabista',
      categoria: 'accesorio',
      precio: 40,
      descripcion: 'Perfecta para caminar bajo el sol de Puerto Ordaz.',
    },
    {
      id: 'cat-6',
      codigo: 'carnet-dorado',
      nombre: 'Carnet Dorado de Biblioteca',
      categoria: 'objeto_sala',
      precio: 0,
      descripcion: 'Objeto coleccionable encontrado en la Biblioteca (Piso 2).',
    },
    {
      id: 'cat-7',
      codigo: 'pin-voluntariado',
      nombre: 'Pin de Voluntariado Guayana',
      categoria: 'objeto_sala',
      precio: 0,
      descripcion: 'Objeto coleccionable encontrado en Desarrollo Estudiantil.',
    },
  ],
  puntajesRecientes: [
    {
      minijuegoCodigo: 'biblioteca-salas',
      puntaje: 400,
      monedasGanadas: 40,
      jugadoEn: new Date(Date.now() - 1000 * 60 * 35).toISOString(),
    },
    {
      minijuegoCodigo: 'biblioteca-salas',
      puntaje: 500,
      monedasGanadas: 70,
      jugadoEn: new Date(Date.now() - 1000 * 60 * 60 * 5).toISOString(),
    },
  ],
};

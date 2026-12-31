import {
  CARACTER_CENSURA,
  CONJUNTO_PALABRAS_PROHIBIDAS,
  LONGITUD_MAXIMA_MENSAJE,
} from '../constantes/palabrasProhibidas';

// Resultado que devuelve el filtro (sin modificar el texto original)
export interface ResultadoFiltroChat {
  readonly textoOriginal: string;
  readonly textoFiltrado: string;
  readonly fueCensurado: boolean;
  readonly palabrasDetectadas: readonly string[];
  readonly totalCensuradas: number;
}

interface PalabraRevisada {
  readonly original: string;
  readonly limpia: string;
  readonly resultado: string;
  readonly censurada: boolean;
}

// Encadena varias funciones en orden (composición funcional usando reduce)
export function encadenar(...funciones: readonly ((texto: string) => string)[]) {
  return function (textoInicial: string): string {
    return funciones.reduce((texto, fn) => fn(texto), textoInicial);
  };
}

// 1. Funciones pequeñas y puras para limpiar el texto antes de revisarlo
function quitarEspaciosExtremos(texto: string): string {
  return texto.trim();
}

function quitarEspaciosDobles(texto: string): string {
  return texto.replace(/\s+/g, ' ');
}

function cortarLongitud(texto: string): string {
  return texto.slice(0, LONGITUD_MAXIMA_MENSAJE);
}

// Se juntan las tres funciones en una sola
export const limpiarTextoChat = encadenar(
  quitarEspaciosExtremos,
  quitarEspaciosDobles,
  cortarLongitud
);

// 2. Pasa una palabra a minúsculas sin tildes, pero mantiene la ñ
// (así 'coño' se detecta pero 'cono' no se censura)
export function normalizarPalabra(palabra: string): string {
  const sinEne = palabra.toLowerCase().replace(/ñ/g, '__ene__');
  const sinTildes = sinEne.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const conEne = sinTildes.replace(/__ene__/g, 'ñ');
  return conEne.replace(/[^a-zñ0-9]/g, '');
}

// 3. Reemplaza las letras por asteriscos pero deja los signos (ej: "huevón!" -> "******!")
function taparPalabra(palabra: string): string {
  return palabra.replace(/[A-Za-zÁÉÍÓÚáéíóúÜüÑñ0-9]+/g, (letras) => {
    return CARACTER_CENSURA.repeat(letras.length);
  });
}

// 4. Revisa una sola palabra y devuelve cómo queda
function revisarPalabra(palabra: string, listaNegra: ReadonlySet<string>): PalabraRevisada {
  const limpia = normalizarPalabra(palabra);
  const estaProhibida = limpia.length > 0 && listaNegra.has(limpia);

  if (estaProhibida) {
    return {
      original: palabra,
      limpia,
      resultado: taparPalabra(palabra),
      censurada: true,
    };
  } else {
    return {
      original: palabra,
      limpia,
      resultado: palabra,
      censurada: false,
    };
  }
}

// 5. Función principal: filtra el mensaje completo usando map, filter y reduce
export function filtrarMensajeChat(
  mensaje: string,
  listaNegra: ReadonlySet<string> = CONJUNTO_PALABRAS_PROHIBIDAS
): ResultadoFiltroChat {
  const textoLimpio = limpiarTextoChat(mensaje);

  if (textoLimpio === '') {
    return {
      textoOriginal: mensaje,
      textoFiltrado: '',
      fueCensurado: false,
      palabrasDetectadas: [],
      totalCensuradas: 0,
    };
  }

  // Revisa cada palabra por separado sin modificar el arreglo original
  const revisadas = textoLimpio.split(' ').map((palabra) => revisarPalabra(palabra, listaNegra));

  // Se queda solo con las que fueron censuradas
  const censuradas = revisadas.filter((p) => p.censurada);

  // Arma la lista de palabras detectadas sin repetir
  const palabrasDetectadas = censuradas.reduce<readonly string[]>((lista, p) => {
    if (lista.includes(p.limpia)) {
      return lista;
    } else {
      return [...lista, p.limpia];
    }
  }, []);

  // Vuelve a unir la oración ya filtrada
  const textoFiltrado = revisadas.reduce((oracion, p, index) => {
    if (index === 0) {
      return p.resultado;
    } else {
      return `${oracion} ${p.resultado}`;
    }
  }, '');

  return {
    textoOriginal: mensaje,
    textoFiltrado,
    fueCensurado: censuradas.length > 0,
    palabrasDetectadas,
    totalCensuradas: censuradas.length,
  };
}

// Atajos para usar directo cuando solo se necesita el texto o saber si tiene groserías
export function censurarMensaje(
  mensaje: string,
  listaNegra: ReadonlySet<string> = CONJUNTO_PALABRAS_PROHIBIDAS
): string {
  return filtrarMensajeChat(mensaje, listaNegra).textoFiltrado;
}

export function contienePalabraProhibida(
  mensaje: string,
  listaNegra: ReadonlySet<string> = CONJUNTO_PALABRAS_PROHIBIDAS
): boolean {
  return filtrarMensajeChat(mensaje, listaNegra).fueCensurado;
}

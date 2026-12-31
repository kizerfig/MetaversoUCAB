import {
  CARACTER_CENSURA,
  CONJUNTO_PALABRAS_PROHIBIDAS,
  LONGITUD_MAXIMA_MENSAJE,
} from '../constantes/palabrasProhibidas';

// Resultado inmutable producido por el filtro funcional de chat
export interface ResultadoFiltroChat {
  readonly textoOriginal: string;
  readonly textoFiltrado: string;
  readonly fueCensurado: boolean;
  readonly palabrasDetectadas: readonly string[];
  readonly totalCensuradas: number;
}

interface TokenEvaluado {
  readonly original: string;
  readonly normalizada: string;
  readonly resultado: string;
  readonly censurada: boolean;
}

type TransformadorTexto = (texto: string) => string;

const MARCADOR_ENE = '__ene__';

// Composición funcional (pipe) de izquierda a derecha usando reduce
export const encadenar = (
  ...funciones: readonly TransformadorTexto[]
): TransformadorTexto => {
  return (valorInicial: string): string =>
    funciones.reduce((acumulado, fn) => fn(acumulado), valorInicial);
};

// Funciones puras pequeñas para normalización de entrada
const recortarExtremos: TransformadorTexto = (texto) => texto.trim();

const colapsarEspacios: TransformadorTexto = (texto) =>
  texto.replace(/\s+/g, ' ');

const limitarLongitud: TransformadorTexto = (texto) =>
  texto.slice(0, LONGITUD_MAXIMA_MENSAJE);

// Función compuesta para preparar el texto del chat antes de evaluarlo
export const limpiarTextoChat: TransformadorTexto = encadenar(
  recortarExtremos,
  colapsarEspacios,
  limitarLongitud
);

// Normaliza una palabra a minúsculas sin tildes, pero conservando la 'ñ'
// para distinguir términos como 'coño' de 'cono'.
export const normalizarPalabra = (palabra: string): string =>
  palabra
    .toLowerCase()
    .replace(/ñ/g, MARCADOR_ENE)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(new RegExp(MARCADOR_ENE, 'g'), 'ñ')
    .replace(/[^a-zñ0-9]/g, '');

// Crea una cadena de asteriscos del mismo largo que la palabra núcleo
const generarCensura = (longitud: number): string =>
  CARACTER_CENSURA.repeat(Math.max(longitud, 1));

// Reemplaza únicamente las letras/números del token, preservando puntuación (ej. "idiota!" -> "******!")
const censurarTokenPreservandoPuntuacion = (token: string): string =>
  token.replace(/[A-Za-zÁÉÍÓÚáéíóúÜüÑñ0-9]+/g, (nucleo) =>
    generarCensura(nucleo.length)
  );

const evaluarToken = (
  token: string,
  listaNegra: ReadonlySet<string>
): TokenEvaluado => {
  const normalizada = normalizarPalabra(token);
  const censurada = normalizada.length > 0 && listaNegra.has(normalizada);

  return {
    original: token,
    normalizada,
    resultado: censurada ? censurarTokenPreservandoPuntuacion(token) : token,
    censurada,
  };
};

// Función pura principal: recibe un mensaje y devuelve el resultado inmutable del filtrado
export const filtrarMensajeChat = (
  mensaje: string,
  listaNegra: ReadonlySet<string> = CONJUNTO_PALABRAS_PROHIBIDAS
): ResultadoFiltroChat => {
  const textoLimpio = limpiarTextoChat(mensaje);

  if (textoLimpio.length === 0) {
    return {
      textoOriginal: mensaje,
      textoFiltrado: '',
      fueCensurado: false,
      palabrasDetectadas: [],
      totalCensuradas: 0,
    };
  }

  const tokensEvaluados: readonly TokenEvaluado[] = textoLimpio
    .split(' ')
    .map((token) => evaluarToken(token, listaNegra));

  const tokensCensurados: readonly TokenEvaluado[] = tokensEvaluados.filter(
    (token) => token.censurada
  );

  const palabrasDetectadas: readonly string[] = tokensCensurados.reduce<
    readonly string[]
  >(
    (unicas, token) =>
      unicas.includes(token.normalizada)
        ? unicas
        : [...unicas, token.normalizada],
    []
  );

  const textoFiltrado: string = tokensEvaluados.reduce(
    (oracion, token, indice) =>
      indice === 0 ? token.resultado : `${oracion} ${token.resultado}`,
    ''
  );

  return {
    textoOriginal: mensaje,
    textoFiltrado,
    fueCensurado: tokensCensurados.length > 0,
    palabrasDetectadas,
    totalCensuradas: tokensCensurados.length,
  };
};

export const censurarMensaje = (
  mensaje: string,
  listaNegra: ReadonlySet<string> = CONJUNTO_PALABRAS_PROHIBIDAS
): string => filtrarMensajeChat(mensaje, listaNegra).textoFiltrado;

export const contienePalabraProhibida = (
  mensaje: string,
  listaNegra: ReadonlySet<string> = CONJUNTO_PALABRAS_PROHIBIDAS
): boolean => filtrarMensajeChat(mensaje, listaNegra).fueCensurado;

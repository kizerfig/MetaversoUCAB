// Constantes y lista negra para el filtro del chat

export const CARACTER_CENSURA = '*';
export const LONGITUD_MAXIMA_MENSAJE = 200;

// Lista inmutable de palabras prohibidas (en minúsculas y sin tildes, conservando la ñ)
export const PALABRAS_PROHIBIDAS = [
  'idiota',
  'estupido',
  'estupida',
  'imbecil',
  'tonto',
  'tonta',
  'bobo',
  'boba',
  'bruto',
  'bruta',
  'maldito',
  'maldita',
  'basura',
  'inutil',
  'tarado',
  'tarada',
  'baboso',
  'babosa',
  'cabron',
  'pendejo',
  'pendeja',
  'mierda',
  'carajo',
  'coño',
  'joder',
  'puta',
  'puto',
  'marico',
  'marica',
  'mamaguevo',
  'verga',
  'gafo',
  'gafa',
  'mmg',
  'hdp',
  'wtf',
  'huevon',
  'huevonada',
  'guevonada',
  'perra',
  'fuck',
  'pinga',
  'pene',
  'dick',
] as const;

export type PalabraProhibida = (typeof PALABRAS_PROHIBIDAS)[number];

// Set de solo lectura para buscar rápido si una palabra está prohibida
export const CONJUNTO_PALABRAS_PROHIBIDAS: ReadonlySet<string> = new Set(PALABRAS_PROHIBIDAS);

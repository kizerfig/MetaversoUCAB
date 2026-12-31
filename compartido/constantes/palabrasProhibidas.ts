// Lista negra inmutable y constantes compartidas para el filtro funcional del chat

export const CARACTER_CENSURA = '*' as const;

export const LONGITUD_MAXIMA_MENSAJE = 200 as const;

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

export const CONJUNTO_PALABRAS_PROHIBIDAS: ReadonlySet<string> = new Set(
  PALABRAS_PROHIBIDAS
);

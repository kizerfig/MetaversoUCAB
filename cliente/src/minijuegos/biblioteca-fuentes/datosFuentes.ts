// Dataset inmutable de fuentes académicas y no confiables para el minijuego ODS 4

export const CODIGO_MINIJUEGO_FUENTES = 'detector-fuentes' as const;

export type TipoFuente =
  | 'articulo-arbitrado'
  | 'tesis'
  | 'repositorio'
  | 'libro-editorial'
  | 'blog-sin-autor'
  | 'red-social'
  | 'noticia-falsa'
  | 'wiki-sin-citas'
  | 'foro';

// Estructura inmutable de cada ficha que evalúa el estudiante
export interface FuenteAcademica {
  readonly id: string;
  readonly titulo: string;
  readonly autor: string;
  readonly fecha: string;
  readonly origen: string;
  readonly tipo: TipoFuente;
  readonly resumen: string;
  readonly pistas: readonly string[];
  readonly esConfiable: boolean;
  readonly explicacion: string;
}

// 10 fuentes variadas (5 académicas confiables y 5 no confiables)
export const CATALOGO_FUENTES: readonly FuenteAcademica[] = [
  {
    id: 'f-01',
    titulo: 'Educación superior digital y equidad en Latinoamérica (2020–2025)',
    autor: 'Dra. Elena Márquez y Dr. Carlos Pinto',
    fecha: '2025',
    origen: 'Revista Venezolana de Educación (Scielo) · DOI: 10.1234/rve.2025.18',
    tipo: 'articulo-arbitrado',
    resumen:
      'Estudio cuantitativo revisado por pares sobre el acceso a plataformas virtuales en 12 universidades de la región.',
    pistas: ['Tiene autores identificables', 'Publicado en revista arbitrada', 'Incluye DOI verificable'],
    esConfiable: true,
    explicacion:
      'Es confiable: proviene de una revista científica indexada (Scielo), cuenta con revisión por pares, autores identificados y DOI.',
  },
  {
    id: 'f-02',
    titulo: '¡¡ESTUDIOS SECRETOS demuestran que dormir 2 horas te hace genio!!',
    autor: 'Sin autor',
    fecha: 'Sin fecha',
    origen: 'super-curiosidades-viral.xyz',
    tipo: 'noticia-falsa',
    resumen:
      'Un doctor anónimo descubrió un truco increíble que las universidades no quieren que sepas. ¡Comparte antes de que lo borren!',
    pistas: ['Titular sensacionalista', 'Sin autor ni fecha', 'No cita ninguna investigación real'],
    esConfiable: false,
    explicacion:
      'No es confiable: usa tono sensacionalista, carece de autor, fecha y respaldo científico verificable.',
  },
  {
    id: 'f-03',
    titulo: 'Implementación de arquitecturas web seguras en laboratorios universitarios',
    autor: 'Ing. Sofía Delgado (Tutora: Prof. Noraimar Mora)',
    fecha: '2026',
    origen: 'Repositorio Institucional UCAB Guayana (saber.ucab.edu.ve)',
    tipo: 'tesis',
    resumen:
      'Trabajo especial de grado aprobado por la Escuela de Ingeniería Informática con pruebas reproducibles y bibliografía APA 7.',
    pistas: ['Dominio universitario (.edu.ve)', 'Evaluado por jurado académico', 'Bibliografía completa'],
    esConfiable: true,
    explicacion:
      'Es confiable: es una tesis avalada por un jurado en el repositorio institucional oficial de la UCAB.',
  },
  {
    id: 'f-04',
    titulo: 'Cadena de WhatsApp: "El café cura todas las enfermedades de la vista"',
    autor: 'Reenviado muchas veces',
    fecha: '2026',
    origen: 'Grupo de chat vecinal',
    tipo: 'red-social',
    resumen:
      'Me lo mandó la prima de un enfermero. Toma tres tazas antes del examen para no necesitar lentes nunca más.',
    pistas: ['Origen anónimo en mensajería', 'Sin evidencia médica', 'Lenguaje de rumor'],
    esConfiable: false,
    explicacion:
      'No es confiable: las cadenas de mensajería no pasan por verificación científica y suelen difundir desinformación.',
  },
  {
    id: 'f-05',
    titulo: 'Informe de seguimiento de la educación en el mundo: tecnología y aprendizaje',
    autor: 'Organización de las Naciones Unidas para la Educación (UNESCO)',
    fecha: '2024',
    origen: 'unesco.org · Publicaciones oficiales ODS 4',
    tipo: 'repositorio',
    resumen:
      'Reporte global con indicadores estadísticos verificables sobre alfabetización digital, cobertura escolar y calidad docente.',
    pistas: ['Organismo internacional oficial', 'Metodología documentada', 'Datos estadísticos abiertos'],
    esConfiable: true,
    explicacion:
      'Es confiable: proviene de un organismo internacional reconocido con datos verificables y metodología transparente.',
  },
  {
    id: 'f-06',
    titulo: 'Todo sobre inteligencia artificial (copiado de un foro sin referencias)',
    autor: 'Usuario @gamer99',
    fecha: '2023',
    origen: 'blog-tareas-faciles.blogspot.com',
    tipo: 'blog-sin-autor',
    resumen:
      'Aquí puse lo que yo creo que es la IA y unas frases que encontré por internet para pasar el trabajo rápido.',
    pistas: ['Autor anónimo con apodo', 'Basado solo en opinión personal', 'Cero referencias bibliográficas'],
    esConfiable: false,
    explicacion:
      'No es confiable: un blog personal anónimo sin referencias no sirve como fuente para un trabajo académico.',
  },
  {
    id: 'f-07',
    titulo: 'Ingeniería de Software: un enfoque práctico (9.ª edición)',
    autor: 'Roger S. Pressman y Bruce R. Maxim',
    fecha: '2021',
    origen: 'Editorial McGraw-Hill Interamericana · ISBN: 978-1-4562-8421-3',
    tipo: 'libro-editorial',
    resumen:
      'Libro de texto universitario con procesos de calidad, pruebas, diseño y mantenimiento de sistemas de software.',
    pistas: ['Editorial académica reconocida', 'Tiene ISBN y edición', 'Autores expertos en el área'],
    esConfiable: true,
    explicacion:
      'Es confiable: es un libro de texto de una editorial académica reconocida con ISBN y autores de amplia trayectoria.',
  },
  {
    id: 'f-08',
    titulo: 'Resumen editable de "Energías renovables" (aviso: faltan citas)',
    autor: 'Editores anónimos',
    fecha: 'Última edición hace 12 minutos',
    origen: 'enciclopedia-libre-ejemplo.org (sin referencias verificadas)',
    tipo: 'wiki-sin-citas',
    resumen:
      'Cualquier persona puede cambiar los números de este artículo en cualquier momento. La página muestra una alerta de falta de fuentes.',
    pistas: ['Contenido editable por cualquiera', 'Banner de "faltan referencias"', 'Sin revisión editorial'],
    esConfiable: false,
    explicacion:
      'No es confiable como cita directa: aunque sirve para leer un panorama inicial, al no tener referencias verificadas no debe citarse académicamente.',
  },
  {
    id: 'f-09',
    titulo: 'Patrones de concurrencia en aplicaciones web en tiempo real',
    autor: 'Dr. Luis Herrera y MSc. Ana Rivas',
    fecha: '2024',
    origen: 'IEEE Xplore · Conferencia Latinoamericana de Informática',
    tipo: 'articulo-arbitrado',
    resumen:
      'Compara estrategias de transacciones y colas secuenciales para evitar condiciones de carrera en sistemas multijugador.',
    pistas: ['Indexado en IEEE Xplore', 'Presentado en congreso revisado', 'Resultados reproducibles'],
    esConfiable: true,
    explicacion:
      'Es confiable: IEEE Xplore es una base de datos académica de primer nivel cuyos artículos pasan por revisión técnica.',
  },
  {
    id: 'f-10',
    titulo: 'Hilo en foro: "La fórmula secreta para aprobar cálculo sin estudiar"',
    autor: 'anonimo_2025',
    fecha: '2025',
    origen: 'foro-respuestas-rapidas.net',
    tipo: 'foro',
    resumen:
      'Mi amigo dice que si solo lees el título del libro la noche anterior te eximen automáticamente. Fuente: créeme.',
    pistas: ['Sin respaldo ni verificación', 'Comentario informal en foro', 'Promesas poco realistas'],
    esConfiable: false,
    explicacion:
      'No es confiable: es una opinión informal en un foro abierto sin ninguna evidencia ni autoridad académica.',
  },
] as const;

export const TOTAL_FUENTES_POR_PARTIDA = 6;

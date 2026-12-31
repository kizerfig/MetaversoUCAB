import { AnnotationFactory, AnnotationKind } from '@aspectjs/common';

// Fábrica de anotaciones POA para nuestro proyecto
const fabrica = new AnnotationFactory('metaverso-ucab');

// Anotación para registrar en consola qué acción se ejecutó y si salió bien o falló
export const Auditable = fabrica.create(
  AnnotationKind.METHOD,
  'Auditable',
  function Auditable(accion: string = 'operacion') {}
);

// Anotación para medir cuánto tarda en ejecutarse un método (en milisegundos)
export const MedirTiempo = fabrica.create(
  AnnotationKind.METHOD,
  'MedirTiempo',
  function MedirTiempo(etiqueta: string = '', umbralMs: number = 0) {}
);

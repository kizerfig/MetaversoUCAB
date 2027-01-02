import { CategoriaAcopio, DonacionAcopio } from './datosDonaciones';

/**
 * Módulo de Programación Funcional Pura para "Kits Solidarios UCAB" (ODS 3 / ODS 10).
 * - Transparencia referencial e inmutabilidad: ninguna función muta arreglos ni estado externo.
 * - Composición de reglas como predicados puros con map / filter / reduce.
 */

export type ReglaAptitud = (donacion: Readonly<DonacionAcopio>) => string | null;

export interface ResultadoClasificacion {
  readonly donacionId: string;
  readonly nombre: string;
  readonly categoriaCorrecta: CategoriaAcopio;
  readonly categoriaElegida: CategoriaAcopio;
  readonly acierto: boolean;
  readonly motivosDescarte: readonly string[];
  readonly explicacion: string;
}

export interface ResumenRondaKits {
  readonly totalDonaciones: number;
  readonly aciertos: number;
  readonly errores: number;
  readonly aciertosOds3: number;
  readonly aciertosOds10: number;
  readonly aciertosDescarte: number;
  readonly precisionPorcentaje: number;
  readonly puntajeTotal: number;
  readonly monedasGanadas: number;
}

// --- Reglas individuales de inspección como funciones puras ---

export const validarEmpaqueSellado: ReglaAptitud = (d) =>
  d.empaqueSellado ? null : 'Empaque abierto, roto o dañado.';

export const validarVigenciaInsumo: ReglaAptitud = (d) =>
  d.estaVencido ? 'Producto vencido o en mal estado.' : null;

export const validarEtiquetaLegible: ReglaAptitud = (d) =>
  d.etiquetaLegible ? null : 'Etiqueta ilegible o producto comprometido.';

export const REGLAS_APTITUD_ACOPIO: readonly ReglaAptitud[] = [
  validarEmpaqueSellado,
  validarVigenciaInsumo,
  validarEtiquetaLegible,
];

export const auditarAptitudDonacion = (
  donacion: Readonly<DonacionAcopio>,
  reglas: readonly ReglaAptitud[] = REGLAS_APTITUD_ACOPIO
): readonly string[] =>
  reglas
    .map((regla) => regla(donacion))
    .filter((motivo): motivo is string => motivo !== null);

export const esDonacionApta = (donacion: Readonly<DonacionAcopio>): boolean =>
  auditarAptitudDonacion(donacion).length === 0;

export const obtenerCategoriaCorrecta = (
  donacion: Readonly<DonacionAcopio>
): CategoriaAcopio => {
  if (!esDonacionApta(donacion)) return 'descartar';
  return donacion.areaOriginal === 'salud' ? 'ods-3' : 'ods-10';
};

export const evaluarClasificacion = (
  donacion: Readonly<DonacionAcopio>,
  categoriaElegida: CategoriaAcopio
): ResultadoClasificacion => {
  const motivosDescarte = auditarAptitudDonacion(donacion);
  const categoriaCorrecta = obtenerCategoriaCorrecta(donacion);
  const acierto = categoriaCorrecta === categoriaElegida;

  return {
    donacionId: donacion.id,
    nombre: donacion.nombre,
    categoriaCorrecta,
    categoriaElegida,
    acierto,
    motivosDescarte,
    explicacion: donacion.explicacion,
  };
};

/**
 * Selecciona una ronda inmutable de 12 donaciones:
 * exactamente 4 de ODS 3, 4 de ODS 10 y 4 de Descartar, para que las 3 cajas
 * se vayan llenando y se cierren con cinta al completarse.
 */
export const seleccionarRondaDonaciones = (
  catalogo: readonly DonacionAcopio[],
  cuotaPorCaja = 4,
  aleatorio: () => number = Math.random
): readonly DonacionAcopio[] => {
  const barajar = (lista: readonly DonacionAcopio[]): readonly DonacionAcopio[] =>
    [...lista]
      .map((item) => ({ item, orden: aleatorio() }))
      .sort((a, b) => a.orden - b.orden)
      .map((par) => par.item);

  const ods3 = barajar(catalogo.filter((d) => obtenerCategoriaCorrecta(d) === 'ods-3')).slice(
    0,
    cuotaPorCaja
  );
  const ods10 = barajar(catalogo.filter((d) => obtenerCategoriaCorrecta(d) === 'ods-10')).slice(
    0,
    cuotaPorCaja
  );
  const descartar = barajar(
    catalogo.filter((d) => obtenerCategoriaCorrecta(d) === 'descartar')
  ).slice(0, cuotaPorCaja);

  return barajar([...ods3, ...ods10, ...descartar]);
};

/**
 * Calcula métricas finales usando filter + map + reduce.
 * - 10 puntos y 10 monedas por acierto (+20 monedas de bono si logras 12/12).
 */
export const calcularResumenRondaKits = (
  resultados: readonly ResultadoClasificacion[]
): ResumenRondaKits => {
  const totalDonaciones = resultados.length;
  const aciertos = resultados.filter((r) => r.acierto).length;
  const errores = totalDonaciones - aciertos;

  const aciertosOds3 = resultados.filter(
    (r) => r.acierto && r.categoriaCorrecta === 'ods-3'
  ).length;
  const aciertosOds10 = resultados.filter(
    (r) => r.acierto && r.categoriaCorrecta === 'ods-10'
  ).length;
  const aciertosDescarte = resultados.filter(
    (r) => r.acierto && r.categoriaCorrecta === 'descartar'
  ).length;

  const puntajeTotal = resultados
    .map((r): number => (r.acierto ? 10 : 0))
    .reduce((acum, pts) => acum + pts, 0);

  const precisionPorcentaje =
    totalDonaciones === 0 ? 0 : Math.round((aciertos / totalDonaciones) * 100);

  const monedasBase = aciertos * 10;
  const bonoPerfecto = totalDonaciones > 0 && aciertos === totalDonaciones ? 20 : 0;
  const monedasGanadas = monedasBase + bonoPerfecto;

  return {
    totalDonaciones,
    aciertos,
    errores,
    aciertosOds3,
    aciertosOds10,
    aciertosDescarte,
    precisionPorcentaje,
    puntajeTotal,
    monedasGanadas,
  };
};

export const ETIQUETA_CATEGORIA_ACOPIO: Readonly<Record<CategoriaAcopio, string>> = {
  'ods-3': 'Salud y Bienestar (ODS 3)',
  'ods-10': 'Apoyo Social (ODS 10)',
  descartar: 'Descartar (No apto)',
};

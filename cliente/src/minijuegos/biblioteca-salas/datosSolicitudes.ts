export interface PerfilPixelEstudiante {
  readonly id: string;
  readonly piel: string;
  readonly sombraPiel: string;
  readonly cabello: string;
  readonly brilloCabello: string;
  readonly colorOjos: string;
  readonly estiloCabello: 'spiky' | 'largo' | 'rizado' | 'moño' | 'gorra';
  readonly ropa: string;
  readonly sombraRopa: string;
  readonly detalleRopa: string;
  readonly tipoPrenda: 'hoodie' | 'camisa-ucab' | 'formal' | 'franela';
  readonly lentes: boolean;
  readonly barba: boolean;
  readonly audifonosCuello: boolean;
  readonly carnetColgado: boolean;
}

export type TipoDocumento = 'carnet-ucab' | 'cedula-identidad';

export interface DocumentoPresentado {
  readonly tipo: TipoDocumento;
  readonly cedula: string; // Formato real: 'CI. 31685746'
  readonly apellidosNombres: string; // Formato real UCAB: 'Cova Ramírez, Jean Paul'
  readonly carrera: string;
  readonly rolSede: string; // Oficial: 'Estudiante - Guayana'
  readonly anioVencimiento: number; // Vigente si >= 2027 (ej. 2030)
  readonly rombosAutenticos: boolean; // Los 3 hexágonos Amarillo-Azul-Verde de la UCAB
  readonly retratoDocumento: PerfilPixelEstudiante;
}

export interface PlanillaReserva {
  readonly numeroPlanilla: string;
  readonly fechaSolicitud: string;
  readonly apellidosNombres: string;
  readonly cedulaDeclarada: string;
  readonly carrera: string;
  readonly salaSolicitada: string;
  readonly cantidadEstudiantes: number;
  readonly motivo: string;
}

export interface SolicitudSala {
  readonly id: string;
  readonly dialogoInicial: string;
  readonly dialogoInterrogatorio: string;
  readonly dialogoAprobado: string;
  readonly dialogoRechazado: string;
  readonly retratoVentanilla: PerfilPixelEstudiante;
  readonly planilla: PlanillaReserva;
  readonly documento: DocumentoPresentado;
}

export const FECHA_TURNO_ACTUAL = '30.12.2026';
export const ANIO_MINIMO_VIGENTE = 2027;

export const PERFILES_UCAB: Readonly<Record<string, PerfilPixelEstudiante>> = {
  jeanpaul: {
    id: 'jeanpaul',
    piel: '#e2a977',
    sombraPiel: '#b97e4e',
    cabello: '#1e1916',
    brilloCabello: '#443a34',
    colorOjos: '#2b1d12',
    estiloCabello: 'spiky',
    ropa: '#0c2340',
    sombraRopa: '#061326',
    detalleRopa: '#eab308',
    tipoPrenda: 'camisa-ucab',
    lentes: false,
    barba: false,
    audifonosCuello: false,
    carnetColgado: true,
  },
  maria: {
    id: 'maria',
    piel: '#f4c79c',
    sombraPiel: '#cf986a',
    cabello: '#362016',
    brilloCabello: '#633d2b',
    colorOjos: '#1e3a8a',
    estiloCabello: 'largo',
    ropa: '#0284c7',
    sombraRopa: '#0369a1',
    detalleRopa: '#fde047',
    tipoPrenda: 'hoodie',
    lentes: true,
    barba: false,
    audifonosCuello: false,
    carnetColgado: true,
  },
  carlos: {
    id: 'carlos',
    piel: '#c88851',
    sombraPiel: '#9c6130',
    cabello: '#171412',
    brilloCabello: '#38322e',
    colorOjos: '#1c1917',
    estiloCabello: 'spiky',
    ropa: '#b85d3b',
    sombraRopa: '#8a3f23',
    detalleRopa: '#f8fafc',
    tipoPrenda: 'franela',
    lentes: false,
    barba: true,
    audifonosCuello: false,
    carnetColgado: false,
  },
  andres: {
    id: 'andres',
    piel: '#e6b17e',
    sombraPiel: '#bc8452',
    cabello: '#4a2c18',
    brilloCabello: '#784a2a',
    colorOjos: '#14532d',
    estiloCabello: 'spiky',
    ropa: '#15803d',
    sombraRopa: '#14532d',
    detalleRopa: '#fef08a',
    tipoPrenda: 'franela',
    lentes: false,
    barba: false,
    audifonosCuello: true,
    carnetColgado: true,
  },
  sofia: {
    id: 'sofia',
    piel: '#f8d5b4',
    sombraPiel: '#d4a67d',
    cabello: '#7c2d12',
    brilloCabello: '#b45309',
    colorOjos: '#3b0764',
    estiloCabello: 'rizado',
    ropa: '#6d28d9',
    sombraRopa: '#4c1d95',
    detalleRopa: '#fde047',
    tipoPrenda: 'hoodie',
    lentes: true,
    barba: false,
    audifonosCuello: false,
    carnetColgado: false,
  },
  luis: {
    id: 'luis',
    piel: '#965d30',
    sombraPiel: '#6e3f1b',
    cabello: '#121316',
    brilloCabello: '#334155',
    colorOjos: '#0f172a',
    estiloCabello: 'spiky',
    ropa: '#1e293b',
    sombraRopa: '#0f172a',
    detalleRopa: '#38bdf8',
    tipoPrenda: 'camisa-ucab',
    lentes: false,
    barba: true,
    audifonosCuello: false,
    carnetColgado: true,
  },
  gabriel: {
    id: 'gabriel',
    piel: '#e4b684',
    sombraPiel: '#ba8956',
    cabello: '#1e242b',
    brilloCabello: '#475569',
    colorOjos: '#1e3a8a',
    estiloCabello: 'spiky',
    ropa: '#1e293b',
    sombraRopa: '#0f172a',
    detalleRopa: '#eab308',
    tipoPrenda: 'formal',
    lentes: true,
    barba: false,
    audifonosCuello: false,
    carnetColgado: true,
  },
  diego: {
    id: 'diego',
    piel: '#efc292',
    sombraPiel: '#c49362',
    cabello: '#232020',
    brilloCabello: '#4a4545',
    colorOjos: '#0f172a',
    estiloCabello: 'gorra',
    ropa: '#0284c7',
    sombraRopa: '#0c4a6e',
    detalleRopa: '#eab308',
    tipoPrenda: 'hoodie',
    lentes: false,
    barba: false,
    audifonosCuello: true,
    carnetColgado: true,
  },
  valeria: {
    id: 'valeria',
    piel: '#f5cda7',
    sombraPiel: '#cc9c72',
    cabello: '#1c1613',
    brilloCabello: '#473932',
    colorOjos: '#7c2d12',
    estiloCabello: 'moño',
    ropa: '#0c2340',
    sombraRopa: '#061326',
    detalleRopa: '#eab308',
    tipoPrenda: 'camisa-ucab',
    lentes: false,
    barba: false,
    audifonosCuello: false,
    carnetColgado: false,
  },
};

/**
 * 8 turnos del mostrador de Biblioteca UCAB Guayana con el formato exacto del Carnet UCAB real.
 */
export const SOLICITUDES_BASE: readonly SolicitudSala[] = [
  {
    id: 'sol-1',
    dialogoInicial: '¡Buenas! Somos 4 de Informática para repasar Tópicos en el Cubículo 4.',
    dialogoInterrogatorio: 'Mi carnet vence en 2030 y todos mis datos de Guayana están en orden.',
    dialogoAprobado: '¡Fino, gracias! Vamos directo a programar.',
    dialogoRechazado: '¿Por qué me rebotas si mi carnet UCAB vence en 2030 y todo coincide?',
    retratoVentanilla: PERFILES_UCAB.jeanpaul,
    planilla: {
      numeroPlanilla: 'BIB-041',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Cova Ramírez, Jean Paul',
      cedulaDeclarada: 'CI. 31685746',
      carrera: 'Ingeniería Informática',
      salaSolicitada: 'Cubículo Grupal 04',
      cantidadEstudiantes: 4,
      motivo: 'Proyecto Metaverso UCAB',
    },
    documento: {
      tipo: 'carnet-ucab',
      cedula: 'CI. 31685746',
      apellidosNombres: 'Cova Ramírez, Jean Paul',
      carrera: 'Ingeniería Informática',
      rolSede: 'Estudiante - Guayana',
      anioVencimiento: 2030,
      rombosAutenticos: true,
      retratoDocumento: PERFILES_UCAB.jeanpaul,
    },
  },
  {
    id: 'sol-2',
    dialogoInicial: 'Chamo, dejé el carnet en el carro en el estacionamiento, pero ten mi cédula.',
    dialogoInterrogatorio: '¡Cónchale! Es solo una horita para terminar una lámina, hazme la segunda...',
    dialogoAprobado: '¡Coronamos! Nadie se dio cuenta.',
    dialogoRechazado: 'Está bien, voy corriendo al estacionamiento por el carnet UCAB.',
    retratoVentanilla: PERFILES_UCAB.carlos,
    planilla: {
      numeroPlanilla: 'BIB-042',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Ruiz Méndez, Carlos E.',
      cedulaDeclarada: 'CI. 30451892',
      carrera: 'Ingeniería Industrial',
      salaSolicitada: 'Cubículo Grupal 02',
      cantidadEstudiantes: 3,
      motivo: 'Práctica Operaciones',
    },
    documento: {
      tipo: 'cedula-identidad',
      cedula: 'CI. 30451892',
      apellidosNombres: 'Ruiz Méndez, Carlos E.',
      carrera: 'República Bolivariana',
      rolSede: 'Cédula Laminada',
      anioVencimiento: 2031,
      rombosAutenticos: false,
      retratoDocumento: PERFILES_UCAB.carlos,
    },
  },
  {
    id: 'sol-3',
    dialogoInicial: 'Buenas, vengo con mi grupo de Comunicación a grabar un guion en el Cubículo 1.',
    dialogoInterrogatorio: 'Eh... sí, ese carnet es el viejo que venció en 2025, no he buscado el nuevo.',
    dialogoAprobado: '¡Uf! Pensé que me iban a rebotar por la fecha de vencimiento.',
    dialogoRechazado: 'Rayos, pasaré por Control de Estudios a renovar el carnet.',
    retratoVentanilla: PERFILES_UCAB.andres,
    planilla: {
      numeroPlanilla: 'BIB-043',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Morales Díaz, Andrés',
      cedulaDeclarada: 'CI. 29812440',
      carrera: 'Comunicación Social',
      salaSolicitada: 'Cubículo Grupal 01',
      cantidadEstudiantes: 3,
      motivo: 'Guion Documental ODS',
    },
    documento: {
      tipo: 'carnet-ucab',
      cedula: 'CI. 29812440',
      apellidosNombres: 'Morales Díaz, Andrés',
      carrera: 'Comunicación Social',
      rolSede: 'Estudiante - Guayana',
      anioVencimiento: 2025,
      rombosAutenticos: true,
      retratoDocumento: PERFILES_UCAB.andres,
    },
  },
  {
    id: 'sol-4',
    dialogoInicial: 'Holaaa, ¿me prestas la llave de la Sala 5? Aquí te dejo el carnet.',
    dialogoInterrogatorio: 'Bueno sí, es el carnet de mi amigo Luis... ¡pero él ya viene subiendo!',
    dialogoAprobado: '¡Jajaja funcionó! Ya le aviso a Luis.',
    dialogoRechazado: 'Está bien, espero a que suba Luis para que pida la sala él.',
    retratoVentanilla: PERFILES_UCAB.sofia,
    planilla: {
      numeroPlanilla: 'BIB-044',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Silva Torres, Sofía V.',
      cedulaDeclarada: 'CI. 31209844',
      carrera: 'Administración',
      salaSolicitada: 'Cubículo Grupal 05',
      cantidadEstudiantes: 2,
      motivo: 'Exposición Finanzas',
    },
    documento: {
      tipo: 'carnet-ucab',
      cedula: 'CI. 30998112',
      apellidosNombres: 'Gómez Rivas, Luis A.',
      carrera: 'Administración',
      rolSede: 'Estudiante - Guayana',
      anioVencimiento: 2029,
      rombosAutenticos: true,
      retratoDocumento: PERFILES_UCAB.luis,
    },
  },
  {
    id: 'sol-5',
    dialogoInicial: 'Buenas tardes. Cinco estudiantes de Derecho para preparar simulacro ODS 16.',
    dialogoInterrogatorio: 'Puede verificar: carnet vigente hasta 2029 y los 3 rombos oficiales UCAB.',
    dialogoAprobado: 'Muchas gracias, entregaremos el cubículo limpio y a tiempo.',
    dialogoRechazado: 'Disculpe, pero todos nuestros datos cumplen el reglamento de biblioteca.',
    retratoVentanilla: PERFILES_UCAB.gabriel,
    planilla: {
      numeroPlanilla: 'BIB-045',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Hernández Gil, Gabriel',
      cedulaDeclarada: 'CI. 30774512',
      carrera: 'Derecho',
      salaSolicitada: 'Cubículo Grupal 03',
      cantidadEstudiantes: 5,
      motivo: 'Simulacro ODS 16',
    },
    documento: {
      tipo: 'carnet-ucab',
      cedula: 'CI. 30774512',
      apellidosNombres: 'Hernández Gil, Gabriel',
      carrera: 'Derecho',
      rolSede: 'Estudiante - Guayana',
      anioVencimiento: 2029,
      rombosAutenticos: true,
      retratoDocumento: PERFILES_UCAB.gabriel,
    },
  },
  {
    id: 'sol-6',
    dialogoInicial: 'Pana, dame el Cubículo 6 para mí solo que afuera en las mesas están hablando duro.',
    dialogoInterrogatorio: '¿Cómo que mínimo 2 personas? Si yo estudio mejor encerrado solo...',
    dialogoAprobado: '¡Uf, un cubículo entero para mí solo!',
    dialogoRechazado: 'Bueno, me iré a las mesas de lectura general.',
    retratoVentanilla: PERFILES_UCAB.diego,
    planilla: {
      numeroPlanilla: 'BIB-046',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Torres Peña, Diego A.',
      cedulaDeclarada: 'CI. 31904110',
      carrera: 'Ingeniería Civil',
      salaSolicitada: 'Cubículo Grupal 06',
      cantidadEstudiantes: 1,
      motivo: 'Estudio Individual',
    },
    documento: {
      tipo: 'carnet-ucab',
      cedula: 'CI. 31904110',
      apellidosNombres: 'Torres Peña, Diego A.',
      carrera: 'Ingeniería Civil',
      rolSede: 'Estudiante - Guayana',
      anioVencimiento: 2030,
      rombosAutenticos: true,
      retratoDocumento: PERFILES_UCAB.diego,
    },
  },
  {
    id: 'sol-7',
    dialogoInicial: '¡Hola! Mandé a plastificar este carnet hoy mismo. Somos 4 para el Cubículo 2.',
    dialogoInterrogatorio: '¿Dice "Estudiante - Guayaba" y los rombos están morados?! Me estafaron...',
    dialogoAprobado: '¡Menos mal ni miraste los rombos de arriba!',
    dialogoRechazado: 'Qué vergüenza, iré a sacar el carnet original en la universidad.',
    retratoVentanilla: PERFILES_UCAB.valeria,
    planilla: {
      numeroPlanilla: 'BIB-047',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Mendoza Lara, Valeria',
      cedulaDeclarada: 'CI. 31550998',
      carrera: 'Contaduría Pública',
      salaSolicitada: 'Cubículo Grupal 02',
      cantidadEstudiantes: 4,
      motivo: 'Parcial Auditoría',
    },
    documento: {
      tipo: 'carnet-ucab',
      cedula: 'CI. 31550998',
      apellidosNombres: 'Mendoza Lara, Valeria',
      carrera: 'Contaduría Pública',
      rolSede: 'Estudiante - Guayaba',
      anioVencimiento: 2029,
      rombosAutenticos: false,
      retratoDocumento: PERFILES_UCAB.valeria,
    },
  },
  {
    id: 'sol-8',
    dialogoInicial: '¡Buenas! Venimos los 6 del equipo a cerrar las pruebas finales de Informática.',
    dialogoInterrogatorio: 'Todo legal: CI. 31442810, Estudiante - Guayana y vence en 2030.',
    dialogoAprobado: '¡Gracias! Éxito en tu guardia de biblioteca.',
    dialogoRechazado: '¡Oye! Tenemos los 6 integrantes y mi carnet oficial vigente.',
    retratoVentanilla: PERFILES_UCAB.maria,
    planilla: {
      numeroPlanilla: 'BIB-048',
      fechaSolicitud: FECHA_TURNO_ACTUAL,
      apellidosNombres: 'Pérez Rojas, María F.',
      cedulaDeclarada: 'CI. 31442810',
      carrera: 'Ingeniería Informática',
      salaSolicitada: 'Cubículo Grupal 03',
      cantidadEstudiantes: 6,
      motivo: 'Entrega Final Software',
    },
    documento: {
      tipo: 'carnet-ucab',
      cedula: 'CI. 31442810',
      apellidosNombres: 'Pérez Rojas, María F.',
      carrera: 'Ingeniería Informática',
      rolSede: 'Estudiante - Guayana',
      anioVencimiento: 2030,
      rombosAutenticos: true,
      retratoDocumento: PERFILES_UCAB.maria,
    },
  },
];

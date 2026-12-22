import { PerfilVisual, RETRATOS } from './retratosEstudiantes';

export type TipoDocumento = 'carnet-ucab' | 'cedula-identidad' | 'carnet-externo';

export interface DocumentoPresentado {
  readonly tipo: TipoDocumento;
  readonly nombreEnDocumento: string;
  readonly expediente: string;
  readonly institucion: string;
  readonly vigencia: string; // Formato esperado vigente: '2026-2027'
  readonly retratoDocumento: PerfilVisual;
}

export interface SolicitudSala {
  readonly id: string;
  readonly solicitante: string;
  readonly carrera: string;
  readonly salaSolicitada: string;
  readonly cantidadEstudiantes: number;
  readonly motivo: string;
  readonly dialogo: string;
  readonly retratoSolicitante: PerfilVisual;
  readonly documento: DocumentoPresentado;
}

/**
 * Conjunto inmutable de casos inspirados en el mostrador real de Biblioteca (Piso 2) UCAB Guayana.
 */
export const SOLICITUDES_BASE: readonly SolicitudSala[] = [
  {
    id: 'sol-1',
    solicitante: 'María Fernanda Pérez',
    carrera: 'Ingeniería Informática',
    salaSolicitada: 'Sala de Estudio 4',
    cantidadEstudiantes: 4,
    motivo: 'Repaso de Tópicos Especiales de Programación',
    dialogo: '¡Buenas! Venimos 4 compañeros a estudiar para el proyecto de Tópicos. Aquí está mi carnet.',
    retratoSolicitante: RETRATOS.maria,
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'María Fernanda Pérez',
      expediente: '2023-0412',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
      retratoDocumento: RETRATOS.maria,
    },
  },
  {
    id: 'sol-2',
    solicitante: 'Carlos Eduardo Ruiz',
    carrera: 'Ingeniería Industrial',
    salaSolicitada: 'Sala de Estudio 2',
    cantidadEstudiantes: 3,
    motivo: 'Proyecto de Gestión de Operaciones',
    dialogo: 'Mano, se me quedó el carnet en la casa, pero traje mi cédula... ¿no me puedes resolver la sala?',
    retratoSolicitante: RETRATOS.carlos,
    documento: {
      tipo: 'cedula-identidad',
      nombreEnDocumento: 'Carlos Eduardo Ruiz',
      expediente: 'V-30.451.892',
      institucion: 'República Bolivariana de Venezuela',
      vigencia: '2030',
      retratoDocumento: RETRATOS.carlos,
    },
  },
  {
    id: 'sol-3',
    solicitante: 'Andrés Morales',
    carrera: 'Comunicación Social',
    salaSolicitada: 'Sala de Estudio 1',
    cantidadEstudiantes: 3,
    motivo: 'Guion de documental sobre ODS',
    dialogo: 'Hola, necesito la Sala 1 para editar un guion con mi grupo. Toma mi carnet.',
    retratoSolicitante: RETRATOS.andres,
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Andrés Morales',
      expediente: '2021-1189',
      institucion: 'UCAB Guayana',
      vigencia: '2023-2024',
      retratoDocumento: RETRATOS.andres,
    },
  },
  {
    id: 'sol-4',
    solicitante: 'Sofía Valentina Silva',
    carrera: 'Administración de Empresas',
    salaSolicitada: 'Sala de Estudio 5',
    cantidadEstudiantes: 2,
    motivo: 'Preparación de exposición final',
    dialogo: '¡Hola! ¿Me prestas la Sala 5? Aquí te dejo el carnet... no te fijes mucho en la foto que salí mal.',
    retratoSolicitante: RETRATOS.sofia,
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Luis Alejandro Gómez',
      expediente: '2024-0871',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
      retratoDocumento: RETRATOS.luis,
    },
  },
  {
    id: 'sol-5',
    solicitante: 'Gabriel Hernández',
    carrera: 'Derecho',
    salaSolicitada: 'Sala de Estudio 3',
    cantidadEstudiantes: 5,
    motivo: 'Debate sobre Derechos Humanos y ODS 16',
    dialogo: 'Buenas tardes, somos 5 estudiantes de Derecho solicitando la Sala 3. Todo al día.',
    retratoSolicitante: RETRATOS.gabriel,
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Gabriel Hernández',
      expediente: '2024-0225',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
      retratoDocumento: RETRATOS.gabriel,
    },
  },
  {
    id: 'sol-6',
    solicitante: 'Diego Alejandro Torres',
    carrera: 'Ingeniería Civil',
    salaSolicitada: 'Sala de Estudio 6',
    cantidadEstudiantes: 1,
    motivo: 'Estudiar solo en una sala grupal',
    dialogo: 'Quiero una sala para mí solo porque afuera hay mucho ruido, aquí tienes mi carnet vigente.',
    retratoSolicitante: RETRATOS.diego,
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Diego Alejandro Torres',
      expediente: '2025-0530',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
      retratoDocumento: RETRATOS.diego,
    },
  },
  {
    id: 'sol-7',
    solicitante: 'Valeria Mendoza',
    carrera: 'Contaduría Pública',
    salaSolicitada: 'Sala de Estudio 2',
    cantidadEstudiantes: 4,
    motivo: 'Estudio para parcial de Auditoría',
    dialogo: '¡Recién impreso mi carnet nuevo! Somos 4 para la Sala 2, por favor.',
    retratoSolicitante: RETRATOS.valeria,
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Valeria Mendoza',
      expediente: '2024-9999',
      institucion: 'UCAB Guayaba',
      vigencia: '2026-2027',
      retratoDocumento: RETRATOS.valeria,
    },
  },
  {
    id: 'sol-8',
    solicitante: 'Camila Rojas',
    carrera: 'Ingeniería Informática',
    salaSolicitada: 'Sala de Estudio 3',
    cantidadEstudiantes: 6,
    motivo: 'Reunión de equipo de Metaverso UCAB',
    dialogo: '¡Hola! Somos 6 integrando el proyecto del Metaverso UCAB, aquí tienes mi carnet.',
    retratoSolicitante: RETRATOS.camila,
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Camila Rojas',
      expediente: '2023-0764',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
      retratoDocumento: RETRATOS.camila,
    },
  },
];

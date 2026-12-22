export type TipoDocumento = 'carnet-ucab' | 'cedula-identidad' | 'carnet-externo';

export interface DocumentoPresentado {
  readonly tipo: TipoDocumento;
  readonly nombreEnDocumento: string;
  readonly expediente: string;
  readonly institucion: string;
  readonly vigencia: string; // Formato esperado vigente: '2026-2027'
}

export interface SolicitudSala {
  readonly id: string;
  readonly solicitante: string;
  readonly carrera: string;
  readonly salaSolicitada: string;
  readonly cantidadEstudiantes: number;
  readonly motivo: string;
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
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'María Fernanda Pérez',
      expediente: '2023-0412',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
    },
  },
  {
    id: 'sol-2',
    solicitante: 'Carlos Eduardo Ruiz',
    carrera: 'Ingeniería Industrial',
    salaSolicitada: 'Sala de Estudio 2',
    cantidadEstudiantes: 3,
    motivo: 'Proyecto de Gestión de Operaciones',
    documento: {
      tipo: 'cedula-identidad',
      nombreEnDocumento: 'Carlos Eduardo Ruiz',
      expediente: 'V-30.451.892',
      institucion: 'República Bolivariana de Venezuela',
      vigencia: '2030',
    },
  },
  {
    id: 'sol-3',
    solicitante: 'Andrés Morales',
    carrera: 'Comunicación Social',
    salaSolicitada: 'Sala de Estudio 1',
    cantidadEstudiantes: 3,
    motivo: 'Guion de documental sobre ODS',
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Andrés Morales',
      expediente: '2021-1189',
      institucion: 'UCAB Guayana',
      vigencia: '2023-2024',
    },
  },
  {
    id: 'sol-4',
    solicitante: 'Sofía Valentina Silva',
    carrera: 'Administración de Empresas',
    salaSolicitada: 'Sala de Estudio 5',
    cantidadEstudiantes: 2,
    motivo: 'Preparación de exposición final',
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Luis Alejandro Gómez',
      expediente: '2024-0871',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
    },
  },
  {
    id: 'sol-5',
    solicitante: 'Gabriel Hernández',
    carrera: 'Derecho',
    salaSolicitada: 'Sala de Estudio 3',
    cantidadEstudiantes: 5,
    motivo: 'Debate sobre Derechos Humanos y ODS 16',
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Gabriel Hernández',
      expediente: '2024-0225',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
    },
  },
  {
    id: 'sol-6',
    solicitante: 'Diego Alejandro Torres',
    carrera: 'Ingeniería Civil',
    salaSolicitada: 'Sala de Estudio 6',
    cantidadEstudiantes: 1,
    motivo: 'Estudiar solo en una sala grupal',
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Diego Alejandro Torres',
      expediente: '2025-0530',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
    },
  },
  {
    id: 'sol-7',
    solicitante: 'Valeria Mendoza',
    carrera: 'Contaduría Pública',
    salaSolicitada: 'Sala de Estudio 2',
    cantidadEstudiantes: 4,
    motivo: 'Estudio para parcial de Auditoría',
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Valeria Mendoza',
      expediente: '2024-9999',
      institucion: 'UCAB Guayaba',
      vigencia: '2026-2027',
    },
  },
  {
    id: 'sol-8',
    solicitante: 'Camila Rojas',
    carrera: 'Ingeniería Informática',
    salaSolicitada: 'Sala de Estudio 3',
    cantidadEstudiantes: 6,
    motivo: 'Reunión de equipo de Metaverso UCAB',
    documento: {
      tipo: 'carnet-ucab',
      nombreEnDocumento: 'Camila Rojas',
      expediente: '2023-0764',
      institucion: 'UCAB Guayana',
      vigencia: '2026-2027',
    },
  },
];

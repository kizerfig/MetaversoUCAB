import 'dotenv/config';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const CATALOGO_INICIAL = [
  {
    codigo: 'camisa-ucab',
    nombre: 'Camisa Institucional UCAB',
    categoria: 'ropa',
    precio: 0,
    descripcion: 'Camisa clásica de bienvenida al campus Guayana.',
  },
  {
    codigo: 'sueter-ingenieria',
    nombre: 'Suéter Ingeniería Informática',
    categoria: 'ropa',
    precio: 50,
    descripcion: 'Suéter oficial para las largas sesiones de programación.',
  },
  {
    codigo: 'chaqueta-guayana',
    nombre: 'Chaqueta UCAB Guayana',
    categoria: 'ropa',
    precio: 80,
    descripcion: 'Chaqueta azul y amarilla edición especial del campus.',
  },
  {
    codigo: 'lentes-estudio',
    nombre: 'Lentes de Lectura',
    categoria: 'accesorio',
    precio: 30,
    descripcion: 'Ideales para concentrarse en la Biblioteca Piso 2.',
  },
  {
    codigo: 'gorra-ucab',
    nombre: 'Gorra Ucabista',
    categoria: 'accesorio',
    precio: 40,
    descripcion: 'Perfecta para caminar bajo el sol de Puerto Ordaz.',
  },
  {
    codigo: 'carnet-dorado',
    nombre: 'Carnet Dorado de Biblioteca',
    categoria: 'objeto_sala',
    precio: 0,
    descripcion: 'Objeto coleccionable encontrado en la Biblioteca (Piso 2).',
  },
  {
    codigo: 'pin-voluntariado',
    nombre: 'Pin de Voluntariado Guayana',
    categoria: 'objeto_sala',
    precio: 0,
    descripcion: 'Objeto coleccionable encontrado en Desarrollo Estudiantil.',
  },
] as const;

async function main() {
  console.log('🌱 Cargando catálogo inicial de ítems en PostgreSQL...');

  for (const item of CATALOGO_INICIAL) {
    await prisma.itemCatalogo.upsert({
      where: { codigo: item.codigo },
      update: {
        nombre: item.nombre,
        categoria: item.categoria,
        precio: item.precio,
        descripcion: item.descripcion,
      },
      create: item,
    });
  }

  console.log(`✅ ${CATALOGO_INICIAL.length} ítems cargados correctamente.`);
}

main()
  .catch((error) => {
    console.error('❌ Error al ejecutar el seed:', error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

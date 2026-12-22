import { PrismaClient } from '@prisma/client';

// Instancia única (Patrón Singleton) de Prisma para evitar múltiples conexiones abiertas
export const prisma = new PrismaClient();

import { IdSala, LISTA_SALAS_ACTIVAS } from '../../../compartido/constantes/salas';
import { prisma } from '../base_datos/clientePrisma';
import { controlConcurrencia } from './ControlConcurrencia';

export class ErrorInventario extends Error {
  constructor(
    message: string,
    public readonly codigoHttp: number
  ) {
    super(message);
    this.name = 'ErrorInventario';
  }
}

export interface DatosRecompensa {
  readonly salaId: IdSala;
  readonly minijuegoCodigo: string;
  readonly puntaje: number;
  readonly monedasGanadas: number;
}

export class ServicioInventario {
  async obtenerInventarioCompleto(usuarioId: string) {
    const [usuario, catalogo] = await Promise.all([
      prisma.usuario.findUnique({
        where: { id: usuarioId },
        include: {
          inventario: { include: { item: true } },
          puntajes: { orderBy: { jugadoEn: 'desc' }, take: 20 },
        },
      }),
      prisma.itemCatalogo.findMany({ orderBy: { precio: 'asc' } }),
    ]);

    if (!usuario) {
      throw new ErrorInventario('Usuario no encontrado.', 404);
    }

    // Transformaciones funcionales puras para exponer datos inmutables al cliente
    const items = usuario.inventario.map((registro) => ({
      id: registro.item.id,
      codigo: registro.item.codigo,
      nombre: registro.item.nombre,
      categoria: registro.item.categoria,
      equipado: registro.equipado,
      obtenidoEn: registro.obtenidoEn,
    }));

    return {
      monedas: usuario.monedas,
      items,
      catalogo,
      puntajesRecientes: usuario.puntajes,
    };
  }

  /**
   * Acredita monedas y guarda puntaje histórico de un minijuego ODS.
   * Protegido contra condiciones de carrera mediante cola por usuario + transacción atómica.
   */
  async acreditarRecompensa(usuarioId: string, datos: DatosRecompensa) {
    if (!LISTA_SALAS_ACTIVAS.includes(datos.salaId)) {
      throw new ErrorInventario('Sala inválida para acreditar recompensa.', 400);
    }
    if (datos.puntaje < 0 || datos.monedasGanadas < 0 || datos.monedasGanadas > 500) {
      throw new ErrorInventario('Valores de puntaje o monedas fuera de rango permitido.', 400);
    }

    return controlConcurrencia.ejecutarEnCola(usuarioId, async () => {
      return prisma.$transaction(async (tx) => {
        const registroPuntaje = await tx.puntajeMinijuego.create({
          data: {
            usuarioId,
            salaId: datos.salaId,
            minijuegoCodigo: datos.minijuegoCodigo,
            puntaje: Math.floor(datos.puntaje),
            monedasGanadas: Math.floor(datos.monedasGanadas),
          },
        });

        const usuarioActualizado = await tx.usuario.update({
          where: { id: usuarioId },
          data: {
            monedas: { increment: Math.floor(datos.monedasGanadas) },
          },
          select: { id: true, monedas: true },
        });

        return {
          monedasTotales: usuarioActualizado.monedas,
          puntajeRegistrado: registroPuntaje,
        };
      });
    });
  }

  /**
   * Registra un objeto encontrado en una sala (idempotente: no duplica si ya lo tiene).
   */
  async recogerObjetoSala(usuarioId: string, codigoItem: string) {
    return controlConcurrencia.ejecutarEnCola(usuarioId, async () => {
      return prisma.$transaction(async (tx) => {
        const item = await tx.itemCatalogo.findUnique({ where: { codigo: codigoItem } });
        if (!item) {
          throw new ErrorInventario(`El objeto '${codigoItem}' no existe en el catálogo.`, 404);
        }

        const registro = await tx.itemUsuario.upsert({
          where: {
            usuarioId_itemId: { usuarioId, itemId: item.id },
          },
          update: {},
          create: {
            usuarioId,
            itemId: item.id,
            equipado: false,
          },
          include: { item: true },
        });

        return registro;
      });
    });
  }

  /**
   * Compra un ítem estético descontando monedas de forma atómica sin condiciones de carrera.
   */
  async comprarItem(usuarioId: string, codigoItem: string) {
    return controlConcurrencia.ejecutarEnCola(usuarioId, async () => {
      return prisma.$transaction(async (tx) => {
        const [usuario, item] = await Promise.all([
          tx.usuario.findUnique({ where: { id: usuarioId } }),
          tx.itemCatalogo.findUnique({ where: { codigo: codigoItem } }),
        ]);

        if (!usuario) {
          throw new ErrorInventario('Usuario no encontrado.', 404);
        }
        if (!item) {
          throw new ErrorInventario('Ítem no encontrado en el catálogo.', 404);
        }

        const yaLoTiene = await tx.itemUsuario.findUnique({
          where: { usuarioId_itemId: { usuarioId, itemId: item.id } },
        });
        if (yaLoTiene) {
          throw new ErrorInventario('Ya posees este ítem en tu inventario.', 409);
        }

        if (usuario.monedas < item.precio) {
          throw new ErrorInventario('No tienes suficientes monedas para comprar este ítem.', 400);
        }

        const usuarioActualizado = await tx.usuario.update({
          where: { id: usuarioId },
          data: { monedas: { decrement: item.precio } },
          select: { monedas: true },
        });

        const itemAdquirido = await tx.itemUsuario.create({
          data: { usuarioId, itemId: item.id, equipado: false },
          include: { item: true },
        });

        return {
          monedasRestantes: usuarioActualizado.monedas,
          item: itemAdquirido.item,
        };
      });
    });
  }
}

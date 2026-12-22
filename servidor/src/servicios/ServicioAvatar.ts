import { ConfiguracionAvatar } from '../../../compartido/tipos/juego';
import { prisma } from '../base_datos/clientePrisma';

export class ErrorAvatar extends Error {
  constructor(
    message: string,
    public readonly codigoHttp: number
  ) {
    super(message);
    this.name = 'ErrorAvatar';
  }
}

export class ServicioAvatar {
  async obtenerAvatar(usuarioId: string): Promise<ConfiguracionAvatar> {
    const avatar = await prisma.avatar.findUnique({ where: { usuarioId } });

    if (!avatar) {
      throw new ErrorAvatar('Avatar no encontrado para este usuario.', 404);
    }

    return {
      colorPiel: avatar.colorPiel,
      colorRopa: avatar.colorRopa,
      ropaId: avatar.ropaId,
      accesorioId: avatar.accesorioId,
    };
  }

  async actualizarAvatar(
    usuarioId: string,
    cambios: Partial<ConfiguracionAvatar>
  ): Promise<ConfiguracionAvatar> {
    const regexHex = /^#[0-9A-Fa-f]{6}$/;

    if (cambios.colorPiel !== undefined && !regexHex.test(cambios.colorPiel)) {
      throw new ErrorAvatar('colorPiel debe ser un color hexadecimal válido (ej. #f1c27d).', 400);
    }
    if (cambios.colorRopa !== undefined && !regexHex.test(cambios.colorRopa)) {
      throw new ErrorAvatar('colorRopa debe ser un color hexadecimal válido (ej. #003366).', 400);
    }

    const actualizado = await prisma.avatar.upsert({
      where: { usuarioId },
      update: {
        ...(cambios.colorPiel !== undefined ? { colorPiel: cambios.colorPiel } : {}),
        ...(cambios.colorRopa !== undefined ? { colorRopa: cambios.colorRopa } : {}),
        ...(cambios.ropaId !== undefined ? { ropaId: cambios.ropaId } : {}),
        ...(cambios.accesorioId !== undefined ? { accesorioId: cambios.accesorioId } : {}),
      },
      create: {
        usuarioId,
        colorPiel: cambios.colorPiel ?? '#f1c27d',
        colorRopa: cambios.colorRopa ?? '#003366',
        ropaId: cambios.ropaId ?? 'camisa-ucab',
        accesorioId: cambios.accesorioId ?? null,
      },
    });

    return {
      colorPiel: actualizado.colorPiel,
      colorRopa: actualizado.colorRopa,
      ropaId: actualizado.ropaId,
      accesorioId: actualizado.accesorioId,
    };
  }
}

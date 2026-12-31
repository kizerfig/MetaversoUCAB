import { Avatar, Usuario } from '@prisma/client';
import { prisma } from './clientePrisma';
import { RepositorioBase } from './RepositorioBase';

export type UsuarioConAvatar = Usuario & { avatar: Avatar | null };

export interface CrearUsuarioDTO {
  readonly nombreUsuario: string;
  readonly correo: string;
  readonly contrasenaHash: string;
  readonly avatarInicial?: {
    readonly colorPiel?: string;
    readonly colorRopa?: string;
    readonly ropaId?: string;
  };
}

export interface ActualizarUsuarioDTO {
  readonly nombreUsuario?: string;
  readonly monedas?: number;
}

/**
 * Herencia Paramétrica: especializa RepositorioBase para la entidad UsuarioConAvatar.
 */
export class RepositorioUsuario extends RepositorioBase<
  UsuarioConAvatar,
  CrearUsuarioDTO,
  ActualizarUsuarioDTO
> {
  async buscarPorId(id: string): Promise<UsuarioConAvatar | null> {
    return prisma.usuario.findUnique({
      where: { id },
      include: { avatar: true },
    });
  }

  async buscarPorCorreoONombre(identificador: string): Promise<UsuarioConAvatar | null> {
    return prisma.usuario.findFirst({
      where: {
        OR: [{ correo: identificador }, { nombreUsuario: identificador }],
      },
      include: { avatar: true },
    });
  }

  async listarTodos(): Promise<UsuarioConAvatar[]> {
    return prisma.usuario.findMany({
      include: { avatar: true },
    });
  }

  async crear(datos: CrearUsuarioDTO): Promise<UsuarioConAvatar> {
    return prisma.usuario.create({
      data: {
        nombreUsuario: datos.nombreUsuario,
        correo: datos.correo,
        contrasenaHash: datos.contrasenaHash,
        avatar: {
          create: {
            ...(datos.avatarInicial?.colorPiel ? { colorPiel: datos.avatarInicial.colorPiel } : {}),
            ...(datos.avatarInicial?.colorRopa ? { colorRopa: datos.avatarInicial.colorRopa } : {}),
            ...(datos.avatarInicial?.ropaId ? { ropaId: datos.avatarInicial.ropaId } : {}),
          },
        },
      },
      include: { avatar: true },
    });
  }

  async actualizar(id: string, datos: ActualizarUsuarioDTO): Promise<UsuarioConAvatar> {
    return prisma.usuario.update({
      where: { id },
      data: datos,
      include: { avatar: true },
    });
  }

  async eliminar(id: string): Promise<void> {
    await prisma.usuario.delete({ where: { id } });
  }
}

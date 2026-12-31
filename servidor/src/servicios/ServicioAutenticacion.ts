import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { RepositorioUsuario } from '../base_datos/RepositorioUsuario';

export interface DatosRegistro {
  readonly nombreUsuario: string;
  readonly correo: string;
  readonly contrasena: string;
  readonly avatarInicial?: {
    readonly colorPiel?: string;
    readonly colorRopa?: string;
    readonly ropaId?: string;
  };
}

export interface DatosLogin {
  readonly identificador: string; // Puede ser correo o nombreUsuario
  readonly contrasena: string;
}

export interface ResultadoAutenticacion {
  readonly token: string;
  readonly usuario: {
    readonly id: string;
    readonly nombreUsuario: string;
    readonly correo: string;
    readonly monedas: number;
    readonly avatar: {
      readonly colorPiel: string;
      readonly colorRopa: string;
      readonly ropaId: string;
      readonly accesorioId: string | null;
    } | null;
  };
}

export class ErrorAutenticacion extends Error {
  constructor(
    message: string,
    public readonly codigoHttp: number
  ) {
    super(message);
    this.name = 'ErrorAutenticacion';
  }
}

export class ServicioAutenticacion {
  constructor(private readonly repositorioUsuario: RepositorioUsuario) {}

  private generarToken(usuarioId: string, nombreUsuario: string): string {
    const secreto = process.env.JWT_SECRET;
    if (!secreto) {
      throw new Error('Falta configurar JWT_SECRET en el archivo .env');
    }
    return jwt.sign({ usuarioId, nombreUsuario }, secreto, { expiresIn: '7d' });
  }

  async registrar(datos: DatosRegistro): Promise<ResultadoAutenticacion> {
    const nombreLimpio = datos.nombreUsuario.trim();
    const correoLimpio = datos.correo.trim().toLowerCase();

    if (nombreLimpio.length < 3) {
      throw new ErrorAutenticacion('El nombre de usuario debe tener al menos 3 caracteres.', 400);
    }
    if (!correoLimpio.includes('@')) {
      throw new ErrorAutenticacion('Debes ingresar un correo electrónico válido.', 400);
    }
    if (datos.contrasena.length < 6) {
      throw new ErrorAutenticacion('La contraseña debe tener al menos 6 caracteres.', 400);
    }

    const existeCorreo = await this.repositorioUsuario.buscarPorCorreoONombre(correoLimpio);
    if (existeCorreo) {
      throw new ErrorAutenticacion('Ese correo electrónico ya está registrado.', 409);
    }

    const existeNombre = await this.repositorioUsuario.buscarPorCorreoONombre(nombreLimpio);
    if (existeNombre) {
      throw new ErrorAutenticacion('Ese nombre de usuario ya está en uso.', 409);
    }

    const contrasenaHash = await bcrypt.hash(datos.contrasena, 10);
    const regexHex = /^#[0-9A-Fa-f]{6}$/;
    const SPRITES_PERMITIDOS = new Set([
      'chico-hilbert',
      'chico-cheren',
      'chico-n',
      'chica-hilda',
      'chica-bianca',
      'chica-encina',
      'chico-lucas',
      'chico-brendan',
      'chica-dawn',
      'chica-juniper',
      'chico-ucab',
      'chica-ucab',
      'camisa-ucab',
    ]);

    const ropaIdValido =
      datos.avatarInicial?.ropaId && SPRITES_PERMITIDOS.has(datos.avatarInicial.ropaId)
        ? datos.avatarInicial.ropaId
        : 'chico-hilbert';

    const nuevoUsuario = await this.repositorioUsuario.crear({
      nombreUsuario: nombreLimpio,
      correo: correoLimpio,
      contrasenaHash,
      avatarInicial: {
        colorPiel:
          datos.avatarInicial?.colorPiel && regexHex.test(datos.avatarInicial.colorPiel)
            ? datos.avatarInicial.colorPiel
            : '#f1c27d',
        colorRopa:
          datos.avatarInicial?.colorRopa && regexHex.test(datos.avatarInicial.colorRopa)
            ? datos.avatarInicial.colorRopa
            : '#003366',
        ropaId: ropaIdValido,
      },
    });

    const token = this.generarToken(nuevoUsuario.id, nuevoUsuario.nombreUsuario);

    return {
      token,
      usuario: {
        id: nuevoUsuario.id,
        nombreUsuario: nuevoUsuario.nombreUsuario,
        correo: nuevoUsuario.correo,
        monedas: nuevoUsuario.monedas,
        avatar: nuevoUsuario.avatar
          ? {
              colorPiel: nuevoUsuario.avatar.colorPiel,
              colorRopa: nuevoUsuario.avatar.colorRopa,
              ropaId: nuevoUsuario.avatar.ropaId,
              accesorioId: nuevoUsuario.avatar.accesorioId,
            }
          : null,
      },
    };
  }

  async iniciarSesion(datos: DatosLogin): Promise<ResultadoAutenticacion> {
    const identificadorLimpio = datos.identificador.trim();
    const usuario =
      (await this.repositorioUsuario.buscarPorCorreoONombre(identificadorLimpio)) ??
      (await this.repositorioUsuario.buscarPorCorreoONombre(identificadorLimpio.toLowerCase()));

    if (!usuario) {
      throw new ErrorAutenticacion('Credenciales inválidas.', 401);
    }

    const contrasenaValida = await bcrypt.compare(datos.contrasena, usuario.contrasenaHash);
    if (!contrasenaValida) {
      throw new ErrorAutenticacion('Credenciales inválidas.', 401);
    }

    const token = this.generarToken(usuario.id, usuario.nombreUsuario);

    return {
      token,
      usuario: {
        id: usuario.id,
        nombreUsuario: usuario.nombreUsuario,
        correo: usuario.correo,
        monedas: usuario.monedas,
        avatar: usuario.avatar
          ? {
              colorPiel: usuario.avatar.colorPiel,
              colorRopa: usuario.avatar.colorRopa,
              ropaId: usuario.avatar.ropaId,
              accesorioId: usuario.avatar.accesorioId,
            }
          : null,
      },
    };
  }
}

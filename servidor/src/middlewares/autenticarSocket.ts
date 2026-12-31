import jwt from 'jsonwebtoken';
import { Socket } from 'socket.io';
import { PayloadJwt } from './autenticarJwt';

// Tipo de socket que ya guarda los datos del usuario autenticado
export interface SocketAutenticado extends Socket {
  data: {
    usuario?: PayloadJwt;
  };
}

// Busca el token JWT enviado al conectarse (por auth.token o por header Authorization)
function extraerToken(socket: Socket): string | null {
  const tokenAuth = socket.handshake.auth?.token;

  if (typeof tokenAuth === 'string' && tokenAuth.trim() !== '') {
    if (tokenAuth.startsWith('Bearer ')) {
      return tokenAuth.slice(7).trim();
    } else {
      return tokenAuth.trim();
    }
  }

  const cabecera = socket.handshake.headers.authorization;

  if (typeof cabecera === 'string' && cabecera.startsWith('Bearer ')) {
    return cabecera.slice(7).trim();
  }

  return null;
}

// Middleware JWT para Socket.io: valida el token antes de aceptar la conexión
export function autenticarSocket(
  socket: SocketAutenticado,
  next: (err?: Error) => void
): void {
  const token = extraerToken(socket);

  if (!token) {
    next(new Error('Acceso denegado. Debes enviar un token JWT al conectarte.'));
    return;
  }

  const secreto = process.env.JWT_SECRET;

  if (!secreto) {
    next(new Error('Error de configuración en el servidor (JWT_SECRET).'));
    return;
  }

  try {
    const decodificado = jwt.verify(token, secreto) as PayloadJwt;

    if (!decodificado.usuarioId || !decodificado.nombreUsuario) {
      next(new Error('El token no contiene los datos necesarios del usuario.'));
      return;
    }

    socket.data.usuario = {
      usuarioId: decodificado.usuarioId,
      nombreUsuario: decodificado.nombreUsuario,
    };

    next();
  } catch {
    next(new Error('Token inválido o expirado.'));
  }
}

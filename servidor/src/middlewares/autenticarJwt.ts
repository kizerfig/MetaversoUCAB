import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { RespuestaApi } from '../../../compartido/tipos/red';

export interface PayloadJwt {
  readonly usuarioId: string;
  readonly nombreUsuario: string;
}

export interface SolicitudAutenticada extends Request {
  usuario?: PayloadJwt;
}

/**
 * Middleware transversal de control de acceso (JWT).
 * Valida el encabezado "Authorization: Bearer <token>" antes de entrar a rutas protegidas.
 */
export function autenticarJwt(
  req: SolicitudAutenticada,
  res: Response,
  next: NextFunction
): void {
  const cabecera = req.headers.authorization;

  if (!cabecera || !cabecera.startsWith('Bearer ')) {
    const respuesta: RespuestaApi<null> = {
      exito: false,
      mensaje: 'Acceso denegado. Debes enviar un token Bearer válido.',
      marcaTiempo: Date.now(),
    };
    res.status(401).json(respuesta);
    return;
  }

  const token = cabecera.slice(7).trim();
  const secreto = process.env.JWT_SECRET;

  if (!secreto) {
    const respuesta: RespuestaApi<null> = {
      exito: false,
      mensaje: 'Error de configuración en el servidor (JWT_SECRET).',
      marcaTiempo: Date.now(),
    };
    res.status(500).json(respuesta);
    return;
  }

  try {
    const decodificado = jwt.verify(token, secreto) as PayloadJwt;
    req.usuario = {
      usuarioId: decodificado.usuarioId,
      nombreUsuario: decodificado.nombreUsuario,
    };
    next();
  } catch {
    const respuesta: RespuestaApi<null> = {
      exito: false,
      mensaje: 'Token inválido o expirado.',
      marcaTiempo: Date.now(),
    };
    res.status(401).json(respuesta);
  }
}

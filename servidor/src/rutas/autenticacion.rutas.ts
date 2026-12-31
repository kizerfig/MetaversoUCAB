import { Request, Response, Router } from 'express';
import { RespuestaApi } from '../../../compartido/tipos/red';
import { RepositorioUsuario } from '../base_datos/RepositorioUsuario';
import {
  ErrorAutenticacion,
  ResultadoAutenticacion,
  ServicioAutenticacion,
} from '../servicios/ServicioAutenticacion';

const router = Router();
const repositorioUsuario = new RepositorioUsuario();
const servicioAutenticacion = new ServicioAutenticacion(repositorioUsuario);

router.post('/registro', async (req: Request, res: Response): Promise<void> => {
  try {
    const { nombreUsuario, correo, contrasena, avatarInicial } = req.body as {
      nombreUsuario?: string;
      correo?: string;
      contrasena?: string;
      avatarInicial?: {
        colorPiel?: string;
        colorRopa?: string;
        ropaId?: string;
      };
    };

    if (!nombreUsuario || !correo || !contrasena) {
      const respuestaError: RespuestaApi<null> = {
        exito: false,
        mensaje: 'Faltan campos obligatorios: nombreUsuario, correo y contrasena.',
        marcaTiempo: Date.now(),
      };
      res.status(400).json(respuestaError);
      return;
    }

    const resultado = await servicioAutenticacion.registrar({
      nombreUsuario,
      correo,
      contrasena,
      avatarInicial,
    });

    const respuesta: RespuestaApi<ResultadoAutenticacion> = {
      exito: true,
      datos: resultado,
      mensaje: 'Usuario registrado exitosamente.',
      marcaTiempo: Date.now(),
    };
    res.status(201).json(respuesta);
  } catch (error) {
    if (error instanceof ErrorAutenticacion) {
      const respuestaError: RespuestaApi<null> = {
        exito: false,
        mensaje: error.message,
        marcaTiempo: Date.now(),
      };
      res.status(error.codigoHttp).json(respuestaError);
      return;
    }

    console.error('Error inesperado en /registro:', error);
    const respuestaError: RespuestaApi<null> = {
      exito: false,
      mensaje: 'Error interno del servidor al registrar usuario.',
      marcaTiempo: Date.now(),
    };
    res.status(500).json(respuestaError);
  }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  try {
    const { identificador, contrasena } = req.body as {
      identificador?: string;
      contrasena?: string;
    };

    if (!identificador || !contrasena) {
      const respuestaError: RespuestaApi<null> = {
        exito: false,
        mensaje: 'Debes enviar identificador (correo o usuario) y contrasena.',
        marcaTiempo: Date.now(),
      };
      res.status(400).json(respuestaError);
      return;
    }

    const resultado = await servicioAutenticacion.iniciarSesion({
      identificador,
      contrasena,
    });

    const respuesta: RespuestaApi<ResultadoAutenticacion> = {
      exito: true,
      datos: resultado,
      mensaje: 'Inicio de sesión exitoso.',
      marcaTiempo: Date.now(),
    };
    res.status(200).json(respuesta);
  } catch (error) {
    if (error instanceof ErrorAutenticacion) {
      const respuestaError: RespuestaApi<null> = {
        exito: false,
        mensaje: error.message,
        marcaTiempo: Date.now(),
      };
      res.status(error.codigoHttp).json(respuestaError);
      return;
    }

    console.error('Error inesperado en /login:', error);
    const respuestaError: RespuestaApi<null> = {
      exito: false,
      mensaje: 'Error interno del servidor al iniciar sesión.',
      marcaTiempo: Date.now(),
    };
    res.status(500).json(respuestaError);
  }
});

export default router;

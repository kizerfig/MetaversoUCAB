import { Response, Router } from 'express';
import { ConfiguracionAvatar } from '../../../compartido/tipos/juego';
import { RespuestaApi } from '../../../compartido/tipos/red';
import { autenticarJwt, SolicitudAutenticada } from '../middlewares/autenticarJwt';
import { ErrorAvatar, ServicioAvatar } from '../servicios/ServicioAvatar';

const router = Router();
const servicioAvatar = new ServicioAvatar();

router.get('/', autenticarJwt, async (req: SolicitudAutenticada, res: Response): Promise<void> => {
  try {
    const usuarioId = req.usuario!.usuarioId;
    const avatar = await servicioAvatar.obtenerAvatar(usuarioId);

    const respuesta: RespuestaApi<ConfiguracionAvatar> = {
      exito: true,
      datos: avatar,
      marcaTiempo: Date.now(),
    };
    res.status(200).json(respuesta);
  } catch (error) {
    if (error instanceof ErrorAvatar) {
      res.status(error.codigoHttp).json({
        exito: false,
        mensaje: error.message,
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<null>);
      return;
    }
    console.error('Error en GET /api/avatar:', error);
    res.status(500).json({
      exito: false,
      mensaje: 'Error interno al obtener el avatar.',
      marcaTiempo: Date.now(),
    } satisfies RespuestaApi<null>);
  }
});

router.put('/', autenticarJwt, async (req: SolicitudAutenticada, res: Response): Promise<void> => {
  try {
    const usuarioId = req.usuario!.usuarioId;
    const cambios = req.body as Partial<ConfiguracionAvatar>;
    const avatar = await servicioAvatar.actualizarAvatar(usuarioId, cambios);

    const respuesta: RespuestaApi<ConfiguracionAvatar> = {
      exito: true,
      datos: avatar,
      mensaje: 'Avatar actualizado correctamente.',
      marcaTiempo: Date.now(),
    };
    res.status(200).json(respuesta);
  } catch (error) {
    if (error instanceof ErrorAvatar) {
      res.status(error.codigoHttp).json({
        exito: false,
        mensaje: error.message,
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<null>);
      return;
    }
    console.error('Error en PUT /api/avatar:', error);
    res.status(500).json({
      exito: false,
      mensaje: 'Error interno al actualizar el avatar.',
      marcaTiempo: Date.now(),
    } satisfies RespuestaApi<null>);
  }
});

export default router;

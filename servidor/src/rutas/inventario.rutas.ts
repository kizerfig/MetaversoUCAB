import { Response, Router } from 'express';
import { IdSala } from '../../../compartido/constantes/salas';
import { RespuestaApi } from '../../../compartido/tipos/red';
import { autenticarJwt, SolicitudAutenticada } from '../middlewares/autenticarJwt';
import { ErrorInventario, ServicioInventario } from '../servicios/ServicioInventario';

const router = Router();
const servicioInventario = new ServicioInventario();

router.get('/', autenticarJwt, async (req: SolicitudAutenticada, res: Response): Promise<void> => {
  try {
    const datos = await servicioInventario.obtenerInventarioCompleto(req.usuario!.usuarioId);
    res.status(200).json({
      exito: true,
      datos,
      marcaTiempo: Date.now(),
    } satisfies RespuestaApi<typeof datos>);
  } catch (error) {
    if (error instanceof ErrorInventario) {
      res.status(error.codigoHttp).json({
        exito: false,
        mensaje: error.message,
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<null>);
      return;
    }
    console.error('Error en GET /api/inventario:', error);
    res.status(500).json({
      exito: false,
      mensaje: 'Error interno al consultar inventario.',
      marcaTiempo: Date.now(),
    } satisfies RespuestaApi<null>);
  }
});

router.post(
  '/recompensa',
  autenticarJwt,
  async (req: SolicitudAutenticada, res: Response): Promise<void> => {
    try {
      const { salaId, minijuegoCodigo, puntaje, monedasGanadas } = req.body as {
        salaId?: IdSala;
        minijuegoCodigo?: string;
        puntaje?: number;
        monedasGanadas?: number;
      };

      if (
        !salaId ||
        !minijuegoCodigo ||
        typeof puntaje !== 'number' ||
        typeof monedasGanadas !== 'number'
      ) {
        res.status(400).json({
          exito: false,
          mensaje: 'Faltan datos válidos: salaId, minijuegoCodigo, puntaje y monedasGanadas.',
          marcaTiempo: Date.now(),
        } satisfies RespuestaApi<null>);
        return;
      }

      const resultado = await servicioInventario.acreditarRecompensa(req.usuario!.usuarioId, {
        salaId,
        minijuegoCodigo,
        puntaje,
        monedasGanadas,
      });

      res.status(201).json({
        exito: true,
        datos: resultado,
        mensaje: 'Recompensa acreditada exitosamente.',
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<typeof resultado>);
    } catch (error) {
      if (error instanceof ErrorInventario) {
        res.status(error.codigoHttp).json({
          exito: false,
          mensaje: error.message,
          marcaTiempo: Date.now(),
        } satisfies RespuestaApi<null>);
        return;
      }
      console.error('Error en POST /api/inventario/recompensa:', error);
      res.status(500).json({
        exito: false,
        mensaje: 'Error interno al acreditar recompensa.',
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<null>);
    }
  }
);

router.post(
  '/objeto-sala',
  autenticarJwt,
  async (req: SolicitudAutenticada, res: Response): Promise<void> => {
    try {
      const { codigoItem } = req.body as { codigoItem?: string };
      if (!codigoItem) {
        res.status(400).json({
          exito: false,
          mensaje: 'Debes indicar el codigoItem encontrado.',
          marcaTiempo: Date.now(),
        } satisfies RespuestaApi<null>);
        return;
      }

      const resultado = await servicioInventario.recogerObjetoSala(
        req.usuario!.usuarioId,
        codigoItem
      );

      res.status(200).json({
        exito: true,
        datos: resultado,
        mensaje: 'Objeto agregado al inventario.',
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<typeof resultado>);
    } catch (error) {
      if (error instanceof ErrorInventario) {
        res.status(error.codigoHttp).json({
          exito: false,
          mensaje: error.message,
          marcaTiempo: Date.now(),
        } satisfies RespuestaApi<null>);
        return;
      }
      console.error('Error en POST /api/inventario/objeto-sala:', error);
      res.status(500).json({
        exito: false,
        mensaje: 'Error interno al recoger objeto.',
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<null>);
    }
  }
);

router.post(
  '/comprar',
  autenticarJwt,
  async (req: SolicitudAutenticada, res: Response): Promise<void> => {
    try {
      const { codigoItem } = req.body as { codigoItem?: string };
      if (!codigoItem) {
        res.status(400).json({
          exito: false,
          mensaje: 'Debes indicar el codigoItem a comprar.',
          marcaTiempo: Date.now(),
        } satisfies RespuestaApi<null>);
        return;
      }

      const resultado = await servicioInventario.comprarItem(req.usuario!.usuarioId, codigoItem);
      res.status(200).json({
        exito: true,
        datos: resultado,
        mensaje: 'Ítem comprado exitosamente.',
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<typeof resultado>);
    } catch (error) {
      if (error instanceof ErrorInventario) {
        res.status(error.codigoHttp).json({
          exito: false,
          mensaje: error.message,
          marcaTiempo: Date.now(),
        } satisfies RespuestaApi<null>);
        return;
      }
      console.error('Error en POST /api/inventario/comprar:', error);
      res.status(500).json({
        exito: false,
        mensaje: 'Error interno al comprar ítem.',
        marcaTiempo: Date.now(),
      } satisfies RespuestaApi<null>);
    }
  }
);

export default router;

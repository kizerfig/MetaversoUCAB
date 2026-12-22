import 'dotenv/config';
import cors from 'cors';
import express, { Request, Response } from 'express';
import { RespuestaApi } from '../../compartido/tipos/red';
import autenticacionRutas from './rutas/autenticacion.rutas';
import avatarRutas from './rutas/avatar.rutas';
import inventarioRutas from './rutas/inventario.rutas';

const app = express();
const PUERTO = Number(process.env.PORT) || 3000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/salud', (_req: Request, res: Response): void => {
  const respuesta: RespuestaApi<{ estado: string }> = {
    exito: true,
    datos: { estado: 'Servidor Metaverso UCAB activo' },
    marcaTiempo: Date.now(),
  };
  res.status(200).json(respuesta);
});

app.use('/api/autenticacion', autenticacionRutas);
app.use('/api/avatar', avatarRutas);
app.use('/api/inventario', inventarioRutas);

app.listen(PUERTO, () => {
  console.log(`🚀 Servidor Metaverso UCAB corriendo en http://localhost:${PUERTO}`);
});

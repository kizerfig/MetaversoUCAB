import 'dotenv/config';
import http from 'http';
import cors from 'cors';
import express, { Request, Response } from 'express';
import { Server } from 'socket.io';
import { RespuestaApi } from '../../compartido/tipos/red';
import { activarAspectos } from './aspectos/weaver';
import { autenticarSocket } from './middlewares/autenticarSocket';
import autenticacionRutas from './rutas/autenticacion.rutas';
import avatarRutas from './rutas/avatar.rutas';
import inventarioRutas from './rutas/inventario.rutas';
import { registrarManejadoresSockets } from './sockets/manejadorSockets';

// 1. Activamos los aspectos POA antes de registrar los servicios en tiempo real
activarAspectos();

const app = express();
const PUERTO = Number(process.env.PORT) || 3000;
const ORIGEN_CLIENTE = process.env.CLIENT_URL || 'http://localhost:5173';

// 2. Creamos el servidor HTTP y conectamos Socket.io con la misma regla de CORS
const servidorHttp = http.createServer(app);
const io = new Server(servidorHttp, {
  cors: {
    origin: ORIGEN_CLIENTE,
    credentials: true,
  },
});

// Middleware JWT transversal para todas las conexiones Socket.io
io.use(autenticarSocket);

// Registramos los eventos de sala, movimiento, avatar, acción, emoji y chat filtrado
const gestorSalas = registrarManejadoresSockets(io);

// 3. Configuración de Express y rutas REST
app.use(
  cors({
    origin: ORIGEN_CLIENTE,
    credentials: true,
  })
);
app.use(express.json());

app.get('/api/salud', (_req: Request, res: Response): void => {
  const respuesta: RespuestaApi<{
    estado: string;
    jugadoresPorSala: Record<string, number>;
  }> = {
    exito: true,
    datos: {
      estado: 'Servidor Metaverso UCAB activo',
      jugadoresPorSala: gestorSalas.contarJugadoresPorSala(),
    },
    marcaTiempo: Date.now(),
  };
  res.status(200).json(respuesta);
});

app.use('/api/autenticacion', autenticacionRutas);
app.use('/api/avatar', avatarRutas);
app.use('/api/inventario', inventarioRutas);

// 4. Arrancamos el servidor (Express + Socket.io juntos en el mismo puerto)
servidorHttp.listen(PUERTO, () => {
  console.log(`🚀 Servidor Metaverso UCAB (HTTP + Socket.io) corriendo en http://localhost:${PUERTO}`);
});

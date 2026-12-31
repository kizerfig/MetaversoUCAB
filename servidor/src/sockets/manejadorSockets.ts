import { randomUUID } from 'crypto';
import { Server } from 'socket.io';
import { EVENTOS_SOCKET } from '../../../compartido/constantes/eventosSocket';
import { IdSala } from '../../../compartido/constantes/salas';
import { filtrarMensajeChat } from '../../../compartido/funcional/filtroChat';
import {
  AccionAvatar,
  ConfiguracionAvatar,
  EstadoJugador,
  MensajeChat,
  Posicion2D,
} from '../../../compartido/tipos/juego';
import { PaqueteSocket } from '../../../compartido/tipos/red';
import { Auditable, MedirTiempo } from '../aspectos/anotaciones';
import { SocketAutenticado } from '../middlewares/autenticarSocket';
import { esSalaValida, GestorSalas } from '../salas/GestorSalas';

// Datos que el cliente puede enviar al unirse a una sala
interface DatosUnirseSala {
  salaId?: string;
  posicion?: Posicion2D;
  avatar?: Partial<ConfiguracionAvatar>;
}

// Datos que devuelve el procesamiento de un mensaje de chat
interface ResultadoMensajeChat {
  mensaje: MensajeChat;
  fueCensurado: boolean;
  palabrasDetectadas: readonly string[];
}

const ACCIONES_VALIDAS: readonly AccionAvatar[] = [
  'quieto',
  'caminando',
  'bailando',
  'saludando',
  'sentado',
];

const AVATAR_POR_DEFECTO: ConfiguracionAvatar = {
  colorPiel: '#f1c27d',
  colorRopa: '#003366',
  ropaId: 'camisa-ucab',
  accesorioId: null,
};

const POSICION_POR_DEFECTO: Posicion2D = {
  x: 640,
  y: 360,
};

// 1. Arma un paquete estándar con la estructura genérica PaqueteSocket<T>
function crearPaquete<T>(
  evento: string,
  salaId: IdSala,
  usuarioId: string,
  carga: T
): PaqueteSocket<T> {
  return {
    evento,
    salaId,
    usuarioId,
    marcaTiempo: Date.now(),
    carga,
  };
}

// 2. Envía un mensaje de error al socket que hizo la petición
function emitirError(socket: SocketAutenticado, mensaje: string): void {
  socket.emit(EVENTOS_SOCKET.ERROR_SOCKET, {
    mensaje,
    marcaTiempo: Date.now(),
  });
}

// 3. Validaciones básicas de los datos que llegan desde el cliente
function esPosicionValida(valor: unknown): valor is Posicion2D {
  if (!valor || typeof valor !== 'object') {
    return false;
  }

  const pos = valor as Partial<Posicion2D>;
  return (
    typeof pos.x === 'number' &&
    Number.isFinite(pos.x) &&
    typeof pos.y === 'number' &&
    Number.isFinite(pos.y)
  );
}

function esAccionValida(valor: unknown): valor is AccionAvatar {
  if (typeof valor !== 'string') {
    return false;
  }

  return (ACCIONES_VALIDAS as readonly string[]).includes(valor);
}

function extraerTextoChat(valor: unknown): string | null {
  if (typeof valor === 'string') {
    return valor;
  }

  if (valor && typeof valor === 'object') {
    const posibleTexto = (valor as { texto?: unknown }).texto;
    if (typeof posibleTexto === 'string') {
      return posibleTexto;
    }
  }

  return null;
}

function construirAvatarInicial(cambios?: Partial<ConfiguracionAvatar>): ConfiguracionAvatar {
  if (!cambios || typeof cambios !== 'object') {
    return { ...AVATAR_POR_DEFECTO };
  }

  return {
    colorPiel:
      typeof cambios.colorPiel === 'string' && cambios.colorPiel.trim() !== ''
        ? cambios.colorPiel
        : AVATAR_POR_DEFECTO.colorPiel,
    colorRopa:
      typeof cambios.colorRopa === 'string' && cambios.colorRopa.trim() !== ''
        ? cambios.colorRopa
        : AVATAR_POR_DEFECTO.colorRopa,
    ropaId:
      typeof cambios.ropaId === 'string' && cambios.ropaId.trim() !== ''
        ? cambios.ropaId
        : AVATAR_POR_DEFECTO.ropaId,
    accesorioId:
      typeof cambios.accesorioId === 'string' || cambios.accesorioId === null
        ? cambios.accesorioId
        : AVATAR_POR_DEFECTO.accesorioId,
  };
}

function extraerCambiosAvatar(valor: unknown): Partial<ConfiguracionAvatar> | null {
  if (!valor || typeof valor !== 'object') {
    return null;
  }

  const datos = valor as Partial<ConfiguracionAvatar>;
  const cambios: {
    colorPiel?: string;
    colorRopa?: string;
    ropaId?: string;
    accesorioId?: string | null;
  } = {};

  if (typeof datos.colorPiel === 'string' && datos.colorPiel.trim() !== '') {
    cambios.colorPiel = datos.colorPiel;
  }
  if (typeof datos.colorRopa === 'string' && datos.colorRopa.trim() !== '') {
    cambios.colorRopa = datos.colorRopa;
  }
  if (typeof datos.ropaId === 'string' && datos.ropaId.trim() !== '') {
    cambios.ropaId = datos.ropaId;
  }
  if (typeof datos.accesorioId === 'string' || datos.accesorioId === null) {
    cambios.accesorioId = datos.accesorioId;
  }

  return cambios;
}

// 4. Clase con las operaciones clave decoradas con los aspectos POA (@Auditable y @MedirTiempo)
export class ServicioTiempoReal {
  private readonly gestorSalas: GestorSalas;

  constructor(gestorSalas: GestorSalas) {
    this.gestorSalas = gestorSalas;
  }

  @Auditable('sala:unirse')
  @MedirTiempo('sala:unirse', 20)
  unirJugador(jugador: EstadoJugador) {
    return this.gestorSalas.unirJugador(jugador);
  }

  @Auditable('sala:salir')
  salirJugador(usuarioId: string) {
    return this.gestorSalas.salirJugador(usuarioId);
  }

  @MedirTiempo('jugador:mover', 15)
  moverJugador(usuarioId: string, posicion: Posicion2D): EstadoJugador | null {
    return this.gestorSalas.actualizarPosicion(usuarioId, posicion);
  }

  @Auditable('jugador:avatar')
  actualizarAvatar(
    usuarioId: string,
    cambios: Partial<ConfiguracionAvatar>
  ): EstadoJugador | null {
    return this.gestorSalas.actualizarAvatar(usuarioId, cambios);
  }

  @Auditable('jugador:accion')
  actualizarAccion(usuarioId: string, accion: AccionAvatar): EstadoJugador | null {
    return this.gestorSalas.actualizarAccion(usuarioId, accion);
  }

  actualizarEmoji(usuarioId: string, emoji: string | null): EstadoJugador | null {
    return this.gestorSalas.actualizarEmoji(usuarioId, emoji);
  }

  // Pasa el texto del chat por el filtro funcional puro antes de enviarlo a la sala
  @Auditable('chat:enviar')
  @MedirTiempo('chat:enviar', 10)
  procesarMensajeChat(
    usuarioId: string,
    nombreUsuario: string,
    textoCrudo: string
  ): ResultadoMensajeChat | null {
    const salaActual = this.gestorSalas.obtenerSalaDeUsuario(usuarioId);
    if (!salaActual) {
      return null;
    }

    const filtro = filtrarMensajeChat(textoCrudo);
    if (filtro.textoFiltrado === '') {
      return null;
    }

    const mensaje: MensajeChat = {
      id: randomUUID(),
      usuarioId,
      nombreUsuario,
      salaId: salaActual,
      texto: filtro.textoFiltrado,
      marcaTiempo: Date.now(),
    };

    return {
      mensaje,
      fueCensurado: filtro.fueCensurado,
      palabrasDetectadas: filtro.palabrasDetectadas,
    };
  }
}

// 5. Saca al jugador de su sala actual y avisa únicamente a los demás en esa sala
function sacarDeSalaYNotificar(
  io: Server,
  socket: SocketAutenticado,
  servicio: ServicioTiempoReal,
  usuarioId: string
): void {
  const resultado = servicio.salirJugador(usuarioId);
  if (!resultado) {
    return;
  }

  const { salaId, jugador } = resultado;
  socket.leave(salaId);

  const paquete = crearPaquete(EVENTOS_SOCKET.SALA_JUGADOR_SALIO, salaId, usuarioId, {
    usuarioId: jugador.usuarioId,
    nombreUsuario: jugador.nombreUsuario,
  });

  io.to(salaId).emit(EVENTOS_SOCKET.SALA_JUGADOR_SALIO, paquete);
}

// 6. Registra todos los eventos en tiempo real de sala, movimiento y chat en Socket.io
export function registrarManejadoresSockets(
  io: Server,
  gestorSalas: GestorSalas = new GestorSalas()
): GestorSalas {
  const servicio = new ServicioTiempoReal(gestorSalas);
  // Relaciona cada usuario con su socket activo para no desconectar una sesión nueva por error
  const socketActivoPorUsuario = new Map<string, string>();

  io.on('connection', (socketBase) => {
    const socket = socketBase as SocketAutenticado;
    const usuario = socket.data.usuario;

    if (!usuario) {
      emitirError(socket, 'Sesión no autenticada.');
      socket.disconnect(true);
      return;
    }

    const { usuarioId, nombreUsuario } = usuario;
    socketActivoPorUsuario.set(usuarioId, socket.id);
    console.log(`[SOCKET] Usuario conectado: ${nombreUsuario} (${socket.id})`);

    // Entrar o cambiar de sala (siempre aislado entre salas activas)
    socket.on(EVENTOS_SOCKET.SALA_UNIRSE, (datos: DatosUnirseSala) => {
      if (!datos || typeof datos.salaId !== 'string' || !esSalaValida(datos.salaId)) {
        emitirError(socket, 'La sala indicada no existe o está en construcción.');
        return;
      }

      const salaDestino: IdSala = datos.salaId;
      const posicionInicial = esPosicionValida(datos.posicion)
        ? { x: datos.posicion.x, y: datos.posicion.y }
        : { ...POSICION_POR_DEFECTO };

      const nuevoEstado: EstadoJugador = {
        usuarioId,
        nombreUsuario,
        salaActual: salaDestino,
        posicion: posicionInicial,
        accion: 'quieto',
        emoji: null,
        avatar: construirAvatarInicial(datos.avatar),
      };

      const { salaAnterior, jugador } = servicio.unirJugador(nuevoEstado);

      // Si el jugador venía de otra sala, lo sacamos y avisamos solo a esa sala anterior
      if (salaAnterior) {
        socket.leave(salaAnterior);
        const paqueteSalida = crearPaquete(
          EVENTOS_SOCKET.SALA_JUGADOR_SALIO,
          salaAnterior,
          usuarioId,
          { usuarioId, nombreUsuario }
        );
        io.to(salaAnterior).emit(EVENTOS_SOCKET.SALA_JUGADOR_SALIO, paqueteSalida);
      }

      socket.join(salaDestino);

      // Enviamos el estado completo de la sala únicamente al jugador que acaba de entrar
      const jugadoresEnSala = gestorSalas.obtenerJugadoresEnSala(salaDestino);
      const paqueteEstado = crearPaquete(
        EVENTOS_SOCKET.SALA_ESTADO,
        salaDestino,
        usuarioId,
        { jugadores: jugadoresEnSala }
      );
      socket.emit(EVENTOS_SOCKET.SALA_ESTADO, paqueteEstado);

      // Avisamos al resto de jugadores de esa sala que alguien nuevo entró
      const paqueteEntrada = crearPaquete(
        EVENTOS_SOCKET.SALA_JUGADOR_ENTRO,
        salaDestino,
        usuarioId,
        jugador
      );
      socket.to(salaDestino).emit(EVENTOS_SOCKET.SALA_JUGADOR_ENTRO, paqueteEntrada);
    });

    // Salir voluntariamente de la sala actual
    socket.on(EVENTOS_SOCKET.SALA_SALIR, () => {
      sacarDeSalaYNotificar(io, socket, servicio, usuarioId);
    });

    // Sincronizar movimiento (x, y) dentro de la sala actual
    socket.on(EVENTOS_SOCKET.JUGADOR_MOVER, (posicion: unknown) => {
      if (!esPosicionValida(posicion)) {
        emitirError(socket, 'Las coordenadas de movimiento no son válidas.');
        return;
      }

      const actualizado = servicio.moverJugador(usuarioId, posicion);
      if (!actualizado) {
        emitirError(socket, 'Debes unirte a una sala antes de moverte.');
        return;
      }

      const paquete = crearPaquete(
        EVENTOS_SOCKET.JUGADOR_MOVIDO,
        actualizado.salaActual,
        usuarioId,
        actualizado.posicion
      );
      io.to(actualizado.salaActual).emit(EVENTOS_SOCKET.JUGADOR_MOVIDO, paquete);
    });

    // Sincronizar cambios estéticos del avatar (piel, ropa, accesorio)
    socket.on(EVENTOS_SOCKET.JUGADOR_AVATAR, (cambiosRaw: unknown) => {
      const cambios = extraerCambiosAvatar(cambiosRaw);
      if (!cambios) {
        emitirError(socket, 'Los datos del avatar no son válidos.');
        return;
      }

      const actualizado = servicio.actualizarAvatar(usuarioId, cambios);
      if (!actualizado) {
        emitirError(socket, 'Debes unirte a una sala antes de actualizar tu avatar.');
        return;
      }

      const paquete = crearPaquete(
        EVENTOS_SOCKET.JUGADOR_AVATAR_ACTUALIZADO,
        actualizado.salaActual,
        usuarioId,
        actualizado.avatar
      );
      io.to(actualizado.salaActual).emit(EVENTOS_SOCKET.JUGADOR_AVATAR_ACTUALIZADO, paquete);
    });

    // Sincronizar acciones/animaciones (quieto, caminando, bailando, saludando, sentado)
    socket.on(EVENTOS_SOCKET.JUGADOR_ACCION, (accion: unknown) => {
      if (!esAccionValida(accion)) {
        emitirError(socket, 'La acción del avatar no es válida.');
        return;
      }

      const actualizado = servicio.actualizarAccion(usuarioId, accion);
      if (!actualizado) {
        emitirError(socket, 'Debes unirte a una sala antes de ejecutar una acción.');
        return;
      }

      const paquete = crearPaquete(
        EVENTOS_SOCKET.JUGADOR_ACCION_ACTUALIZADA,
        actualizado.salaActual,
        usuarioId,
        actualizado.accion
      );
      io.to(actualizado.salaActual).emit(EVENTOS_SOCKET.JUGADOR_ACCION_ACTUALIZADA, paquete);
    });

    // Sincronizar emoji flotante sobre el avatar (string corto o null para limpiarlo)
    socket.on(EVENTOS_SOCKET.JUGADOR_EMOJI, (emojiRaw: unknown) => {
      let emoji: string | null = null;

      if (emojiRaw === null || emojiRaw === '') {
        emoji = null;
      } else if (typeof emojiRaw === 'string') {
        emoji = emojiRaw.trim().slice(0, 8);
      } else {
        emitirError(socket, 'El emoji enviado no es válido.');
        return;
      }

      const actualizado = servicio.actualizarEmoji(usuarioId, emoji);
      if (!actualizado) {
        emitirError(socket, 'Debes unirte a una sala antes de enviar un emoji.');
        return;
      }

      const paquete = crearPaquete(
        EVENTOS_SOCKET.JUGADOR_EMOJI_MOSTRADO,
        actualizado.salaActual,
        usuarioId,
        actualizado.emoji
      );
      io.to(actualizado.salaActual).emit(EVENTOS_SOCKET.JUGADOR_EMOJI_MOSTRADO, paquete);
    });

    // Recibir mensaje de chat, filtrarlo funcionalmente y enviarlo solo a la sala actual
    socket.on(EVENTOS_SOCKET.CHAT_ENVIAR, (datosRaw: unknown) => {
      const textoCrudo = extraerTextoChat(datosRaw);
      if (textoCrudo === null) {
        emitirError(socket, 'El mensaje de chat no es válido.');
        return;
      }

      const salaActual = gestorSalas.obtenerSalaDeUsuario(usuarioId);
      if (!salaActual) {
        emitirError(socket, 'Debes unirte a una sala antes de escribir en el chat.');
        return;
      }

      const resultado = servicio.procesarMensajeChat(usuarioId, nombreUsuario, textoCrudo);
      if (!resultado) {
        return;
      }

      if (resultado.fueCensurado) {
        console.log(
          `[CHAT] Mensaje filtrado para ${nombreUsuario} en ${salaActual}: ${resultado.palabrasDetectadas.join(', ')}`
        );
      }

      const paquete = crearPaquete(
        EVENTOS_SOCKET.CHAT_MENSAJE,
        salaActual,
        usuarioId,
        resultado.mensaje
      );
      io.to(salaActual).emit(EVENTOS_SOCKET.CHAT_MENSAJE, paquete);
    });

    // Desconexión: limpia al jugador de su sala solo si este sigue siendo su socket activo
    socket.on('disconnect', () => {
      console.log(`[SOCKET] Usuario desconectado: ${nombreUsuario} (${socket.id})`);

      if (socketActivoPorUsuario.get(usuarioId) === socket.id) {
        socketActivoPorUsuario.delete(usuarioId);
        sacarDeSalaYNotificar(io, socket, servicio, usuarioId);
      }
    });
  });

  return gestorSalas;
}

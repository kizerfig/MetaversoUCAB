import { io, Socket } from 'socket.io-client';
import { EVENTOS_SOCKET } from '../../../compartido/constantes/eventosSocket';
import { IdSala } from '../../../compartido/constantes/salas';
import {
  AccionAvatar,
  ConfiguracionAvatar,
  EstadoJugador,
  MensajeChat,
  Posicion2D,
} from '../../../compartido/tipos/juego';
import { PaqueteSocket } from '../../../compartido/tipos/red';
import { obtenerSesionLocal } from './clienteApi';

export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:3000';

// Tipos de carga que envía el servidor en los eventos de sala y error
export interface CargaEstadoSala {
  readonly jugadores: readonly EstadoJugador[];
}

export interface CargaJugadorSalio {
  readonly usuarioId: string;
  readonly nombreUsuario: string;
}

export interface ErrorSocket {
  readonly mensaje: string;
  readonly marcaTiempo: number;
}

type CallbackEvento<T> = (datos: T) => void;

// Cliente Socket.io tipado para comunicarse con el servidor en tiempo real
export class ClienteSocket {
  private socket: Socket | null = null;
  private salaActual: IdSala | null = null;

  // 1. Conexión y desconexión usando el token JWT guardado al iniciar sesión
  conectar(tokenPersonalizado?: string): boolean {
    const token = tokenPersonalizado ?? obtenerSesionLocal()?.token;

    if (!token) {
      console.warn('[SOCKET-CLIENTE] No hay token JWT disponible para conectarse.');
      return false;
    }

    if (this.socket && this.socket.connected) {
      return true;
    }

    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }

    this.socket = io(SOCKET_URL, {
      auth: { token },
      autoConnect: true,
    });

    this.socket.on('connect', () => {
      console.log(`[SOCKET-CLIENTE] Conectado al servidor (${this.socket?.id})`);
    });

    this.socket.on('disconnect', (motivo: string) => {
      console.log(`[SOCKET-CLIENTE] Desconectado: ${motivo}`);
    });

    this.socket.on('connect_error', (error: Error) => {
      console.error(`[SOCKET-CLIENTE] Error de conexión: ${error.message}`);
    });

    return true;
  }

  desconectar(): void {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
    this.salaActual = null;
  }

  estaConectado(): boolean {
    return this.socket !== null && this.socket.connected;
  }

  obtenerSalaActual(): IdSala | null {
    return this.salaActual;
  }

  // 2. Funciones auxiliares para emitir y escuchar eventos con seguridad
  private emitirEvento(evento: string, carga?: unknown): void {
    if (!this.socket) {
      console.warn(`[SOCKET-CLIENTE] No estás conectado. No se envió "${evento}".`);
      return;
    }

    if (carga !== undefined) {
      this.socket.emit(evento, carga);
    } else {
      this.socket.emit(evento);
    }
  }

  private escucharEvento<T>(evento: string, callback: CallbackEvento<T>): () => void {
    const socketActual = this.socket;

    if (!socketActual) {
      console.warn(`[SOCKET-CLIENTE] No hay socket activo para escuchar "${evento}".`);
      return () => {};
    }

    socketActual.on(evento, callback);

    return () => {
      socketActual.off(evento, callback);
    };
  }

  // 3. Eventos de salida (cliente -> servidor)
  unirseSala(
    salaId: IdSala,
    posicion?: Posicion2D,
    avatar?: Partial<ConfiguracionAvatar>
  ): void {
    this.salaActual = salaId;
    this.emitirEvento(EVENTOS_SOCKET.SALA_UNIRSE, { salaId, posicion, avatar });
  }

  salirSala(): void {
    this.salaActual = null;
    this.emitirEvento(EVENTOS_SOCKET.SALA_SALIR);
  }

  enviarMovimiento(posicion: Posicion2D): void {
    this.emitirEvento(EVENTOS_SOCKET.JUGADOR_MOVER, posicion);
  }

  enviarAvatar(cambios: Partial<ConfiguracionAvatar>): void {
    this.emitirEvento(EVENTOS_SOCKET.JUGADOR_AVATAR, cambios);
  }

  enviarAccion(accion: AccionAvatar): void {
    this.emitirEvento(EVENTOS_SOCKET.JUGADOR_ACCION, accion);
  }

  enviarEmoji(emoji: string | null): void {
    this.emitirEvento(EVENTOS_SOCKET.JUGADOR_EMOJI, emoji);
  }

  enviarMensajeChat(texto: string): void {
    this.emitirEvento(EVENTOS_SOCKET.CHAT_ENVIAR, { texto });
  }

  // 4. Eventos de entrada (servidor -> cliente), todos devuelven una función para desuscribirse
  alConectar(callback: () => void): () => void {
    return this.escucharEvento('connect', callback);
  }

  alDesconectar(callback: (motivo: string) => void): () => void {
    return this.escucharEvento('disconnect', callback);
  }

  alErrorConexion(callback: (error: Error) => void): () => void {
    return this.escucharEvento('connect_error', callback);
  }

  alErrorSocket(callback: CallbackEvento<ErrorSocket>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.ERROR_SOCKET, callback);
  }

  alEstadoSala(callback: CallbackEvento<PaqueteSocket<CargaEstadoSala>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.SALA_ESTADO, callback);
  }

  alJugadorEntro(callback: CallbackEvento<PaqueteSocket<EstadoJugador>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.SALA_JUGADOR_ENTRO, callback);
  }

  alJugadorSalio(callback: CallbackEvento<PaqueteSocket<CargaJugadorSalio>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.SALA_JUGADOR_SALIO, callback);
  }

  alJugadorMovido(callback: CallbackEvento<PaqueteSocket<Posicion2D>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.JUGADOR_MOVIDO, callback);
  }

  alAvatarActualizado(callback: CallbackEvento<PaqueteSocket<ConfiguracionAvatar>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.JUGADOR_AVATAR_ACTUALIZADO, callback);
  }

  alAccionActualizada(callback: CallbackEvento<PaqueteSocket<AccionAvatar>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.JUGADOR_ACCION_ACTUALIZADA, callback);
  }

  alEmojiMostrado(callback: CallbackEvento<PaqueteSocket<string | null>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.JUGADOR_EMOJI_MOSTRADO, callback);
  }

  alMensajeChat(callback: CallbackEvento<PaqueteSocket<MensajeChat>>): () => void {
    return this.escucharEvento(EVENTOS_SOCKET.CHAT_MENSAJE, callback);
  }
}

// Instancia compartida para usar en ChatUI, escenas Phaser y cualquier otro módulo
export const clienteSocket = new ClienteSocket();

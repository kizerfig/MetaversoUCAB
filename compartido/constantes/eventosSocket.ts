// Contrato compartido de nombres de eventos Socket.io entre cliente y servidor
// (usar siempre estas constantes evita errores por escribir mal un evento)

export const EVENTOS_SOCKET = {
  // Eventos de sala (aislamiento entre 'biblioteca-p2' y 'desarrollo-estudiantil')
  SALA_UNIRSE: 'sala:unirse',
  SALA_SALIR: 'sala:salir',
  SALA_ESTADO: 'sala:estado',
  SALA_JUGADOR_ENTRO: 'sala:jugador_entro',
  SALA_JUGADOR_SALIO: 'sala:jugador_salio',

  // Eventos de sincronización del jugador
  JUGADOR_MOVER: 'jugador:mover',
  JUGADOR_MOVIDO: 'jugador:movido',
  JUGADOR_AVATAR: 'jugador:avatar',
  JUGADOR_AVATAR_ACTUALIZADO: 'jugador:avatar_actualizado',
  JUGADOR_ACCION: 'jugador:accion',
  JUGADOR_ACCION_ACTUALIZADA: 'jugador:accion_actualizada',
  JUGADOR_EMOJI: 'jugador:emoji',
  JUGADOR_EMOJI_MOSTRADO: 'jugador:emoji_mostrado',

  // Eventos de chat en tiempo real
  CHAT_ENVIAR: 'chat:enviar',
  CHAT_MENSAJE: 'chat:mensaje',

  // Evento para avisar errores de validación o red al cliente
  ERROR_SOCKET: 'socket:error',
} as const;

export type NombreEventoSocket = (typeof EVENTOS_SOCKET)[keyof typeof EVENTOS_SOCKET];

import { LONGITUD_MAXIMA_MENSAJE } from '../../../../compartido/constantes/palabrasProhibidas';
import { IdSala, SALAS_ACTIVAS } from '../../../../compartido/constantes/salas';
import { MensajeChat } from '../../../../compartido/tipos/juego';
import { obtenerSesionLocal } from '../../red/clienteApi';
import { clienteSocket, ClienteSocket } from '../../red/clienteSocket';

// Opciones iniciales para configurar el panel de chat
export interface OpcionesChatUI {
  contenedor?: HTMLElement;
  onEnviarMensaje?: (texto: string) => void;
  onMensajeRecibido?: (mensaje: MensajeChat) => void;
}

// Formatea la hora del mensaje en formato legible HH:MM
function formatearHora(marcaTiempo: number): string {
  const fecha = new Date(marcaTiempo);
  const horas = String(fecha.getHours()).padStart(2, '0');
  const minutos = String(fecha.getMinutes()).padStart(2, '0');
  return `${horas}:${minutos}`;
}

// Nombre amigable de cada sala para mostrar en la cabecera del chat
function obtenerNombreSala(salaId: IdSala): string {
  if (salaId === SALAS_ACTIVAS.BIBLIOTECA_P2) {
    return 'Biblioteca Piso 2';
  } else {
    return 'Desarrollo Estudiantil';
  }
}

// Componente de interfaz de chat conectado a Socket.io en tiempo real
export class ChatUI {
  private readonly raiz: HTMLDivElement;
  private readonly tituloSala: HTMLSpanElement;
  private readonly botonPlegar: HTMLButtonElement;
  private readonly cuerpo: HTMLDivElement;
  private readonly listaMensajes: HTMLDivElement;
  private readonly formulario: HTMLFormElement;
  private readonly campoTexto: HTMLInputElement;
  private readonly botonEnviar: HTMLButtonElement;
  private readonly estadoVacio: HTMLDivElement;

  private onEnviarMensaje: ((texto: string) => void) | null;
  private onMensajeRecibido: ((mensaje: MensajeChat) => void) | null;
  private desuscribirSocket: Array<() => void> = [];
  private salaActualId: IdSala | null = null;
  private plegado = false;
  private totalMensajes = 0;

  constructor(opciones: OpcionesChatUI = {}) {
    this.onEnviarMensaje = opciones.onEnviarMensaje ?? null;
    this.onMensajeRecibido = opciones.onMensajeRecibido ?? null;

    // 1. Contenedor principal flotante abajo a la izquierda (sin tapar el dock central)
    this.raiz = document.createElement('div');
    this.raiz.id = 'panel-chat-ucab';
    this.raiz.style.cssText =
      "position:fixed;left:14px;bottom:14px;width:300px;z-index:1100;background-color:#0f172a;color:#ffffff;border:2px solid #63c2ff;border-radius:10px;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;overflow:hidden;";

    // 2. Cabecera con nombre de la sala y botón para minimizar/abrir
    const cabecera = document.createElement('div');
    cabecera.style.cssText =
      'display:flex;justify-content:space-between;align-items:center;padding:6px 10px;background-color:#053b5e;border-bottom:1px solid #3898d4;font-size:12px;font-weight:700;';

    this.tituloSala = document.createElement('span');
    this.tituloSala.textContent = 'Chat de sala';

    this.botonPlegar = document.createElement('button');
    this.botonPlegar.type = 'button';
    this.botonPlegar.textContent = '–';
    this.botonPlegar.style.cssText =
      'background:transparent;color:#ffffff;border:1px solid #63c2ff;border-radius:4px;padding:0 6px;font-size:12px;font-weight:700;cursor:pointer;';

    cabecera.appendChild(this.tituloSala);
    cabecera.appendChild(this.botonPlegar);

    // 3. Cuerpo del chat: lista de mensajes y formulario de envío
    this.cuerpo = document.createElement('div');

    this.listaMensajes = document.createElement('div');
    this.listaMensajes.style.cssText =
      'height:150px;overflow-y:auto;padding:8px;display:flex;flex-direction:column;gap:6px;font-size:12.5px;';

    this.estadoVacio = document.createElement('div');
    this.estadoVacio.textContent = 'Aún no hay mensajes en esta sala.';
    this.estadoVacio.style.cssText =
      'color:#94a3b8;font-size:12px;text-align:center;margin-top:46px;';
    this.listaMensajes.appendChild(this.estadoVacio);

    this.formulario = document.createElement('form');
    this.formulario.style.cssText =
      'display:flex;gap:6px;padding:6px 8px;border-top:1px solid #1e293b;background-color:#0f172a;';

    this.campoTexto = document.createElement('input');
    this.campoTexto.type = 'text';
    this.campoTexto.maxLength = LONGITUD_MAXIMA_MENSAJE;
    this.campoTexto.placeholder = 'Escribe un mensaje...';
    this.campoTexto.autocomplete = 'off';
    this.campoTexto.style.cssText =
      'flex:1;min-width:0;padding:6px 8px;border-radius:6px;border:1px solid #3898d4;background-color:#1e293b;color:#ffffff;font-size:12.5px;font-family:inherit;outline:none;';

    this.botonEnviar = document.createElement('button');
    this.botonEnviar.type = 'submit';
    this.botonEnviar.textContent = 'Enviar';
    this.botonEnviar.style.cssText =
      'padding:6px 10px;border-radius:6px;border:none;background-color:#159960;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer;font-family:inherit;';

    this.formulario.appendChild(this.campoTexto);
    this.formulario.appendChild(this.botonEnviar);

    this.cuerpo.appendChild(this.listaMensajes);
    this.cuerpo.appendChild(this.formulario);

    this.raiz.appendChild(cabecera);
    this.raiz.appendChild(this.cuerpo);

    const contenedor = opciones.contenedor ?? document.body;
    contenedor.appendChild(this.raiz);

    this.registrarEventosDOM();
  }

  // 4. Eventos del DOM (minimizar, escribir sin afectar el juego y enviar mensaje)
  private registrarEventosDOM(): void {
    this.botonPlegar.addEventListener('click', () => {
      this.alternarPlegado();
    });

    // Evita que al escribir teclas (como WASD o espacio) se disparen eventos del lienzo Phaser
    this.campoTexto.addEventListener('keydown', (evento) => {
      evento.stopPropagation();
    });

    this.formulario.addEventListener('submit', (evento) => {
      evento.preventDefault();
      this.manejarEnvio();
    });
  }

  private manejarEnvio(): void {
    const texto = this.campoTexto.value.trim();
    if (texto === '') {
      return;
    }

    if (this.onEnviarMensaje) {
      this.onEnviarMensaje(texto);
    }

    this.campoTexto.value = '';
    this.campoTexto.focus();
  }

  // 5. Conexión en tiempo real con el cliente Socket.io
  conectarConSocket(socket: ClienteSocket = clienteSocket): () => void {
    // Limpiamos suscripciones anteriores para no duplicar mensajes
    this.desconectarDeSocket();

    this.configurarAlEnviar((texto) => {
      if (!socket.estaConectado()) {
        this.mostrarAvisoSistema('Sin conexión con el servidor de chat.');
        return;
      }
      socket.enviarMensajeChat(texto);
    });

    // Cuando el servidor confirma entrada a una sala, limpiamos el historial si es otra sala
    const quitarEstado = socket.alEstadoSala((paquete) => {
      this.cambiarSala(paquete.salaId);
    });

    // Cuando llega un mensaje ya filtrado desde el servidor
    const quitarMensaje = socket.alMensajeChat((paquete) => {
      const mensaje = paquete.carga;

      // Si estamos en una sala distinta a la del mensaje, lo ignoramos
      if (this.salaActualId && mensaje.salaId !== this.salaActualId) {
        return;
      }

      const miUsuarioId = obtenerSesionLocal()?.usuario.id;
      const esMio = miUsuarioId !== undefined && mensaje.usuarioId === miUsuarioId;

      this.agregarMensaje(mensaje, esMio);

      // Avisa si hay burbujas flotantes escuchando mensajes nuevos
      if (this.onMensajeRecibido) {
        this.onMensajeRecibido(mensaje);
      }
    });

    // Muestra avisos si el servidor rechaza algo (ej. enviar sin estar en una sala)
    const quitarError = socket.alErrorSocket((error) => {
      this.mostrarAvisoSistema(`Aviso: ${error.mensaje}`);
    });

    this.desuscribirSocket = [quitarEstado, quitarMensaje, quitarError];

    return () => {
      this.desconectarDeSocket();
    };
  }

  desconectarDeSocket(): void {
    for (const quitar of this.desuscribirSocket) {
      quitar();
    }
    this.desuscribirSocket = [];
  }

  // 6. Métodos públicos para controlar el chat desde el exterior
  configurarAlEnviar(callback: (texto: string) => void): void {
    this.onEnviarMensaje = callback;
  }

  configurarAlRecibir(callback: (mensaje: MensajeChat) => void): void {
    this.onMensajeRecibido = callback;
  }

  establecerSala(nombreSala: string): void {
    this.tituloSala.textContent = `Chat - ${nombreSala}`;
  }

  // Cambia de sala, limpia el historial anterior y actualiza el título
  cambiarSala(salaId: IdSala, nombrePersonalizado?: string): void {
    const cambioSala = this.salaActualId !== salaId;
    this.salaActualId = salaId;

    const nombre = nombrePersonalizado ?? obtenerNombreSala(salaId);
    this.establecerSala(nombre);

    if (cambioSala) {
      this.limpiarMensajes();
      this.mostrarAvisoSistema(`Entraste a ${nombre}.`);
    }
  }

  agregarMensaje(mensaje: MensajeChat, esMio: boolean = false): void {
    if (this.totalMensajes === 0) {
      this.estadoVacio.remove();
    }

    const fila = document.createElement('div');
    fila.style.cssText =
      'padding:4px 6px;border-radius:6px;background-color:#1e293b;word-break:break-word;line-height:1.35;';

    const autor = document.createElement('strong');
    autor.textContent = `${mensaje.nombreUsuario}: `;
    autor.style.color = esMio ? '#ffd43b' : '#63c2ff';

    const texto = document.createElement('span');
    texto.textContent = mensaje.texto;

    const hora = document.createElement('span');
    hora.textContent = ` (${formatearHora(mensaje.marcaTiempo)})`;
    hora.style.cssText = 'color:#94a3b8;font-size:10.5px;';

    fila.appendChild(autor);
    fila.appendChild(texto);
    fila.appendChild(hora);

    this.listaMensajes.appendChild(fila);
    this.totalMensajes += 1;
    this.listaMensajes.scrollTop = this.listaMensajes.scrollHeight;
  }

  mostrarAvisoSistema(texto: string): void {
    if (this.totalMensajes === 0) {
      this.estadoVacio.remove();
    }

    const fila = document.createElement('div');
    fila.textContent = texto;
    fila.style.cssText = 'color:#94a3b8;font-size:11.5px;font-style:italic;text-align:center;';

    this.listaMensajes.appendChild(fila);
    this.totalMensajes += 1;
    this.listaMensajes.scrollTop = this.listaMensajes.scrollHeight;
  }

  limpiarMensajes(): void {
    this.listaMensajes.innerHTML = '';
    this.totalMensajes = 0;
    this.listaMensajes.appendChild(this.estadoVacio);
  }

  alternarPlegado(): void {
    this.plegado = !this.plegado;
    if (this.plegado) {
      this.cuerpo.style.display = 'none';
      this.botonPlegar.textContent = '+';
    } else {
      this.cuerpo.style.display = 'block';
      this.botonPlegar.textContent = '–';
    }
  }

  mostrar(): void {
    this.raiz.style.display = 'block';
  }

  ocultar(): void {
    this.raiz.style.display = 'none';
  }

  habilitarEntrada(habilitado: boolean): void {
    this.campoTexto.disabled = !habilitado;
    this.botonEnviar.disabled = !habilitado;
    if (habilitado) {
      this.campoTexto.placeholder = 'Escribe un mensaje...';
    } else {
      this.campoTexto.placeholder = 'Inicia sesión para chatear';
    }
  }

  destruir(): void {
    this.desconectarDeSocket();
    this.raiz.remove();
  }
}

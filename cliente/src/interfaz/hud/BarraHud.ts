import { AccionAvatar } from '../../../../compartido/tipos/juego';
import { busEventos } from '../../red/BusEventos';
import {
  actualizarMonedasSesionLocal,
  cerrarSesionLocal,
  obtenerSesionLocal,
} from '../../red/clienteApi';
import { abrirModalAvatarEInventario } from '../inventario/ModalAvatarEInventario';

/**
 * HUD superior e inferior con colores planos fijos y contraste limpio.
 */
export function inicializarBarraHud(): void {
  const hud = document.createElement('div');
  hud.id = 'hud-metaverso';
  hud.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:1000;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased;";

  hud.innerHTML = `
    <!-- Barra superior -->
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px;gap:12px;">
      <div id="hud-titulo-sala" style="pointer-events:auto;background-color:#053b5e;color:#ffffff;border:2px solid #ffffff;border-radius:10px;padding:8px 16px;font-weight:800;font-size:13.5px;">
        🗺️ Mapa del Campus UCAB Guayana
      </div>

      <div style="pointer-events:auto;display:flex;align-items:center;gap:10px;">
        <div id="hud-monedas" style="background-color:#053b5e;color:#ffd43b;border:2px solid #ffd43b;border-radius:10px;padding:7px 14px;font-weight:800;font-size:13.5px;">
          🪙 0
        </div>
        <button id="hud-btn-inventario" style="font-family:inherit;background-color:#159960;color:#ffffff;border:2px solid #ffffff;border-radius:10px;padding:8px 14px;font-weight:700;font-size:12.5px;cursor:pointer;">
          🎒 Personaje e Inventario
        </button>
        <button id="hud-btn-sesion" style="font-family:inherit;background-color:#ffd43b;color:#0f172a;border:2px solid #053b5e;border-radius:10px;padding:8px 14px;font-weight:800;font-size:12.5px;cursor:pointer;">
          🔐 Iniciar Sesión
        </button>
      </div>
    </div>

    <!-- Notificación flotante -->
    <div id="hud-toast" style="display:none;position:fixed;top:68px;left:50%;transform:translateX(-50%);background-color:#053b5e;color:#ffffff;border:2px solid #ffd43b;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:700;"></div>

    <!-- Barra inferior de acciones rápidas -->
    <div id="hud-dock-inferior" style="display:none;position:fixed;bottom:14px;left:50%;transform:translateX(-50%);pointer-events:auto;background-color:#053b5e;border:2px solid #ffffff;border-radius:14px;padding:8px 14px;gap:8px;align-items:center;">
      <button id="hud-btn-mapa" style="font-family:inherit;background-color:#b85d3b;color:#ffffff;border:2px solid #ffd43b;border-radius:9px;padding:7px 13px;font-weight:700;font-size:12.5px;cursor:pointer;">
        🗺️ Mapa
      </button>
      <div style="width:1px;height:24px;background-color:#3898d4;margin:0 2px;"></div>
      <button data-accion="saludando" style="font-family:inherit;background-color:#07598c;color:#ffffff;border:1.5px solid #63c2ff;border-radius:9px;padding:7px 12px;font-weight:700;font-size:12.5px;cursor:pointer;">
        👋 Saludar
      </button>
      <button data-accion="bailando" style="font-family:inherit;background-color:#07598c;color:#ffffff;border:1.5px solid #63c2ff;border-radius:9px;padding:7px 12px;font-weight:700;font-size:12.5px;cursor:pointer;">
        💃 Bailar
      </button>
      <button data-accion="sentado" style="font-family:inherit;background-color:#07598c;color:#ffffff;border:1.5px solid #63c2ff;border-radius:9px;padding:7px 12px;font-weight:700;font-size:12.5px;cursor:pointer;">
        🪑 Sentarse
      </button>
      <div style="width:1px;height:24px;background-color:#3898d4;margin:0 2px;"></div>
      <button data-emoji="😄" style="background-color:#07598c;border:1.5px solid #63c2ff;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">😄</button>
      <button data-emoji="❤️" style="background-color:#07598c;border:1.5px solid #63c2ff;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">❤️</button>
      <button data-emoji="📚" style="background-color:#07598c;border:1.5px solid #63c2ff;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">📚</button>
      <button data-emoji="❓" style="background-color:#07598c;border:1.5px solid #63c2ff;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">❓</button>
    </div>
  `;

  document.body.appendChild(hud);

  const elTitulo = hud.querySelector('#hud-titulo-sala') as HTMLDivElement;
  const elMonedas = hud.querySelector('#hud-monedas') as HTMLDivElement;
  const elBtnSesion = hud.querySelector('#hud-btn-sesion') as HTMLButtonElement;
  const elBtnInventario = hud.querySelector('#hud-btn-inventario') as HTMLButtonElement;
  const elDock = hud.querySelector('#hud-dock-inferior') as HTMLDivElement;
  const elToast = hud.querySelector('#hud-toast') as HTMLDivElement;
  let timerToast: number | undefined;

  const mostrarToast = (texto: string): void => {
    elToast.textContent = texto;
    elToast.style.display = 'block';
    window.clearTimeout(timerToast);
    timerToast = window.setTimeout(() => {
      elToast.style.display = 'none';
    }, 3200);
  };

  const refrescarEstadoSesion = (): void => {
    const sesion = obtenerSesionLocal();
    if (sesion) {
      elMonedas.textContent = `🪙 ${sesion.usuario.monedas}`;
      elBtnSesion.textContent = `👤 ${sesion.usuario.nombreUsuario} (Salir)`;
      elBtnSesion.style.backgroundColor = '#07598c';
      elBtnSesion.style.color = '#ffffff';
      elBtnSesion.style.borderColor = '#ffffff';
    } else {
      elMonedas.textContent = '🪙 0 (Invitado)';
      elBtnSesion.textContent = '🔐 Iniciar Sesión';
      elBtnSesion.style.backgroundColor = '#ffd43b';
      elBtnSesion.style.color = '#0f172a';
      elBtnSesion.style.borderColor = '#053b5e';
    }
  };

  refrescarEstadoSesion();

  hud.querySelector('#hud-btn-mapa')?.addEventListener('click', () => {
    busEventos.emitir('navegar:campus', undefined);
  });

  hud.querySelectorAll<HTMLButtonElement>('[data-accion]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const accion = btn.dataset.accion as AccionAvatar;
      busEventos.emitir('jugador:accion', accion);
    });
  });

  hud.querySelectorAll<HTMLButtonElement>('[data-emoji]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emoji = btn.dataset.emoji ?? '😄';
      busEventos.emitir('jugador:emoji', emoji);
    });
  });

  elBtnSesion.addEventListener('click', () => {
    const sesion = obtenerSesionLocal();
    if (sesion) {
      cerrarSesionLocal();
      refrescarEstadoSesion();
      busEventos.emitir('navegar:campus', undefined);
      busEventos.emitir('menu:abrir-acceso', { vista: 'inicio' });
    } else {
      busEventos.emitir('menu:abrir-acceso', { vista: 'login' });
    }
  });

  elBtnInventario.addEventListener('click', () => {
    void abrirModalAvatarEInventario();
  });

  busEventos.suscribir('sesion:actualizada', () => {
    refrescarEstadoSesion();
  });

  busEventos.suscribir('sala:cambiada', ({ titulo, enSalaJugable }) => {
    elTitulo.textContent = titulo;
    elDock.style.display = enSalaJugable ? 'flex' : 'none';
  });

  busEventos.suscribir('monedas:actualizadas', (monedas) => {
    actualizarMonedasSesionLocal(monedas);
    refrescarEstadoSesion();
  });

  busEventos.suscribir('notificacion:mostrar', (mensaje) => {
    mostrarToast(mensaje);
  });
}

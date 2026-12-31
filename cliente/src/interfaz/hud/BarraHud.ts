import { AccionAvatar } from '../../../../compartido/tipos/juego';
import {
  CATALOGO_PERSONAJES_POKEMON,
  resolverPersonajePokemon,
} from '../../entidades/catalogoSpritesPokemon';
import { busEventos } from '../../red/BusEventos';
import {
  actualizarAvatarSesionLocal,
  actualizarMonedasSesionLocal,
  cerrarSesionLocal,
  comprarItemApi,
  guardarAvatarApi,
  obtenerInventarioApi,
  obtenerSesionLocal,
} from '../../red/clienteApi';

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
    const sesion = obtenerSesionLocal();
    if (!sesion) {
      mostrarToast('🔐 Crea tu personaje o inicia sesión primero.');
      busEventos.emitir('menu:abrir-acceso', { vista: 'inicio' });
      return;
    }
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

async function abrirModalAvatarEInventario(): Promise<void> {
  document.getElementById('modal-inventario-ucab')?.remove();
  const modal = document.createElement('div');
  modal.id = 'modal-inventario-ucab';
  modal.setAttribute('data-modal-activo', 'true');
  modal.style.cssText =
    "position:fixed;inset:0;background-color:rgba(5,59,94,0.88);display:flex;align-items:center;justify-content:center;z-index:5000;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;padding:16px;";

  modal.innerHTML = `<div style="background-color:#0b7bc1;color:#ffffff;border:3px solid #ffffff;padding:24px;border-radius:14px;font-weight:700;">Cargando inventario...</div>`;
  document.body.appendChild(modal);

  const res = await obtenerInventarioApi();
  const sesion = obtenerSesionLocal();
  if (!res.exito || !res.datos || !sesion) {
    modal.remove();
    busEventos.emitir('notificacion:mostrar', '⚠️ Error al cargar inventario.');
    return;
  }

  const datos = res.datos;
  const avatarActual = sesion.usuario.avatar ?? {
    colorPiel: '#f1c27d',
    colorRopa: '#003366',
    ropaId: 'chico-hilbert',
    accesorioId: null,
  };
  let ropaSeleccionada = resolverPersonajePokemon(avatarActual.ropaId).ropaId;
  const codigosPoseidos = new Set(datos.items.map((i) => i.codigo));

  const pintarModal = (): void => {
    const actual = resolverPersonajePokemon(ropaSeleccionada);

    modal.innerHTML = `
      <div style="background-color:#0b7bc1;color:#ffffff;border:3px solid #ffffff;border-radius:18px;max-width:800px;width:100%;max-height:88vh;overflow-y:auto;padding:22px;">
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #63c2ff;padding-bottom:12px;margin-bottom:16px;">
          <div>
            <h3 style="margin:0;font-size:20px;color:#ffffff;">🎒 Mi Personaje Pokémon e Inventario</h3>
            <p style="margin:4px 0 0;font-size:13.5px;color:#ffffff;">Saldo disponible: <strong style="color:#ffd43b;">🪙 ${datos.monedas} monedas</strong></p>
          </div>
          <button id="cerrar-inv" style="background-color:#053b5e;border:2px solid #ffffff;color:#ffffff;border-radius:8px;padding:5px 12px;font-weight:800;cursor:pointer;">✕</button>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1.2fr;gap:18px;">
          <!-- Columna Personaje 1:1 -->
          <div style="background-color:#07598c;padding:16px;border-radius:14px;border:2px solid #63c2ff;">
            <h4 style="margin:0 0 12px;color:#ffd43b;">Personaje Pokémon 1:1</h4>
            <div style="text-align:center;margin-bottom:12px;">
              <img src="${actual.rutaTrainerPng}" style="height:106px;image-rendering:pixelated;" alt="${actual.nombre}" />
              <div style="font-weight:800;font-size:14px;margin-top:4px;">${actual.nombre}</div>
            </div>

            <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px;">
              ${CATALOGO_PERSONAJES_POKEMON.map(
                (p) => `
                <button type="button" data-elegir-poke="${p.ropaId}" style="padding:6px;border-radius:8px;cursor:pointer;background-color:${
                  ropaSeleccionada === p.ropaId ? '#ffd43b' : '#053b5e'
                };color:${
                  ropaSeleccionada === p.ropaId ? '#0f172a' : '#ffffff'
                };border:2px solid #ffffff;font-size:11.5px;font-weight:800;">
                  ${p.nombre.split(' ')[0]}
                </button>
              `
              ).join('')}
            </div>

            <button id="btn-guardar-avatar" style="width:100%;background-color:#159960;color:#ffffff;border:2px solid #0a5232;border-bottom:4px solid #0a5232;padding:10px;border-radius:10px;font-weight:800;cursor:pointer;">
              Guardar Personaje
            </button>

            <h4 style="margin:18px 0 8px;color:#ffd43b;font-size:14px;">Mis Objetos (${datos.items.length})</h4>
            <div style="font-size:13px;color:#ffffff;display:flex;flex-direction:column;gap:5px;">
              ${
                datos.items.length === 0
                  ? '<span>Aún no tienes objetos. Juega minijuegos o explora las salas.</span>'
                  : datos.items.map((i) => `<div>• <strong>${i.nombre}</strong> (${i.categoria})</div>`).join('')
              }
            </div>
          </div>

          <!-- Columna Tienda -->
          <div style="background-color:#07598c;padding:16px;border-radius:14px;border:2px solid #63c2ff;">
            <h4 style="margin:0 0 12px;color:#ffd43b;">Catálogo UCAB (Canjea tus monedas ODS)</h4>
            <div style="display:flex;flex-direction:column;gap:10px;">
              ${datos.catalogo
                .filter((c) => c.categoria !== 'objeto_sala')
                .map((item) => {
                  const yaTiene = codigosPoseidos.has(item.codigo) || item.precio === 0;
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;background-color:#053b5e;padding:10px 12px;border-radius:10px;border:1.5px solid #63c2ff;">
                      <div>
                        <div style="font-weight:800;font-size:13.5px;color:#ffffff;">${item.nombre}</div>
                        <div style="font-size:12px;color:#d8f1ff;">${item.descripcion ?? ''}</div>
                      </div>
                      ${
                        yaTiene
                          ? `<span style="font-size:12px;color:#ffd43b;font-weight:800;">✔ Desbloqueado</span>`
                          : `<button data-comprar="${item.codigo}" style="background-color:#ffd43b;color:#0f172a;border:2px solid #ffffff;padding:6px 12px;border-radius:8px;font-weight:800;font-size:12px;cursor:pointer;">🪙 ${item.precio}</button>`
                      }
                    </div>
                  `;
                })
                .join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    modal.querySelector('#cerrar-inv')?.addEventListener('click', () => modal.remove());

    modal.querySelectorAll<HTMLButtonElement>('[data-elegir-poke]').forEach((b) => {
      b.addEventListener('click', () => {
        ropaSeleccionada = b.dataset.elegirPoke ?? 'chico-hilbert';
        pintarModal();
      });
    });

    modal.querySelector('#btn-guardar-avatar')?.addEventListener('click', async () => {
      const r = await guardarAvatarApi({ ropaId: ropaSeleccionada });
      if (r.exito && r.datos) {
        actualizarAvatarSesionLocal(r.datos);
        busEventos.emitir('avatar:actualizado', r.datos);
        busEventos.emitir('notificacion:mostrar', '✅ Personaje Pokémon actualizado.');
        modal.remove();
      }
    });

    modal.querySelectorAll<HTMLButtonElement>('[data-comprar]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const codigo = btn.dataset.comprar!;
        const r = await comprarItemApi(codigo);
        if (r.exito && r.datos) {
          busEventos.emitir('monedas:actualizadas', r.datos.monedasRestantes);
          busEventos.emitir('notificacion:mostrar', `🛍️ ¡Compraste ${codigo}!`);
          void abrirModalAvatarEInventario();
        } else {
          busEventos.emitir('notificacion:mostrar', `⚠️ ${r.mensaje ?? 'No se pudo comprar'}`);
        }
      });
    });
  };

  pintarModal();
}

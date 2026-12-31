import { AccionAvatar } from '../../../../compartido/tipos/juego';
import { busEventos } from '../../red/BusEventos';
import {
  actualizarAvatarSesionLocal,
  actualizarMonedasSesionLocal,
  cerrarSesionLocal,
  comprarItemApi,
  guardarAvatarApi,
  guardarSesionLocal,
  iniciarSesionApi,
  obtenerInventarioApi,
  obtenerSesionLocal,
  registrarUsuarioApi,
} from '../../red/clienteApi';

/**
 * Interfaz superpuesta (HUD estilo Club Penguin + Modales conectados a API REST).
 * Funciona sobre el lienzo de Phaser 3 sin acoplarse a las escenas gracias a busEventos.
 */
export function inicializarBarraHud(): void {
  if (!document.getElementById('fuente-limpia-ucab')) {
    const link = document.createElement('link');
    link.id = 'fuente-limpia-ucab';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
    document.head.appendChild(link);
  }

  const hud = document.createElement('div');
  hud.id = 'hud-metaverso';
  hud.style.cssText =
    "position:fixed;inset:0;pointer-events:none;z-index:1000;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;-webkit-font-smoothing:antialiased;";

  hud.innerHTML = `
    <!-- Barra superior -->
    <div style="display:flex;justify-content:space-between;align-items:center;padding:12px 18px;gap:12px;">
      <div id="hud-titulo-sala" style="pointer-events:auto;background:rgba(15,23,42,0.92);color:#fde047;border:2px solid #eab308;border-radius:10px;padding:8px 16px;font-weight:800;font-size:13.5px;box-shadow:0 6px 18px rgba(0,0,0,0.4);">
        🗺️ Mapa del Campus UCAB Guayana
      </div>

      <div style="pointer-events:auto;display:flex;align-items:center;gap:10px;">
        <div id="hud-monedas" style="background:rgba(15,23,42,0.92);color:#fde047;border:2px solid #ca8a04;border-radius:10px;padding:7px 14px;font-weight:800;font-size:13.5px;box-shadow:0 6px 18px rgba(0,0,0,0.4);">
          🪙 0
        </div>
        <button id="hud-btn-inventario" style="font-family:inherit;background:#14532d;color:#dcfce7;border:2px solid #4ade80;border-radius:10px;padding:8px 14px;font-weight:700;font-size:12.5px;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,0.4);">
          🎒 Avatar e Inventario
        </button>
        <button id="hud-btn-sesion" style="font-family:inherit;background:#eab308;color:#0f172a;border:2px solid #fef08a;border-radius:10px;padding:8px 14px;font-weight:800;font-size:12.5px;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,0.4);">
          🔐 Iniciar Sesión
        </button>
      </div>
    </div>

    <!-- Notificación flotante -->
    <div id="hud-toast" style="display:none;position:fixed;top:68px;left:50%;transform:translateX(-50%);background:#0f172a;color:#fef08a;border:2px solid #eab308;border-radius:10px;padding:10px 18px;font-size:13px;font-weight:700;box-shadow:0 10px 24px rgba(0,0,0,0.5);"></div>

    <!-- Barra inferior de acciones rápidas -->
    <div id="hud-dock-inferior" style="display:none;position:fixed;bottom:14px;left:50%;transform:translateX(-50%);pointer-events:auto;background:rgba(15,23,42,0.94);border:2px solid #eab308;border-radius:14px;padding:8px 14px;gap:8px;align-items:center;box-shadow:0 12px 28px rgba(0,0,0,0.55);">
      <button id="hud-btn-mapa" style="font-family:inherit;background:#b85d3b;color:#fff;border:1.5px solid #fde047;border-radius:9px;padding:7px 13px;font-weight:700;font-size:12.5px;cursor:pointer;">
        🗺️ Mapa
      </button>
      <div style="width:1px;height:24px;background:#334155;margin:0 2px;"></div>
      <button data-accion="saludando" style="font-family:inherit;background:#1e293b;color:#f8fafc;border:1.5px solid #475569;border-radius:9px;padding:7px 12px;font-weight:600;font-size:12.5px;cursor:pointer;">
        👋 Saludar
      </button>
      <button data-accion="bailando" style="font-family:inherit;background:#1e293b;color:#f8fafc;border:1.5px solid #475569;border-radius:9px;padding:7px 12px;font-weight:600;font-size:12.5px;cursor:pointer;">
        💃 Bailar
      </button>
      <button data-accion="sentado" style="font-family:inherit;background:#1e293b;color:#f8fafc;border:1.5px solid #475569;border-radius:9px;padding:7px 12px;font-weight:600;font-size:12.5px;cursor:pointer;">
        🪑 Sentarse
      </button>
      <div style="width:1px;height:24px;background:#334155;margin:0 2px;"></div>
      <button data-emoji="😄" style="background:#1e293b;border:1.5px solid #475569;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">😄</button>
      <button data-emoji="❤️" style="background:#1e293b;border:1.5px solid #475569;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">❤️</button>
      <button data-emoji="📚" style="background:#1e293b;border:1.5px solid #475569;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">📚</button>
      <button data-emoji="❓" style="background:#1e293b;border:1.5px solid #475569;border-radius:9px;padding:5px 10px;font-size:16px;cursor:pointer;">❓</button>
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
      elBtnSesion.style.background = '#334155';
      elBtnSesion.style.color = '#f8fafc';
    } else {
      elMonedas.textContent = '🪙 0 (Invitado)';
      elBtnSesion.textContent = '🔐 Iniciar Sesión';
      elBtnSesion.style.background = '#eab308';
      elBtnSesion.style.color = '#0f172a';
    }
  };

  refrescarEstadoSesion();

  // Eventos del dock inferior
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
      mostrarToast('Sesión cerrada. Ahora navegas como invitado.');
      window.location.reload();
    } else {
      abrirModalAutenticacion(() => {
        refrescarEstadoSesion();
        window.location.reload();
      });
    }
  });

  elBtnInventario.addEventListener('click', () => {
    const sesion = obtenerSesionLocal();
    if (!sesion) {
      mostrarToast('🔐 Inicia sesión primero para personalizar tu avatar y ver tu inventario.');
      abrirModalAutenticacion(() => {
        refrescarEstadoSesion();
        window.location.reload();
      });
      return;
    }
    void abrirModalAvatarEInventario();
  });

  // Suscripciones al bus de eventos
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

function abrirModalAutenticacion(onExito: () => void): void {
  document.getElementById('modal-auth-ucab')?.remove();
  const modal = document.createElement('div');
  modal.id = 'modal-auth-ucab';
  modal.setAttribute('data-modal-activo', 'true');
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(7,14,26,0.84);display:flex;align-items:center;justify-content:center;z-index:5000;font-family:system-ui,sans-serif;padding:16px;';

  let modoRegistro = false;

  const pintar = (): void => {
    modal.innerHTML = `
      <div style="background:#0f172a;color:#f8fafc;border:2px solid #eab308;border-radius:16px;max-width:410px;width:100%;padding:24px;box-shadow:0 24px 60px rgba(0,0,0,0.6);">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
          <h3 style="margin:0;font-size:19px;color:#fde047;">${modoRegistro ? '📝 Crear Cuenta UCAB' : '🔐 Iniciar Sesión'}</h3>
          <button id="cerrar-auth" style="background:transparent;border:1px solid #475569;color:#cbd5e1;border-radius:8px;padding:3px 9px;cursor:pointer;">✕</button>
        </div>
        <div style="display:flex;flex-direction:column;gap:11px;">
          ${
            modoRegistro
              ? `<input id="in-usuario" placeholder="Nombre de usuario (ej. elliooth)" style="padding:10px 12px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;" />
                 <input id="in-correo" type="email" placeholder="Correo (ej. usuario@ucab.edu.ve)" style="padding:10px 12px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;" />`
              : `<input id="in-identificador" placeholder="Usuario o correo electrónico" style="padding:10px 12px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;" />`
          }
          <input id="in-clave" type="password" placeholder="Contraseña (mín. 6 caracteres)" style="padding:10px 12px;border-radius:8px;border:1px solid #334155;background:#1e293b;color:#fff;" />
          <div id="auth-error" style="color:#f87171;font-size:12.5px;min-height:18px;"></div>
          <button id="btn-enviar-auth" style="background:#eab308;color:#0f172a;border:none;padding:11px;border-radius:10px;font-weight:800;cursor:pointer;">
            ${modoRegistro ? 'Registrarme y Entrar' : 'Entrar al Metaverso'}
          </button>
          <button id="btn-cambiar-modo" style="background:transparent;border:none;color:#38bdf8;font-size:13px;cursor:pointer;margin-top:4px;">
            ${modoRegistro ? '¿Ya tienes cuenta? Inicia sesión' : '¿Primera vez? Regístrate aquí'}
          </button>
        </div>
      </div>
    `;

    modal.querySelector('#cerrar-auth')?.addEventListener('click', () => modal.remove());
    modal.querySelector('#btn-cambiar-modo')?.addEventListener('click', () => {
      modoRegistro = !modoRegistro;
      pintar();
    });

    modal.querySelector('#btn-enviar-auth')?.addEventListener('click', async () => {
      const elError = modal.querySelector('#auth-error') as HTMLDivElement;
      const clave = (modal.querySelector('#in-clave') as HTMLInputElement).value;
      elError.textContent = 'Conectando con PostgreSQL...';

      try {
        if (modoRegistro) {
          const usuario = (modal.querySelector('#in-usuario') as HTMLInputElement).value;
          const correo = (modal.querySelector('#in-correo') as HTMLInputElement).value;
          const res = await registrarUsuarioApi(usuario, correo, clave);
          if (!res.exito || !res.datos) {
            elError.textContent = res.mensaje ?? 'Error al registrar.';
            return;
          }
          guardarSesionLocal(res.datos);
        } else {
          const identificador = (modal.querySelector('#in-identificador') as HTMLInputElement).value;
          const res = await iniciarSesionApi(identificador, clave);
          if (!res.exito || !res.datos) {
            elError.textContent = res.mensaje ?? 'Credenciales inválidas.';
            return;
          }
          guardarSesionLocal(res.datos);
        }
        modal.remove();
        onExito();
      } catch {
        elError.textContent = 'No se pudo conectar con http://localhost:3000 (¿encendiste el servidor?).';
      }
    });
  };

  document.body.appendChild(modal);
  pintar();
}

async function abrirModalAvatarEInventario(): Promise<void> {
  document.getElementById('modal-inventario-ucab')?.remove();
  const modal = document.createElement('div');
  modal.id = 'modal-inventario-ucab';
  modal.setAttribute('data-modal-activo', 'true');
  modal.style.cssText =
    'position:fixed;inset:0;background:rgba(7,14,26,0.85);display:flex;align-items:center;justify-content:center;z-index:5000;font-family:system-ui,sans-serif;padding:16px;';

  modal.innerHTML = `<div style="background:#0f172a;color:#fff;padding:24px;border-radius:14px;">Cargando inventario desde Neon...</div>`;
  document.body.appendChild(modal);

  const res = await obtenerInventarioApi();
  const sesion = obtenerSesionLocal();
  if (!res.exito || !res.datos || !sesion) {
    modal.remove();
    busEventos.emitir('notificacion:mostrar', '⚠️ Error al cargar inventario (revisa que el servidor esté activo).');
    return;
  }

  const datos = res.datos;
  const avatarActual = sesion.usuario.avatar ?? {
    colorPiel: '#f1c27d',
    colorRopa: '#003366',
    ropaId: 'camisa-ucab',
    accesorioId: null,
  };

  const codigosPoseidos = new Set(datos.items.map((i) => i.codigo));

  modal.innerHTML = `
    <div style="background:#0f172a;color:#f8fafc;border:2px solid #38bdf8;border-radius:18px;max-width:780px;width:100%;max-height:88vh;overflow-y:auto;padding:22px;box-shadow:0 24px 60px rgba(0,0,0,0.65);">
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid #334155;padding-bottom:12px;margin-bottom:16px;">
        <div>
          <h3 style="margin:0;font-size:20px;color:#38bdf8;">🎒 Personalización de Avatar e Inventario</h3>
          <p style="margin:4px 0 0;font-size:13px;color:#94a3b8;">Saldo disponible: <strong style="color:#fde047;">🪙 ${datos.monedas} monedas</strong></p>
        </div>
        <button id="cerrar-inv" style="background:transparent;border:1px solid #475569;color:#fff;border-radius:8px;padding:5px 11px;cursor:pointer;">✕</button>
      </div>

      <div style="display:grid;grid-template-columns:1fr 1.3fr;gap:18px;">
        <!-- Columna Avatar -->
        <div style="background:#1e293b;padding:16px;border-radius:12px;border:1px solid #334155;">
          <h4 style="margin:0 0 12px;color:#fde047;">🎨 Apariencia del Avatar</h4>
          <label style="display:block;font-size:13px;margin-bottom:8px;">
            Color de piel:
            <input id="av-piel" type="color" value="${avatarActual.colorPiel}" style="margin-left:8px;cursor:pointer;" />
          </label>
          <label style="display:block;font-size:13px;margin-bottom:12px;">
            Color de ropa:
            <input id="av-ropa-color" type="color" value="${avatarActual.colorRopa}" style="margin-left:8px;cursor:pointer;" />
          </label>
          <label style="display:block;font-size:13px;margin-bottom:14px;">
            Accesorio equipado:
            <select id="av-accesorio" style="width:100%;margin-top:6px;padding:8px;border-radius:8px;background:#0f172a;color:#fff;border:1px solid #475569;">
              <option value="" ${!avatarActual.accesorioId ? 'selected' : ''}>Ninguno</option>
              <option value="lentes-estudio" ${avatarActual.accesorioId === 'lentes-estudio' ? 'selected' : ''}>Lentes de Lectura</option>
              <option value="gorra-ucab" ${avatarActual.accesorioId === 'gorra-ucab' ? 'selected' : ''}>Gorra Ucabista</option>
            </select>
          </label>
          <button id="btn-guardar-avatar" style="width:100%;background:#22c55e;color:#0f172a;border:none;padding:10px;border-radius:10px;font-weight:800;cursor:pointer;">
            💾 Guardar Apariencia
          </button>

          <h4 style="margin:18px 0 8px;color:#c084fc;font-size:14px;">✨ Mis Objetos Encontrados / Comprados (${datos.items.length})</h4>
          <div style="font-size:12.5px;color:#cbd5e1;display:flex;flex-direction:column;gap:5px;">
            ${
              datos.items.length === 0
                ? '<span>Aún no tienes objetos. Explora las salas o juega minijuegos.</span>'
                : datos.items.map((i) => `<div>• <strong>${i.nombre}</strong> <span style="color:#94a3b8;">(${i.categoria})</span></div>`).join('')
            }
          </div>
        </div>

        <!-- Columna Tienda / Catálogo -->
        <div style="background:#1e293b;padding:16px;border-radius:12px;border:1px solid #334155;">
          <h4 style="margin:0 0 12px;color:#38bdf8;">🛍️ Catálogo UCAB (Canjea tus monedas ODS)</h4>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${datos.catalogo
              .filter((c) => c.categoria !== 'objeto_sala')
              .map((item) => {
                const yaTiene = codigosPoseidos.has(item.codigo) || item.precio === 0;
                return `
                  <div style="display:flex;justify-content:space-between;align-items:center;background:#0f172a;padding:10px 12px;border-radius:10px;border:1px solid #334155;">
                    <div>
                      <div style="font-weight:700;font-size:13.5px;">${item.nombre}</div>
                      <div style="font-size:11.5px;color:#94a3b8;">${item.descripcion ?? ''}</div>
                    </div>
                    ${
                      yaTiene
                        ? `<span style="font-size:12px;color:#4ade80;font-weight:700;">✔ Desbloqueado</span>`
                        : `<button data-comprar="${item.codigo}" style="background:#eab308;color:#0f172a;border:none;padding:6px 12px;border-radius:8px;font-weight:800;font-size:12px;cursor:pointer;">🪙 ${item.precio}</button>`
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

  modal.querySelector('#btn-guardar-avatar')?.addEventListener('click', async () => {
    const colorPiel = (modal.querySelector('#av-piel') as HTMLInputElement).value;
    const colorRopa = (modal.querySelector('#av-ropa-color') as HTMLInputElement).value;
    const accVal = (modal.querySelector('#av-accesorio') as HTMLSelectElement).value;
    const accesorioId = accVal === '' ? null : accVal;

    const r = await guardarAvatarApi({ colorPiel, colorRopa, accesorioId });
    if (r.exito && r.datos) {
      actualizarAvatarSesionLocal(r.datos);
      busEventos.emitir('avatar:actualizado', r.datos);
      busEventos.emitir('notificacion:mostrar', '✅ Avatar actualizado y guardado en PostgreSQL.');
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
}

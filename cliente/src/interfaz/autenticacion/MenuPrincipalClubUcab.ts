import { ConfiguracionAvatar } from '../../../../compartido/tipos/juego';
import {
  CATALOGO_PERSONAJES_POKEMON,
  GeneroSpritePokemon,
  PersonajePokemonCatalogo,
  resolverPersonajePokemon,
} from '../../entidades/catalogoSpritesPokemon';
import {
  COLORES_ROPA_OFICIALES,
  TONOS_PIEL_OFICIALES,
} from '../../entidades/personalizacionAvatar';
import { audioPixel } from '../../minijuegos/biblioteca-salas/motorAudioPixel';
import { busEventos } from '../../red/BusEventos';
import {
  guardarPersonajeRecordado,
  guardarSesionLocal,
  iniciarSesionApi,
  obtenerPersonajesRecordados,
  obtenerSesionLocal,
  olvidarPersonajeRecordado,
  PersonajeRecordado,
  registrarUsuarioApi,
  SesionGuardada,
} from '../../red/clienteApi';

export type VistaMenuClub = 'inicio' | 'login' | 'registro';

/**
 * Paleta 100% fija de colores planos (CERO degradados) con contraste alto:
 * - Azul principal Club Penguin plano: #0b7bc1
 * - Azul panel interior plano:        #07598c
 * - Azul barra / borde oscuro plano:  #053b5e
 * - Texto sobre azul:                 #ffffff (blanco puro, máximo contraste)
 * - Amarillo acento / post-it / paso: #ffd43b (con texto oscuro #0f172a encima)
 * - Verde acción principal:           #159960
 * - Naranja botón volver:             #f08c1d
 */
function inyectarEstilosPlanosUcab(): void {
  let style = document.getElementById('estilos-club-ucab') as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = 'estilos-club-ucab';
    document.head.appendChild(style);
  }

  style.textContent = `
    #menu-club-ucab, #menu-club-ucab * {
      box-sizing: border-box;
      font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }

    @keyframes giroCargaUcab {
      0% { transform: rotate(0deg); }
      100% { transform: rotate(360deg); }
    }

    .ucab-marco-plano {
      position: relative;
      width: min(1040px, 96vw);
      height: min(640px, 93vh);
      background-color: #0b7bc1;
      border-radius: 22px;
      border: 4px solid #ffffff;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.55);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      color: #ffffff;
    }

    .ucab-panel-azul {
      background-color: #07598c;
      border: 2px solid #63c2ff;
      border-radius: 18px;
    }

    .ucab-btn-azul {
      background-color: #1094e8;
      color: #ffffff;
      border: 2px solid #ffffff;
      border-bottom: 5px solid #053b5e;
      border-radius: 14px;
      padding: 14px 28px;
      font-size: 19px;
      font-weight: 800;
      cursor: pointer;
      transition: transform 0.1s ease, background-color 0.12s ease;
    }
    .ucab-btn-azul:hover {
      background-color: #1aa1f5;
      transform: translateY(-1px);
    }
    .ucab-btn-azul:active {
      transform: translateY(1px);
    }
    .ucab-btn-azul:disabled {
      opacity: 0.65;
      cursor: wait;
    }

    .ucab-btn-verde {
      background-color: #159960;
      color: #ffffff;
      border: 2px solid #0a5232;
      border-bottom: 5px solid #0a5232;
      border-radius: 12px;
      padding: 12px 24px;
      font-size: 15.5px;
      font-weight: 800;
      cursor: pointer;
      transition: transform 0.1s ease, background-color 0.12s ease;
    }
    .ucab-btn-verde:hover {
      background-color: #18ad6d;
      transform: translateY(-1px);
    }
    .ucab-btn-verde:disabled {
      opacity: 0.65;
      cursor: wait;
    }

    .ucab-btn-naranja {
      background-color: #f08c1d;
      color: #ffffff;
      border: 2px solid #965005;
      border-bottom: 5px solid #965005;
      border-radius: 12px;
      padding: 12px 20px;
      font-size: 14.5px;
      font-weight: 800;
      cursor: pointer;
      transition: transform 0.1s ease, background-color 0.12s ease;
    }
    .ucab-btn-naranja:hover {
      background-color: #fa9828;
      transform: translateY(-1px);
    }

    .ucab-input-wrap {
      position: relative;
      display: flex;
      align-items: center;
    }

    .ucab-input {
      width: 100%;
      background-color: #ffffff;
      color: #0f172a;
      border: 2px solid #053b5e;
      border-radius: 10px;
      padding: 10px 36px 10px 13px;
      font-size: 14px;
      font-weight: 700;
      outline: none;
    }
    .ucab-input::placeholder {
      color: #64748b;
      font-weight: 500;
    }
    .ucab-input:focus {
      border-color: #ffd43b;
      box-shadow: 0 0 0 3px rgba(255, 212, 59, 0.35);
    }

    .ucab-check-amarillo {
      width: 22px;
      height: 22px;
      border-radius: 5px;
      border: 2px solid #053b5e;
      background-color: #ffd43b;
      color: #0f172a;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-weight: 900;
      font-size: 14px;
      cursor: pointer;
      flex-shrink: 0;
    }

    .pixel-1a1 {
      image-rendering: -moz-crisp-edges;
      image-rendering: -webkit-crisp-edges;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
  `;
}

function establecerVisibilidadHud(visible: boolean): void {
  const hud = document.getElementById('hud-metaverso');
  if (hud) {
    hud.style.display = visible ? 'block' : 'none';
  }
}

let detenerBucleActual: (() => void) | null = null;

export function inicializarMenuPrincipalClubUcab(): void {
  inyectarEstilosPlanosUcab();

  busEventos.suscribir('menu:abrir-acceso', ({ vista }) => {
    abrirMenuPrincipalClubUcab(vista ?? 'inicio');
  });

  abrirMenuPrincipalClubUcab('inicio');
}

export function abrirMenuPrincipalClubUcab(vistaInicial: VistaMenuClub = 'inicio'): void {
  inyectarEstilosPlanosUcab();
  detenerBucleActual?.();
  detenerBucleActual = null;
  document.getElementById('menu-club-ucab')?.remove();

  establecerVisibilidadHud(false);

  const contenedor = document.createElement('div');
  contenedor.id = 'menu-club-ucab';
  contenedor.setAttribute('data-modal-activo', 'true');
  contenedor.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 6000;
    background-color: #053b5e;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 14px;
    pointer-events: auto;
  `;

  document.body.appendChild(contenedor);

  let vistaActual: VistaMenuClub = vistaInicial;

  // Estado Login
  const recordadosIniciales = obtenerPersonajesRecordados();
  const sesionActiva = obtenerSesionLocal();
  let seleccionadoLogin: PersonajeRecordado | null =
    recordadosIniciales[0] ??
    (sesionActiva
      ? {
          nombreUsuario: sesionActiva.usuario.nombreUsuario,
          correo: sesionActiva.usuario.correo,
          avatar: sesionActiva.usuario.avatar ?? {
            colorPiel: '#f1c27d',
            colorRopa: '#003366',
            ropaId: 'chico-hilbert',
            accesorioId: null,
          },
          ultimoAcceso: Date.now(),
        }
      : null);
  let recordarEnPc = true;
  let recordarPersonaje = true;

  // Estado Registro (Crear Personaje: Hombre/Mujer + 2 pieles + 3 colores de ropa)
  let generoElegido: GeneroSpritePokemon = 'hombre';
  let ropaIdElegido = 'chico-hilbert';
  let colorPielElegido = TONOS_PIEL_OFICIALES[0].hex;
  let colorRopaElegido = COLORES_ROPA_OFICIALES[0].hex;
  let nombreDraft = '';
  let correoDraft = '';
  let claveDraft = '';
  let confirmarClaveDraft = '';
  let captchaVerificado = false;
  let captchaCargando = false;
  let aceptaReglasUcab = true;

  const obtenerPersonajeActual = (): PersonajePokemonCatalogo =>
    resolverPersonajePokemon(ropaIdElegido);

  const entrarAlMapaCampus = (sesion: SesionGuardada, esNuevoRegistro: boolean): void => {
    detenerBucleActual?.();
    detenerBucleActual = null;
    audioPixel.turnoExitoso();

    contenedor.remove();
    establecerVisibilidadHud(true);

    busEventos.emitir('navegar:campus', undefined);
    busEventos.emitir('sesion:actualizada', {
      autenticado: true,
      nombreUsuario: sesion.usuario.nombreUsuario,
    });
    if (sesion.usuario.avatar) {
      busEventos.emitir('avatar:actualizado', sesion.usuario.avatar);
    }
    busEventos.emitir('monedas:actualizadas', sesion.usuario.monedas);
    busEventos.emitir(
      'notificacion:mostrar',
      esNuevoRegistro
        ? `🎉 ¡Personaje "${sesion.usuario.nombreUsuario}" creado! Selecciona una sala del Campus UCAB.`
        : `👋 ¡Bienvenido al Campus UCAB Guayana, ${sesion.usuario.nombreUsuario}!`
    );
  };

  const cambiarVista = (nuevaVista: VistaMenuClub): void => {
    audioPixel.escanearClick();
    vistaActual = nuevaVista;
    renderizar();
  };

  const renderizar = (): void => {
    detenerBucleActual?.();
    detenerBucleActual = null;

    if (vistaActual === 'inicio') {
      renderizarVistaInicio();
    } else if (vistaActual === 'login') {
      renderizarVistaLogin();
    } else {
      renderizarVistaRegistro();
    }
  };

  // ============================================================================
  // VISTA 1: MENÚ PRINCIPAL ESTILO CLUB PENGUIN (Ilustración Campus UCAB + Sprites DS Limpios)
  // ============================================================================
  const renderizarVistaInicio = (): void => {
    const sesion = obtenerSesionLocal();

    contenedor.innerHTML = `
      <div class="ucab-marco-plano">
        <!-- Portada superior con la ilustración oficial estilo Club Penguin de la Isla Campus UCAB Guayana -->
        <div style="position:relative;flex:1 1 63%;background-color:#0b7bc1;border-bottom:4px solid #053b5e;overflow:hidden;">
          <img
            src="/recursos/portada/campus_portada.jpg"
            alt="Campus UCAB Guayana"
            style="width:100%;height:100%;object-fit:cover;object-position:center 48%;display:block;"
          />

          <!-- Botón superior izquierdo plano: modo invitado -->
          <button id="cp-btn-invitado" style="position:absolute;top:14px;left:16px;background-color:#053b5e;color:#ffffff;border:2px solid #ffffff;border-radius:10px;padding:8px 15px;font-size:12.5px;font-weight:800;cursor:pointer;">
            Ver mapa como invitado
          </button>

          <!-- Insignia superior derecha plana estilo Club Penguin -->
          <div style="position:absolute;top:14px;right:16px;background-color:#ffffff;color:#0f172a;border:2.5px solid #053b5e;border-radius:10px;padding:7px 14px;display:flex;align-items:center;gap:8px;font-size:12.5px;font-weight:800;">
            <svg width="24" height="14" viewBox="0 0 30 18">
              <polygon points="5,1 9,5 9,13 5,17 1,13 1,5" fill="#eab308"/>
              <polygon points="15,1 19,5 19,13 15,17 11,13 11,5" fill="#0284c7"/>
              <polygon points="25,1 29,5 29,13 25,17 21,13 21,5" fill="#15803d"/>
            </svg>
            <span>UCAB Guayana · 2026-2027</span>
          </div>

          ${
            sesion
              ? `
            <button id="cp-btn-continuar-ya" style="position:absolute;bottom:16px;right:18px;background-color:#ffd43b;color:#0f172a;border:2.5px solid #053b5e;border-bottom:5px solid #053b5e;border-radius:12px;padding:10px 18px;font-size:13.5px;font-weight:800;cursor:pointer;">
              ▶ Continuar como ${sesion.usuario.nombreUsuario}
            </button>
          `
              : ''
          }
        </div>

        <!-- Barra inferior azul plana estilo Club Penguin con solapa central -->
        <div style="position:relative;flex:0 0 37%;background-color:#0b7bc1;display:flex;flex-direction:column;justify-content:flex-end;padding:14px 28px 22px;">
          <!-- Solapa central elevada estilo Club Penguin -->
          <div style="position:absolute;top:-46px;left:50%;transform:translateX(-50%);background-color:#0b7bc1;border:4px solid #053b5e;border-bottom:none;border-radius:22px 22px 0 0;padding:10px 38px 6px;text-align:center;">
            <div style="font-size:11px;font-weight:800;color:#d8f1ff;letter-spacing:0.08em;text-transform:uppercase;">
              Universidad Católica Andrés Bello
            </div>
            <div style="font-size:30px;font-weight:800;color:#ffffff;line-height:1.05;letter-spacing:0.02em;">
              METAVERSO UCAB
            </div>
            <div style="display:flex;align-items:center;justify-content:center;gap:7px;margin-top:2px;">
              <span style="font-size:14px;font-weight:800;color:#ffd43b;letter-spacing:0.1em;">SEDE GUAYANA</span>
              <svg width="22" height="13" viewBox="0 0 30 18">
                <polygon points="5,1 9,5 9,13 5,17 1,13 1,5" fill="#eab308"/>
                <polygon points="15,1 19,5 19,13 15,17 11,13 11,5" fill="#ffffff"/>
                <polygon points="25,1 29,5 29,13 25,17 21,13 21,5" fill="#22c55e"/>
              </svg>
            </div>
          </div>

          <!-- Dos botones clásicos flanqueados por Hilda y Hilbert 1:1 DS -->
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:26px;max-width:900px;width:100%;margin:0 auto;padding-top:24px;">
            <div class="ucab-panel-azul" style="padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;">
              <img src="/recursos/sprites/trainer_hilda.png" class="pixel-1a1" alt="Hilda Pokémon" style="height:92px;width:auto;flex-shrink:0;" />
              <div style="flex:1;display:flex;flex-direction:column;gap:5px;">
                <button id="cp-ir-registro" class="ucab-btn-azul" style="width:100%;">
                  Crear Personaje
                </button>
                <span style="font-size:12px;font-weight:700;color:#d8f1ff;text-align:center;">Nuevo estudiante UCAB</span>
              </div>
            </div>

            <div class="ucab-panel-azul" style="padding:10px 20px;display:flex;align-items:center;justify-content:space-between;gap:14px;">
              <div style="flex:1;display:flex;flex-direction:column;gap:5px;">
                <button id="cp-ir-login" class="ucab-btn-azul" style="width:100%;">
                  Iniciar Sesión
                </button>
                <span style="font-size:12px;font-weight:700;color:#d8f1ff;text-align:center;">Ya tengo mi cuenta</span>
              </div>
              <img src="/recursos/sprites/trainer_hilbert.png" class="pixel-1a1" alt="Hilbert Pokémon" style="height:92px;width:auto;flex-shrink:0;" />
            </div>
          </div>
        </div>
      </div>
    `;

    contenedor.querySelector('#cp-ir-registro')?.addEventListener('click', () => cambiarVista('registro'));
    contenedor.querySelector('#cp-ir-login')?.addEventListener('click', () => cambiarVista('login'));
    contenedor.querySelector('#cp-btn-continuar-ya')?.addEventListener('click', () => {
      if (sesion) entrarAlMapaCampus(sesion, false);
    });
    contenedor.querySelector('#cp-btn-invitado')?.addEventListener('click', () => {
      audioPixel.escanearClick();
      contenedor.remove();
      establecerVisibilidadHud(true);
      busEventos.emitir('navegar:campus', undefined);
      busEventos.emitir(
        'notificacion:mostrar',
        '👀 Modo invitado activo. Usa "Iniciar Sesión" arriba para guardar tu progreso.'
      );
    });
  };

  // ============================================================================
  // VISTA 2: INICIAR SESIÓN (Fondo azul plano + Letras blancas de alto contraste)
  // ============================================================================
  const renderizarVistaLogin = (): void => {
    const recordados = obtenerPersonajesRecordados();
    const personajeCard = resolverPersonajePokemon(seleccionadoLogin?.avatar.ropaId);

    contenedor.innerHTML = `
      <div class="ucab-marco-plano" style="padding:22px 30px;justify-content:space-between;">
        <!-- Barra superior -->
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <button id="cp-login-volver" class="ucab-btn-naranja" style="padding:9px 18px;font-size:13.5px;">
            ← Menú Principal
          </button>
          <div style="font-size:22px;font-weight:800;color:#ffffff;">
            INICIAR SESIÓN · <span style="color:#ffd43b;">METAVERSO UCAB</span>
          </div>
          <button id="cp-login-ir-registro" style="background-color:#07598c;color:#ffffff;border:2px solid #ffffff;border-radius:10px;padding:9px 15px;font-size:13px;font-weight:700;cursor:pointer;">
            + Crear Personaje
          </button>
        </div>

        <!-- Cuerpo de 2 columnas -->
        <div style="display:grid;grid-template-columns:0.9fr 1.15fr;gap:30px;align-items:center;max-width:870px;width:100%;margin:auto;">
          <!-- Tarjeta Izquierda: Personaje Pokémon 1:1 -->
          <div class="ucab-panel-azul" style="padding:22px;text-align:center;">
            <div style="width:154px;height:154px;margin:0 auto 12px;border-radius:50%;background-color:#053b5e;border:3px solid #ffffff;display:flex;align-items:center;justify-content:center;overflow:hidden;">
              <img id="cp-login-img-trainer" src="${personajeCard.rutaTrainerPng}" class="pixel-1a1" alt="Personaje" style="height:132px;width:auto;" />
            </div>

            <div id="cp-login-nombre-card" style="font-size:20px;font-weight:800;color:#ffffff;">
              ${seleccionadoLogin ? seleccionadoLogin.nombreUsuario : 'Estudiante UCAB'}
            </div>
            <div style="font-size:13px;color:#d8f1ff;font-weight:600;margin-top:4px;">
              ${
                seleccionadoLogin
                  ? `Sprite: ${personajeCard.nombre}`
                  : 'Ingresa tu usuario o correo para entrar al mapa'
              }
            </div>

            ${
              recordados.length > 0
                ? `
              <div style="margin-top:14px;padding-top:12px;border-top:1px solid #3898d4;">
                <div style="font-size:12px;color:#ffffff;font-weight:700;margin-bottom:8px;">
                  Personajes guardados en este equipo:
                </div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center;">
                  ${recordados
                    .map(
                      (p) => `
                    <button data-recordado="${p.nombreUsuario}" style="background-color:${
                      seleccionadoLogin?.nombreUsuario === p.nombreUsuario ? '#ffd43b' : '#053b5e'
                    };color:${
                      seleccionadoLogin?.nombreUsuario === p.nombreUsuario ? '#0f172a' : '#ffffff'
                    };border:2px solid #ffffff;border-radius:999px;padding:4px 12px;font-size:12px;font-weight:800;cursor:pointer;">
                      ${p.nombreUsuario}
                    </button>
                  `
                    )
                    .join('')}
                </div>
              </div>
            `
                : ''
            }
          </div>

          <!-- Columna Derecha: Todas las etiquetas en BLANCO puro sobre el fondo azul -->
          <div style="position:relative;padding:6px 4px;">
            <div style="margin-bottom:14px;">
              <label style="display:block;font-size:14.5px;font-weight:800;color:#ffffff;margin-bottom:6px;">
                Usuario o Correo UCAB:
              </label>
              <input
                id="cp-login-id"
                class="ucab-input"
                type="text"
                placeholder="Ej. elliooth o correo@ucab.edu.ve"
                value="${seleccionadoLogin ? seleccionadoLogin.nombreUsuario : ''}"
                autocomplete="username"
              />
            </div>

            <div style="margin-bottom:16px;">
              <label style="display:block;font-size:14.5px;font-weight:800;color:#ffffff;margin-bottom:6px;">
                Contraseña:
              </label>
              <input
                id="cp-login-clave"
                class="ucab-input"
                type="password"
                placeholder="Escribe tu contraseña"
                autocomplete="current-password"
              />
            </div>

            <!-- Checkboxes amarillos planos con texto BLANCO nítido -->
            <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:16px;">
              <div id="cp-chk-pc" style="display:flex;align-items:center;gap:10px;cursor:pointer;">
                <span class="ucab-check-amarillo">${recordarEnPc ? '✓' : ''}</span>
                <span style="font-size:14px;font-weight:700;color:#ffffff;">Recordarme en esta computadora</span>
              </div>
              <div id="cp-chk-personaje" style="display:flex;align-items:center;gap:10px;cursor:pointer;">
                <span class="ucab-check-amarillo">${recordarPersonaje ? '✓' : ''}</span>
                <span style="font-size:14px;font-weight:700;color:#ffffff;">Recordar mi personaje</span>
              </div>
            </div>

            <div id="cp-login-error" style="min-height:22px;font-size:13.5px;font-weight:800;color:#ffd43b;margin-bottom:8px;"></div>

            <button id="cp-btn-submit-login" class="ucab-btn-azul" style="min-width:220px;">
              Iniciar Sesión
            </button>

            <div style="margin-top:16px;display:flex;flex-direction:column;gap:6px;">
              <button id="cp-link-crear" style="background:none;border:none;color:#ffffff;font-size:13.5px;font-weight:700;text-align:left;cursor:pointer;padding:0;text-decoration:underline;">
                ¿No tienes cuenta todavía? Crear Personaje
              </button>
              ${
                seleccionadoLogin
                  ? `
                <button id="cp-link-olvidar" style="background:none;border:none;color:#d8f1ff;font-size:13px;font-weight:600;text-align:left;cursor:pointer;padding:0;text-decoration:underline;">
                  Olvidar personaje guardado (${seleccionadoLogin.nombreUsuario})
                </button>
              `
                  : ''
              }
            </div>

            <!-- Nota adhesiva amarilla plana estilo Club Penguin -->
            <div style="position:absolute;right:-6px;bottom:-10px;width:154px;background-color:#ffd43b;color:#0f172a;padding:12px;border:2px solid #053b5e;transform:rotate(-5deg);pointer-events:none;">
              <div style="font-size:12px;font-weight:800;line-height:1.22;text-align:center;">
                ¡MANTÉN TU<br/>CONTRASEÑA<br/>EN SECRETO!
              </div>
              <div style="font-size:10.5px;font-weight:700;text-align:center;color:#334155;margin-top:4px;">
                Seguridad UCAB
              </div>
            </div>
          </div>
        </div>

        <div style="text-align:center;font-size:12.5px;color:#ffffff;font-weight:600;">
          Al iniciar sesión entrarás directamente al Mapa del Campus UCAB Guayana
        </div>
      </div>
    `;

    const inputId = contenedor.querySelector('#cp-login-id') as HTMLInputElement;
    const inputClave = contenedor.querySelector('#cp-login-clave') as HTMLInputElement;
    const elError = contenedor.querySelector('#cp-login-error') as HTMLDivElement;
    const elNombreCard = contenedor.querySelector('#cp-login-nombre-card') as HTMLDivElement;
    const elImgTrainer = contenedor.querySelector('#cp-login-img-trainer') as HTMLImageElement;
    const btnSubmit = contenedor.querySelector('#cp-btn-submit-login') as HTMLButtonElement;

    contenedor.querySelector('#cp-login-volver')?.addEventListener('click', () => cambiarVista('inicio'));
    contenedor.querySelector('#cp-login-ir-registro')?.addEventListener('click', () => cambiarVista('registro'));
    contenedor.querySelector('#cp-link-crear')?.addEventListener('click', () => cambiarVista('registro'));

    contenedor.querySelector('#cp-chk-pc')?.addEventListener('click', () => {
      audioPixel.escanearClick();
      recordarEnPc = !recordarEnPc;
      (contenedor.querySelector('#cp-chk-pc .ucab-check-amarillo') as HTMLElement).textContent =
        recordarEnPc ? '✓' : '';
    });

    contenedor.querySelector('#cp-chk-personaje')?.addEventListener('click', () => {
      audioPixel.escanearClick();
      recordarPersonaje = !recordarPersonaje;
      (contenedor.querySelector('#cp-chk-personaje .ucab-check-amarillo') as HTMLElement).textContent =
        recordarPersonaje ? '✓' : '';
    });

    contenedor.querySelectorAll<HTMLButtonElement>('[data-recordado]').forEach((btn) => {
      btn.addEventListener('click', () => {
        audioPixel.escanearClick();
        const nombre = btn.dataset.recordado;
        seleccionadoLogin = recordados.find((r) => r.nombreUsuario === nombre) ?? null;
        renderizarVistaLogin();
      });
    });

    contenedor.querySelector('#cp-link-olvidar')?.addEventListener('click', () => {
      if (seleccionadoLogin) {
        olvidarPersonajeRecordado(seleccionadoLogin.nombreUsuario);
        seleccionadoLogin = obtenerPersonajesRecordados()[0] ?? null;
        renderizarVistaLogin();
      }
    });

    inputId.addEventListener('input', () => {
      const val = inputId.value.trim();
      const coincidencia = recordados.find(
        (r) =>
          r.nombreUsuario.toLowerCase() === val.toLowerCase() ||
          r.correo.toLowerCase() === val.toLowerCase()
      );
      if (coincidencia) {
        seleccionadoLogin = coincidencia;
        elImgTrainer.src = resolverPersonajePokemon(coincidencia.avatar.ropaId).rutaTrainerPng;
      }
      elNombreCard.textContent = val || 'Estudiante UCAB';
    });

    const ejecutarLogin = async (): Promise<void> => {
      const identificador = inputId.value.trim();
      const clave = inputClave.value;

      if (!identificador || !clave) {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'Escribe tu usuario/correo y tu contraseña.';
        return;
      }

      btnSubmit.disabled = true;
      btnSubmit.textContent = 'Entrando...';
      elError.textContent = 'Conectando con el servidor...';

      try {
        const res = await iniciarSesionApi(identificador, clave);
        if (!res.exito || !res.datos) {
          audioPixel.discrepanciaDetectada();
          elError.textContent = res.mensaje ?? 'Usuario o contraseña incorrectos.';
          btnSubmit.disabled = false;
          btnSubmit.textContent = 'Iniciar Sesión';
          return;
        }

        guardarSesionLocal(res.datos);
        if (recordarPersonaje) {
          guardarPersonajeRecordado({
            nombreUsuario: res.datos.usuario.nombreUsuario,
            correo: res.datos.usuario.correo,
            avatar: res.datos.usuario.avatar ?? {
              colorPiel: '#f1c27d',
              colorRopa: '#003366',
              ropaId: 'chico-hilbert',
              accesorioId: null,
            },
            ultimoAcceso: Date.now(),
          });
        }

        entrarAlMapaCampus(res.datos, false);
      } catch {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'No se pudo conectar con http://localhost:3000 (verifica el servidor).';
        btnSubmit.disabled = false;
        btnSubmit.textContent = 'Iniciar Sesión';
      }
    };

    btnSubmit.addEventListener('click', () => void ejecutarLogin());
    inputClave.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') void ejecutarLogin();
    });
  };

  // ============================================================================
  // VISTA 3: CREAR PERSONAJE (Colores Planos + Sprites Pokémon 1:1 + Captcha 1-Click)
  // ============================================================================
  const renderizarVistaRegistro = (): void => {
    const personajeElegido = obtenerPersonajeActual();

    contenedor.innerHTML = `
      <div class="ucab-marco-plano" style="padding:18px 28px;justify-content:space-between;">
        <!-- Indicador superior 1-2-3-4 con círculos amarillos/verdes planos -->
        <div style="text-align:center;">
          <div style="display:flex;justify-content:center;gap:12px;margin-bottom:6px;">
            <div id="cp-paso-1" style="width:32px;height:32px;border-radius:50%;background-color:#159960;color:#ffffff;border:2px solid #053b5e;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;">✓</div>
            <div id="cp-paso-2" style="width:32px;height:32px;border-radius:50%;background-color:#ffd43b;color:#0f172a;border:2px solid #053b5e;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;">2</div>
            <div id="cp-paso-3" style="width:32px;height:32px;border-radius:50%;background-color:#ffd43b;color:#0f172a;border:2px solid #053b5e;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;">3</div>
            <div id="cp-paso-4" style="width:32px;height:32px;border-radius:50%;background-color:#ffd43b;color:#0f172a;border:2px solid #053b5e;font-weight:800;font-size:14px;display:flex;align-items:center;justify-content:center;">4</div>
          </div>
          <div style="font-size:16px;font-weight:800;color:#ffffff;">
            Personaliza tu personaje, completa tus datos y entra directo al mapa
          </div>
        </div>

        <!-- Cuerpo de 2 columnas -->
        <div style="display:grid;grid-template-columns:0.95fr 1.15fr;gap:26px;align-items:center;max-width:920px;width:100%;margin:auto;">
          <!-- Columna Izquierda: Solo Hombre (Hilbert) / Mujer (Hilda) + Piel + Ropa -->
          <div class="ucab-panel-azul" style="padding:18px;text-align:center;">
            <div style="display:flex;align-items:center;justify-content:center;gap:16px;margin-bottom:10px;">
              <!-- Círculo principal con el Trainer Sprite recoloreado -->
              <div style="width:144px;height:144px;border-radius:50%;background-color:#053b5e;border:3px solid #ffffff;display:flex;align-items:center;justify-content:center;overflow:hidden;">
                <img id="cp-reg-trainer-img" src="${personajeElegido.rutaTrainerPng}" class="pixel-1a1" alt="${personajeElegido.nombre}" style="height:126px;width:auto;" />
              </div>

              <!-- Cuadro con el Sprite 2D exacto caminando como en las salas -->
              <div style="background-color:#053b5e;border:2.5px solid #ffd43b;border-radius:14px;padding:8px 10px;text-align:center;">
                <canvas id="cp-reg-walk-canvas" class="pixel-1a1" width="64" height="64" style="width:64px;height:64px;display:block;margin:0 auto;"></canvas>
                <div style="font-size:10.5px;font-weight:700;color:#ffd43b;margin-top:2px;">En el mapa</div>
              </div>
            </div>

            <div id="cp-reg-preview-nombre" style="font-size:19px;font-weight:800;color:#ffffff;margin-bottom:12px;">
              ${nombreDraft.trim() || 'nuevo_ucabista'}
            </div>

            <!-- Personaje: Hombre / Mujer -->
            <div style="font-size:12px;font-weight:700;color:#d8f1ff;margin-bottom:6px;">
              Personaje:
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
              <button id="cp-gen-hombre" type="button" style="padding:9px 12px;border-radius:10px;font-weight:800;font-size:13.5px;cursor:pointer;border:2px solid #ffffff;background-color:${
                generoElegido === 'hombre' ? '#ffd43b' : '#053b5e'
              };color:${generoElegido === 'hombre' ? '#0f172a' : '#ffffff'};">
                Hombre (Hilbert)
              </button>
              <button id="cp-gen-mujer" type="button" style="padding:9px 12px;border-radius:10px;font-weight:800;font-size:13.5px;cursor:pointer;border:2px solid #ffffff;background-color:${
                generoElegido === 'mujer' ? '#ffd43b' : '#053b5e'
              };color:${generoElegido === 'mujer' ? '#0f172a' : '#ffffff'};">
                Mujer (Hilda)
              </button>
            </div>

            <!-- Color de piel: Blanco / Moreno -->
            <div style="font-size:12px;font-weight:700;color:#d8f1ff;margin-bottom:6px;">
              Color de piel:
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
              ${TONOS_PIEL_OFICIALES.map(
                (t) => `
                <button type="button" data-reg-piel="${t.hex}" style="padding:8px 10px;border-radius:10px;cursor:pointer;font-weight:800;font-size:13px;display:flex;align-items:center;justify-content:center;gap:8px;border:2px solid ${
                  colorPielElegido === t.hex ? '#0f172a' : '#63c2ff'
                };background-color:${
                  colorPielElegido === t.hex ? '#ffd43b' : '#053b5e'
                };color:${colorPielElegido === t.hex ? '#0f172a' : '#ffffff'};">
                  <span style="width:16px;height:16px;border-radius:999px;background-color:${t.hex};border:2px solid #0f172a;display:inline-block;"></span>
                  ${t.nombre}
                </button>
              `
              ).join('')}
            </div>

            <!-- Color de ropa: Morado / Verde / Blanco -->
            <div style="font-size:12px;font-weight:700;color:#d8f1ff;margin-bottom:6px;">
              Color de ropa:
            </div>
            <div style="display:grid;grid-template-columns:repeat(3, 1fr);gap:8px;">
              ${COLORES_ROPA_OFICIALES.map(
                (c) => `
                <button type="button" data-reg-ropa="${c.hex}" style="padding:8px 6px;border-radius:10px;cursor:pointer;font-weight:800;font-size:12.5px;display:flex;align-items:center;justify-content:center;gap:6px;border:2px solid ${
                  colorRopaElegido === c.hex ? '#0f172a' : '#63c2ff'
                };background-color:${
                  colorRopaElegido === c.hex ? '#ffd43b' : '#053b5e'
                };color:${colorRopaElegido === c.hex ? '#0f172a' : '#ffffff'};">
                  <span style="width:14px;height:14px;border-radius:999px;background-color:${c.hex};border:2px solid #0f172a;display:inline-block;"></span>
                  ${c.nombre}
                </button>
              `
              ).join('')}
            </div>
          </div>

          <!-- Columna Derecha: Formulario limpio con etiquetas blancas y Captcha 1-Click -->
          <div style="display:flex;flex-direction:column;gap:10px;">
            <div>
              <label style="display:block;font-size:13.5px;font-weight:800;color:#ffffff;margin-bottom:4px;">
                Nombre de tu Personaje
              </label>
              <div class="ucab-input-wrap">
                <input id="cp-reg-nombre" class="ucab-input" type="text" maxlength="22" placeholder="Ej. elliooth" value="${nombreDraft}" />
                <span id="cp-ok-nombre" style="position:absolute;right:12px;font-size:16px;font-weight:900;color:#159960;display:none;">✓</span>
              </div>
            </div>

            <div>
              <label style="display:block;font-size:13.5px;font-weight:800;color:#ffffff;margin-bottom:4px;">
                Correo Electrónico
              </label>
              <div class="ucab-input-wrap">
                <input id="cp-reg-correo" class="ucab-input" type="email" placeholder="tu_correo@ucab.edu.ve o @gmail.com" value="${correoDraft}" />
                <span id="cp-ok-correo" style="position:absolute;right:12px;font-size:16px;font-weight:900;color:#159960;display:none;">✓</span>
              </div>
            </div>

            <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;">
              <div>
                <label style="display:block;font-size:13.5px;font-weight:800;color:#ffffff;margin-bottom:4px;">
                  Contraseña
                </label>
                <div class="ucab-input-wrap">
                  <input id="cp-reg-clave" class="ucab-input" type="password" placeholder="Mín. 6 caracteres" value="${claveDraft}" />
                  <span id="cp-ok-clave" style="position:absolute;right:12px;font-size:16px;font-weight:900;color:#159960;display:none;">✓</span>
                </div>
              </div>
              <div>
                <label style="display:block;font-size:13.5px;font-weight:800;color:#ffffff;margin-bottom:4px;">
                  Confirmar Contraseña
                </label>
                <div class="ucab-input-wrap">
                  <input id="cp-reg-clave2" class="ucab-input" type="password" placeholder="Repite tu clave" value="${confirmarClaveDraft}" />
                  <span id="cp-ok-clave2" style="position:absolute;right:12px;font-size:16px;font-weight:900;color:#159960;display:none;">✓</span>
                </div>
              </div>
            </div>

            <!-- Verificación de 1 solo clic sobre tarjeta blanca plana -->
            <div>
              <label style="display:block;font-size:13.5px;font-weight:800;color:#ffffff;margin-bottom:4px;">
                Verificación
              </label>
              <div id="cp-caja-captcha" style="background-color:#ffffff;border:2px solid #053b5e;border-radius:10px;padding:10px 14px;display:flex;align-items:center;justify-content:space-between;cursor:pointer;">
                <div style="display:flex;align-items:center;gap:12px;">
                  <div id="cp-captcha-box" style="width:26px;height:26px;border-radius:6px;border:2px solid ${
                    captchaVerificado ? '#159960' : '#64748b'
                  };background-color:${
                    captchaVerificado ? '#dcfce7' : '#f8fafc'
                  };display:flex;align-items:center;justify-content:center;font-size:16px;font-weight:900;color:#15803d;">
                    ${captchaVerificado ? '✓' : ''}
                  </div>
                  <span style="font-size:14px;font-weight:700;color:#0f172a;">
                    Soy humano
                  </span>
                </div>
                <div style="display:flex;align-items:center;gap:6px;">
                  <svg width="24" height="14" viewBox="0 0 30 18">
                    <polygon points="5,1 9,5 9,13 5,17 1,13 1,5" fill="#eab308"/>
                    <polygon points="15,1 19,5 19,13 15,17 11,13 11,5" fill="#0284c7"/>
                    <polygon points="25,1 29,5 29,13 25,17 21,13 21,5" fill="#15803d"/>
                  </svg>
                  <span style="font-size:11px;font-weight:800;color:#475569;">UCAB</span>
                </div>
              </div>
            </div>

            <!-- Checkbox de reglas con letra BLANCA -->
            <div id="cp-chk-reglas" style="display:flex;align-items:center;gap:10px;cursor:pointer;margin-top:2px;">
              <span class="ucab-check-amarillo">${aceptaReglasUcab ? '✓' : ''}</span>
              <span style="font-size:13px;font-weight:700;color:#ffffff;">
                Acepto las normas de convivencia del Metaverso UCAB Guayana.
              </span>
            </div>

            <div id="cp-reg-error" style="min-height:20px;font-size:13px;font-weight:800;color:#ffd43b;"></div>

            <!-- Botones planos Naranja y Verde -->
            <div style="display:flex;gap:12px;align-items:center;">
              <button id="cp-reg-volver" type="button" class="ucab-btn-naranja">
                ← Volver
              </button>
              <button id="cp-btn-crear-cuenta" type="button" class="ucab-btn-verde" style="flex:1;">
                Crear Personaje
              </button>
            </div>
          </div>
        </div>

        <div style="text-align:center;font-size:12.5px;color:#ffffff;font-weight:600;">
          ¿Ya tienes personaje? <button id="cp-reg-ir-login" style="background:none;border:none;color:#ffd43b;font-weight:800;cursor:pointer;text-decoration:underline;font-size:12.5px;">Inicia sesión aquí</button>
        </div>
      </div>
    `;

    const inNombre = contenedor.querySelector('#cp-reg-nombre') as HTMLInputElement;
    const inCorreo = contenedor.querySelector('#cp-reg-correo') as HTMLInputElement;
    const inClave = contenedor.querySelector('#cp-reg-clave') as HTMLInputElement;
    const inClave2 = contenedor.querySelector('#cp-reg-clave2') as HTMLInputElement;
    const elPreviewNombre = contenedor.querySelector('#cp-reg-preview-nombre') as HTMLDivElement;
    const elError = contenedor.querySelector('#cp-reg-error') as HTMLDivElement;
    const btnCrear = contenedor.querySelector('#cp-btn-crear-cuenta') as HTMLButtonElement;

    const guardarDraft = (): void => {
      nombreDraft = inNombre.value;
      correoDraft = inCorreo.value;
      claveDraft = inClave.value;
      confirmarClaveDraft = inClave2.value;
    };

    const actualizarValidacion = (): void => {
      guardarDraft();
      elPreviewNombre.textContent = nombreDraft.trim() || 'nuevo_ucabista';

      const okNombre = nombreDraft.trim().length >= 3;
      const okCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoDraft.trim());
      const okClave = claveDraft.length >= 6;
      const okClave2 = okClave && confirmarClaveDraft === claveDraft;

      (contenedor.querySelector('#cp-ok-nombre') as HTMLElement).style.display = okNombre ? 'inline' : 'none';
      (contenedor.querySelector('#cp-ok-correo') as HTMLElement).style.display = okCorreo ? 'inline' : 'none';
      (contenedor.querySelector('#cp-ok-clave') as HTMLElement).style.display = okClave ? 'inline' : 'none';
      (contenedor.querySelector('#cp-ok-clave2') as HTMLElement).style.display = okClave2 ? 'inline' : 'none';

      const pintarPaso = (num: number, listo: boolean): void => {
        const bola = contenedor.querySelector(`#cp-paso-${num}`) as HTMLElement | null;
        if (!bola) return;
        bola.style.backgroundColor = listo ? '#159960' : '#ffd43b';
        bola.style.color = listo ? '#ffffff' : '#0f172a';
        bola.textContent = listo ? '✓' : String(num);
      };

      pintarPaso(1, true);
      pintarPaso(2, okNombre && okCorreo);
      pintarPaso(3, okClave && okClave2);
      pintarPaso(4, captchaVerificado && aceptaReglasUcab);
    };

    actualizarValidacion();

    [inNombre, inCorreo, inClave, inClave2].forEach((inp) =>
      inp.addEventListener('input', actualizarValidacion)
    );

    contenedor.querySelector('#cp-gen-hombre')?.addEventListener('click', () => {
      guardarDraft();
      generoElegido = 'hombre';
      ropaIdElegido = 'chico-hilbert';
      audioPixel.escanearClick();
      renderizarVistaRegistro();
    });

    contenedor.querySelector('#cp-gen-mujer')?.addEventListener('click', () => {
      guardarDraft();
      generoElegido = 'mujer';
      ropaIdElegido = 'chica-hilda';
      audioPixel.escanearClick();
      renderizarVistaRegistro();
    });

    contenedor.querySelectorAll<HTMLButtonElement>('[data-reg-piel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        guardarDraft();
        colorPielElegido = btn.dataset.regPiel ?? TONOS_PIEL_OFICIALES[0].hex;
        audioPixel.escanearClick();
        renderizarVistaRegistro();
      });
    });

    contenedor.querySelectorAll<HTMLButtonElement>('[data-reg-ropa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        guardarDraft();
        colorRopaElegido = btn.dataset.regRopa ?? COLORES_ROPA_OFICIALES[0].hex;
        audioPixel.escanearClick();
        renderizarVistaRegistro();
      });
    });

    contenedor.querySelector('#cp-caja-captcha')?.addEventListener('click', () => {
      if (captchaCargando || captchaVerificado) return;
      captchaCargando = true;
      const box = contenedor.querySelector('#cp-captcha-box') as HTMLDivElement;
      box.innerHTML = `<span style="width:14px;height:14px;border:2.5px solid #0b7bc1;border-top-color:transparent;border-radius:50%;display:inline-block;animation:giroCargaUcab 0.5s linear infinite;"></span>`;

      window.setTimeout(() => {
        captchaCargando = false;
        captchaVerificado = true;
        audioPixel.coincidenciaOk();
        box.style.borderColor = '#159960';
        box.style.backgroundColor = '#dcfce7';
        box.textContent = '✓';
        actualizarValidacion();
      }, 220);
    });

    contenedor.querySelector('#cp-chk-reglas')?.addEventListener('click', () => {
      audioPixel.escanearClick();
      aceptaReglasUcab = !aceptaReglasUcab;
      (contenedor.querySelector('#cp-chk-reglas .ucab-check-amarillo') as HTMLElement).textContent =
        aceptaReglasUcab ? '✓' : '';
      actualizarValidacion();
    });

    contenedor.querySelector('#cp-reg-volver')?.addEventListener('click', () => {
      guardarDraft();
      cambiarVista('inicio');
    });
    contenedor.querySelector('#cp-reg-ir-login')?.addEventListener('click', () => {
      guardarDraft();
      cambiarVista('login');
    });

    const ejecutarRegistro = async (): Promise<void> => {
      guardarDraft();
      const usuarioLimpio = nombreDraft.trim();
      const correoLimpio = correoDraft.trim();

      if (usuarioLimpio.length < 3) {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'El nombre del personaje debe tener al menos 3 caracteres.';
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correoLimpio)) {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'Ingresa un correo electrónico válido.';
        return;
      }
      if (claveDraft.length < 6) {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'La contraseña debe tener mínimo 6 caracteres.';
        return;
      }
      if (claveDraft !== confirmarClaveDraft) {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'Las contraseñas no coinciden.';
        return;
      }
      if (!captchaVerificado) {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'Haz clic en "Soy humano" para verificar.';
        return;
      }
      if (!aceptaReglasUcab) {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'Debes aceptar las normas de convivencia.';
        return;
      }

      btnCrear.disabled = true;
      btnCrear.textContent = 'Creando personaje...';
      elError.textContent = 'Guardando personaje en PostgreSQL...';

      try {
        const res = await registrarUsuarioApi(usuarioLimpio, correoLimpio, claveDraft, {
          colorPiel: colorPielElegido,
          colorRopa: colorRopaElegido,
          ropaId: ropaIdElegido,
        });

        if (!res.exito || !res.datos) {
          audioPixel.discrepanciaDetectada();
          elError.textContent = res.mensaje ?? 'No se pudo crear el personaje.';
          btnCrear.disabled = false;
          btnCrear.textContent = 'Crear Personaje';
          return;
        }

        const avatarCreado: ConfiguracionAvatar = res.datos.usuario.avatar ?? {
          colorPiel: colorPielElegido,
          colorRopa: colorRopaElegido,
          ropaId: ropaIdElegido,
          accesorioId: null,
        };

        const sesionCompleta: SesionGuardada = {
          ...res.datos,
          usuario: {
            ...res.datos.usuario,
            avatar: avatarCreado,
          },
        };

        guardarSesionLocal(sesionCompleta);
        guardarPersonajeRecordado({
          nombreUsuario: sesionCompleta.usuario.nombreUsuario,
          correo: sesionCompleta.usuario.correo,
          avatar: avatarCreado,
          ultimoAcceso: Date.now(),
        });

        entrarAlMapaCampus(sesionCompleta, true);
      } catch {
        audioPixel.discrepanciaDetectada();
        elError.textContent = 'No se pudo conectar con http://localhost:3000 (verifica el servidor).';
        btnCrear.disabled = false;
        btnCrear.textContent = 'Crear Personaje';
      }
    };

    btnCrear.addEventListener('click', () => void ejecutarRegistro());
    inClave2.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') void ejecutarRegistro();
    });

    const walkCanvas = contenedor.querySelector('#cp-reg-walk-canvas') as HTMLCanvasElement;
    const ctxWalk = walkCanvas.getContext('2d');
    const imgWalk = new Image();
    imgWalk.src = personajeElegido.rutaWalkPng;

    let tickPreview = 0;
    const ordenFilas = [0, 1, 2, 3]; // Abajo -> Izquierda -> Derecha -> Arriba
    const intervalId = window.setInterval(() => {
      if (!document.body.contains(walkCanvas)) {
        window.clearInterval(intervalId);
        return;
      }
      if (ctxWalk && imgWalk.complete && imgWalk.naturalWidth > 0) {
        ctxWalk.imageSmoothingEnabled = false;
        ctxWalk.clearRect(0, 0, 64, 64);
        const filaDir = ordenFilas[Math.floor(tickPreview / 8) % 4];
        const colPaso = tickPreview % 4;
        ctxWalk.drawImage(imgWalk, colPaso * 64, filaDir * 64, 64, 64, 0, 0, 64, 64);
        tickPreview += 1;
      }
    }, 170);

    detenerBucleActual = () => {
      window.clearInterval(intervalId);
    };
  };

  renderizar();
}

import {
  normalizarColorPiel,
  normalizarColorRopa,
  resolverProtagonistaPorId,
} from '../../entidades/personalizacionAvatar';
import { renderizarPanelAvatarHtml } from '../avatar/PanelPersonalizacionAvatar';
import { busEventos } from '../../red/BusEventos';
import {
  actualizarAvatarSesionLocal,
  comprarItemApi,
  DatosInventarioApi,
  guardarAvatarApi,
  obtenerInventarioApi,
  obtenerSesionLocal,
} from '../../red/clienteApi';
import {
  calcularEstadisticasInventario,
  CriterioOrdenTienda,
  DATOS_VISTA_PREVIA_INVENTARIO,
  filtrarItemsInventario,
  filtrarPuntajesPorMinijuego,
  filtrarYOrdenarCatalogo,
  FiltroCategoria,
  ItemCatalogoCliente,
  obtenerAccesoriosDesbloqueados,
  obtenerEtiquetaCategoria,
  obtenerNombreMinijuego,
  renderizarIconoItemHtml,
} from './filtrosInventario';

const ID_MODAL_INVENTARIO = 'modal-inventario-ucab';

type PestanaModal = 'personaje' | 'mochila' | 'tienda' | 'historial';

const BOTONES_CATEGORIA: ReadonlyArray<{ readonly id: FiltroCategoria; readonly etiqueta: string }> = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'ropa', etiqueta: 'Ropa' },
  { id: 'accesorio', etiqueta: 'Accesorios' },
  { id: 'objeto_sala', etiqueta: 'Objetos de sala' },
];

const BOTONES_CATEGORIA_TIENDA: ReadonlyArray<{
  readonly id: FiltroCategoria;
  readonly etiqueta: string;
}> = [
  { id: 'todos', etiqueta: 'Todos' },
  { id: 'ropa', etiqueta: 'Ropa' },
  { id: 'accesorio', etiqueta: 'Accesorios' },
];

function formatearFecha(iso: string): string {
  const fecha = new Date(iso);
  if (Number.isNaN(fecha.getTime())) return iso;
  return fecha.toLocaleString('es-VE', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Abre el modal unificado de Personaje, Mochila, Tienda UCAB e Historial de Puntajes.
 * Si no hay sesión o el backend no está encendido, abre en modo Vista Previa con datos de ejemplo.
 */
export async function abrirModalAvatarEInventario(
  pestanaInicial: PestanaModal = 'personaje'
): Promise<void> {
  document.getElementById(ID_MODAL_INVENTARIO)?.remove();

  const modal = document.createElement('div');
  modal.id = ID_MODAL_INVENTARIO;
  modal.setAttribute('data-modal-activo', 'true');
  modal.style.cssText =
    "position:fixed;inset:0;background-color:rgba(5,59,94,0.86);display:flex;align-items:center;justify-content:center;z-index:5000;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;padding:16px;";

  modal.innerHTML = `<div style="background-color:#0b7bc1;color:#ffffff;border:3px solid #ffffff;padding:24px 32px;border-radius:16px;font-weight:800;">Cargando mochila e inventario...</div>`;
  document.body.appendChild(modal);

  const cerrarModal = (): void => {
    window.removeEventListener('keydown', manejarEscape);
    modal.remove();
  };

  const manejarEscape = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') cerrarModal();
  };
  window.addEventListener('keydown', manejarEscape);

  // Cargar datos reales si hay sesión y servidor activo; de lo contrario usar Vista Previa
  const sesion = obtenerSesionLocal();
  let datos: DatosInventarioApi = {
    ...DATOS_VISTA_PREVIA_INVENTARIO,
    items: [...DATOS_VISTA_PREVIA_INVENTARIO.items],
    catalogo: [...DATOS_VISTA_PREVIA_INVENTARIO.catalogo],
    puntajesRecientes: [...DATOS_VISTA_PREVIA_INVENTARIO.puntajesRecientes],
  };
  let modoVistaPrevia = true;
  let motivoVistaPrevia = 'Navegas como invitado. Inicia sesión para guardar tus cambios.';

  if (sesion) {
    try {
      const res = await obtenerInventarioApi();
      if (res.exito && res.datos) {
        datos = res.datos;
        modoVistaPrevia = false;
      } else {
        motivoVistaPrevia =
          res.mensaje ?? 'No se pudo cargar tu inventario real. Mostrando vista previa.';
      }
    } catch {
      motivoVistaPrevia =
        'Servidor local apagado (localhost:3000). Mostrando vista previa con datos de ejemplo.';
    }
  }

  // Estado interno del modal
  const avatarInicial = sesion?.usuario.avatar ?? {
    colorPiel: '#f1c27d',
    colorRopa: '#003366',
    ropaId: 'chico-hilbert',
    accesorioId: null,
  };

  let pestanaActual: PestanaModal = pestanaInicial;
  let ropaSeleccionada = resolverProtagonistaPorId(avatarInicial.ropaId).ropaId;
  let colorPielSeleccionado = normalizarColorPiel(avatarInicial.colorPiel);
  let colorRopaSeleccionado = normalizarColorRopa(avatarInicial.colorRopa);
  let accesorioSeleccionado: string | null = avatarInicial.accesorioId;

  let filtroMochila: FiltroCategoria = 'todos';
  let busquedaMochila = '';

  let filtroTienda: FiltroCategoria = 'todos';
  let busquedaTienda = '';
  let ordenTienda: CriterioOrdenTienda = 'precio-asc';

  let filtroMinijuego = 'todos';
  let itemDetalleAbierto: ItemCatalogoCliente | null = null;

  const renderizarPestanaActiva = (): string => {
    const estadisticas = calcularEstadisticasInventario(
      datos.items,
      datos.catalogo,
      datos.puntajesRecientes
    );
    const codigosPoseidos = new Set(datos.items.map((item) => item.codigo));

    if (pestanaActual === 'personaje') {
      return renderizarPanelAvatarHtml({
        ropaSeleccionada,
        colorPielSeleccionado,
        colorRopaSeleccionado,
        accesorioSeleccionado,
        accesoriosDesbloqueados: obtenerAccesoriosDesbloqueados(datos.items, datos.catalogo),
        modoVistaPrevia,
      });
    }

    if (pestanaActual === 'mochila') {
      const filtrados = filtrarItemsInventario(datos.items, filtroMochila, busquedaMochila);

      const tarjetasItems =
        filtrados.length === 0
          ? `<div style="grid-column:1 / -1;background-color:#053b5e;border:2px dashed #63c2ff;border-radius:12px;padding:24px;text-align:center;color:#d8f1ff;font-size:13.5px;">
              No hay objetos que coincidan con este filtro. Explora las salas o visita la <strong>Tienda UCAB</strong>.
            </div>`
          : filtrados
              .map(
                (item) => `
              <div
                data-ver-detalle="${escaparHtml(item.codigo)}"
                style="cursor:pointer;background-color:#053b5e;border:2px solid #63c2ff;border-radius:12px;padding:12px;display:flex;align-items:center;gap:12px;"
              >
                <div style="background-color:#07598c;border:2px solid #ffffff;border-radius:10px;width:48px;height:48px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                  ${renderizarIconoItemHtml(item.codigo, item.categoria, 'icono')}
                </div>
                <div style="min-width:0;flex:1;">
                  <div style="font-weight:800;font-size:13.5px;color:#ffffff;">${escaparHtml(item.nombre)}</div>
                  <div style="font-size:11.5px;color:#d8f1ff;margin-top:2px;">
                    ${escaparHtml(obtenerEtiquetaCategoria(item.categoria))}
                    ${
                      item.equipado || accesorioSeleccionado === item.codigo
                        ? ' · <strong style="color:#ffd43b;">Equipado</strong>'
                        : ''
                    }
                  </div>
                </div>
              </div>
            `
              )
              .join('');

      return `
        <div style="background-color:#07598c;border:2px solid #63c2ff;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:14px;">
          <!-- Barra de progreso de colección -->
          <div style="background-color:#053b5e;border:2px solid #63c2ff;border-radius:12px;padding:12px 14px;">
            <div style="display:flex;justify-content:space-between;align-items:center;font-size:12.5px;font-weight:800;margin-bottom:6px;">
              <span style="color:#ffd43b;">Progreso de Colección UCAB</span>
              <span style="color:#ffffff;">${estadisticas.totalPoseidos} / ${estadisticas.totalCatalogo} ítems (${estadisticas.porcentajeColeccion}%)</span>
            </div>
            <div style="height:10px;background-color:#07598c;border-radius:999px;overflow:hidden;border:1px solid #ffffff;">
              <div style="height:100%;width:${estadisticas.porcentajeColeccion}%;background-color:#159960;"></div>
            </div>
          </div>

          <!-- Filtros funcionales -->
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${BOTONES_CATEGORIA.map(
                (cat) => `
                <button
                  type="button"
                  data-filtro-mochila="${cat.id}"
                  style="font-family:inherit;padding:6px 11px;border-radius:9px;font-size:12px;font-weight:800;cursor:pointer;background-color:${
                    filtroMochila === cat.id ? '#ffd43b' : '#053b5e'
                  };color:${filtroMochila === cat.id ? '#0f172a' : '#ffffff'};border:2px solid ${
                    filtroMochila === cat.id ? '#0f172a' : '#63c2ff'
                  };"
                >
                  ${cat.etiqueta}
                </button>
              `
              ).join('')}
            </div>
            <input
              id="buscar-mochila"
              type="text"
              placeholder="Buscar objeto..."
              value="${escaparHtml(busquedaMochila)}"
              style="font-family:inherit;padding:7px 12px;border-radius:9px;border:2px solid #63c2ff;background-color:#053b5e;color:#ffffff;font-size:12.5px;min-width:190px;"
            />
          </div>

          <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px;">
            ${tarjetasItems}
          </div>
        </div>
      `;
    }

    if (pestanaActual === 'tienda') {
      const catalogoFiltrado = filtrarYOrdenarCatalogo(
        datos.catalogo,
        filtroTienda,
        busquedaTienda,
        ordenTienda
      );

      const tarjetasTienda =
        catalogoFiltrado.length === 0
          ? `<div style="background-color:#053b5e;border:2px dashed #63c2ff;border-radius:12px;padding:24px;text-align:center;color:#d8f1ff;font-size:13.5px;">
              No se encontraron ítems en la tienda con ese filtro.
            </div>`
          : catalogoFiltrado
              .map((item) => {
                const yaTiene = codigosPoseidos.has(item.codigo) || item.precio === 0;
                const alcanza = datos.monedas >= item.precio;
                return `
                  <div
                    data-ver-detalle="${escaparHtml(item.codigo)}"
                    style="cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;background-color:#053b5e;padding:12px 14px;border-radius:12px;border:2px solid #63c2ff;"
                  >
                    <div style="display:flex;align-items:center;gap:12px;min-width:0;">
                      <div style="background-color:#07598c;border:2px solid #ffffff;border-radius:10px;width:48px;height:48px;display:flex;align-items:center;justify-content:center;flex-shrink:0;">
                        ${renderizarIconoItemHtml(item.codigo, item.categoria, 'icono')}
                      </div>
                      <div style="min-width:0;">
                        <div style="font-weight:800;font-size:14px;color:#ffffff;">${escaparHtml(item.nombre)}</div>
                        <div style="font-size:12px;color:#d8f1ff;margin-top:2px;">${escaparHtml(item.descripcion ?? '')}</div>
                      </div>
                    </div>
                    ${
                      yaTiene
                        ? `<span style="font-size:12px;color:#4ade80;font-weight:800;white-space:nowrap;">Desbloqueado</span>`
                        : `<button
                            type="button"
                            data-abrir-compra="${escaparHtml(item.codigo)}"
                            style="font-family:inherit;background-color:${
                              alcanza ? '#ffd43b' : '#475569'
                            };color:${
                              alcanza ? '#0f172a' : '#e2e8f0'
                            };border:2px solid #0f172a;padding:7px 14px;border-radius:9px;font-weight:800;font-size:12.5px;cursor:pointer;white-space:nowrap;"
                          >
                            ${item.precio} monedas
                          </button>`
                    }
                  </div>
                `;
              })
              .join('');

      return `
        <div style="background-color:#07598c;border:2px solid #63c2ff;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:14px;">
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:space-between;">
            <div style="display:flex;flex-wrap:wrap;gap:6px;">
              ${BOTONES_CATEGORIA_TIENDA.map(
                (cat) => `
                <button
                  type="button"
                  data-filtro-tienda="${cat.id}"
                  style="font-family:inherit;padding:6px 11px;border-radius:9px;font-size:12px;font-weight:800;cursor:pointer;background-color:${
                    filtroTienda === cat.id ? '#ffd43b' : '#053b5e'
                  };color:${filtroTienda === cat.id ? '#0f172a' : '#ffffff'};border:2px solid ${
                    filtroTienda === cat.id ? '#0f172a' : '#63c2ff'
                  };"
                >
                  ${cat.etiqueta}
                </button>
              `
              ).join('')}
            </div>

            <div style="display:flex;flex-wrap:wrap;gap:8px;">
              <input
                id="buscar-tienda"
                type="text"
                placeholder="Buscar en tienda..."
                value="${escaparHtml(busquedaTienda)}"
                style="font-family:inherit;padding:7px 12px;border-radius:9px;border:2px solid #63c2ff;background-color:#053b5e;color:#ffffff;font-size:12.5px;min-width:165px;"
              />
              <select
                id="orden-tienda"
                style="font-family:inherit;padding:7px 10px;border-radius:9px;border:2px solid #63c2ff;background-color:#053b5e;color:#ffffff;font-size:12.5px;font-weight:700;"
              >
                <option value="precio-asc" ${ordenTienda === 'precio-asc' ? 'selected' : ''}>Menor precio</option>
                <option value="precio-desc" ${ordenTienda === 'precio-desc' ? 'selected' : ''}>Mayor precio</option>
                <option value="nombre" ${ordenTienda === 'nombre' ? 'selected' : ''}>A – Z</option>
              </select>
            </div>
          </div>

          <div style="display:flex;flex-direction:column;gap:10px;">
            ${tarjetasTienda}
          </div>
        </div>
      `;
    }

    // Pestaña: Historial de Puntajes
    const puntajesFiltrados = filtrarPuntajesPorMinijuego(
      datos.puntajesRecientes,
      filtroMinijuego
    );

    const filasHistorial =
      puntajesFiltrados.length === 0
        ? `<div style="background-color:#053b5e;border:2px dashed #63c2ff;border-radius:12px;padding:24px;text-align:center;color:#d8f1ff;font-size:13.5px;">
            Aún no hay partidas registradas para este filtro. ¡Completa un minijuego ODS para sumar monedas!
          </div>`
        : puntajesFiltrados
            .map(
              (p) => `
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;background-color:#053b5e;padding:11px 14px;border-radius:11px;border:2px solid #63c2ff;">
              <div>
                <div style="font-weight:800;font-size:13.5px;color:#ffffff;">${escaparHtml(obtenerNombreMinijuego(p.minijuegoCodigo))}</div>
                <div style="font-size:11.5px;color:#d8f1ff;margin-top:2px;">${escaparHtml(formatearFecha(p.jugadoEn))}</div>
              </div>
              <div style="display:flex;gap:10px;align-items:center;white-space:nowrap;">
                <span style="background-color:#07598c;border:1.5px solid #63c2ff;padding:4px 10px;border-radius:8px;font-weight:800;font-size:12.5px;color:#ffffff;">
                  ${p.puntaje} pts
                </span>
                <span style="background-color:#ffd43b;color:#0f172a;padding:4px 10px;border-radius:8px;font-weight:800;font-size:12.5px;">
                  +${p.monedasGanadas} monedas
                </span>
              </div>
            </div>
          `
            )
            .join('');

    return `
      <div style="background-color:#07598c;border:2px solid #63c2ff;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:14px;">
        <!-- Resumen estadístico (calculado con reduce) -->
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:10px;">
          <div style="background-color:#053b5e;border:2px solid #63c2ff;border-radius:11px;padding:10px;text-align:center;">
            <div style="font-size:20px;font-weight:800;color:#ffffff;">${estadisticas.partidasJugadas}</div>
            <div style="font-size:11.5px;color:#d8f1ff;font-weight:700;">Partidas jugadas</div>
          </div>
          <div style="background-color:#053b5e;border:2px solid #63c2ff;border-radius:11px;padding:10px;text-align:center;">
            <div style="font-size:20px;font-weight:800;color:#ffd43b;">${estadisticas.mejorPuntaje}</div>
            <div style="font-size:11.5px;color:#d8f1ff;font-weight:700;">Mejor puntaje</div>
          </div>
          <div style="background-color:#053b5e;border:2px solid #63c2ff;border-radius:11px;padding:10px;text-align:center;">
            <div style="font-size:20px;font-weight:800;color:#4ade80;">+${estadisticas.monedasGanadasHistorial}</div>
            <div style="font-size:11.5px;color:#d8f1ff;font-weight:700;">Monedas ganadas</div>
          </div>
        </div>

        <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;">
          <div style="font-weight:800;font-size:13.5px;color:#ffd43b;">Partidas recientes</div>
          <select
            id="filtro-minijuego"
            style="font-family:inherit;padding:6px 10px;border-radius:9px;border:2px solid #63c2ff;background-color:#053b5e;color:#ffffff;font-size:12.5px;font-weight:700;"
          >
            <option value="todos" ${filtroMinijuego === 'todos' ? 'selected' : ''}>Todos los minijuegos</option>
            <option value="biblioteca-salas" ${filtroMinijuego === 'biblioteca-salas' ? 'selected' : ''}>¡Carnet, Por Favor!</option>
            <option value="biblioteca-fuentes" ${filtroMinijuego === 'biblioteca-fuentes' ? 'selected' : ''}>Detector de Fuentes</option>
            <option value="desarrollo-kits" ${filtroMinijuego === 'desarrollo-kits' ? 'selected' : ''}>Kits Solidarios UCAB</option>
          </select>
        </div>

        <div style="display:flex;flex-direction:column;gap:8px;">
          ${filasHistorial}
        </div>
      </div>
    `;
  };

  const pintarModal = (): void => {
    const pestanas: ReadonlyArray<{ readonly id: PestanaModal; readonly etiqueta: string }> = [
      { id: 'personaje', etiqueta: 'Personaje' },
      { id: 'mochila', etiqueta: `Mochila (${datos.items.length})` },
      { id: 'tienda', etiqueta: 'Tienda UCAB' },
      { id: 'historial', etiqueta: `Historial (${datos.puntajesRecientes.length})` },
    ];

    const focoActual = document.activeElement as HTMLInputElement | null;
    const idFoco = focoActual?.id;
    const cursorPos = focoActual?.selectionStart ?? null;

    modal.innerHTML = `
      <div style="background-color:#0b7bc1;color:#ffffff;border:3px solid #ffffff;border-radius:18px;max-width:860px;width:100%;max-height:90vh;overflow-y:auto;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,0.5);">
        <!-- Encabezado -->
        <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #63c2ff;padding-bottom:12px;margin-bottom:14px;gap:12px;">
          <div>
            <h3 style="margin:0;font-size:20px;color:#ffffff;">Personaje e Inventario UCAB</h3>
            <p style="margin:4px 0 0;font-size:13px;color:#ffffff;">
              Saldo disponible: <strong style="color:#ffd43b;">${datos.monedas} monedas</strong>
            </p>
          </div>
          <button
            type="button"
            id="cerrar-inv"
            aria-label="Cerrar inventario"
            style="background-color:#053b5e;border:2px solid #ffffff;color:#ffffff;border-radius:8px;padding:6px 12px;font-weight:800;cursor:pointer;"
          >
            ✕
          </button>
        </div>

        ${
          modoVistaPrevia
            ? `<div style="background-color:#ffd43b;color:#0f172a;border:2px solid #0f172a;border-radius:11px;padding:9px 12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:8px;font-size:12.5px;font-weight:700;">
                <span>👀 <strong>Modo Vista Previa:</strong> ${escaparHtml(motivoVistaPrevia)}</span>
                <button
                  type="button"
                  id="btn-ir-login-inv"
                  style="font-family:inherit;background-color:#053b5e;color:#ffffff;border:2px solid #0f172a;border-radius:8px;padding:5px 11px;font-weight:800;font-size:12px;cursor:pointer;"
                >
                  Iniciar Sesión
                </button>
              </div>`
            : ''
        }

        <!-- Pestañas -->
        <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:14px;">
          ${pestanas
            .map(
              (tab) => `
              <button
                type="button"
                data-pestana="${tab.id}"
                style="font-family:inherit;padding:8px 14px;border-radius:10px;font-weight:800;font-size:13px;cursor:pointer;background-color:${
                  pestanaActual === tab.id ? '#ffd43b' : '#053b5e'
                };color:${pestanaActual === tab.id ? '#0f172a' : '#ffffff'};border:2px solid ${
                  pestanaActual === tab.id ? '#0f172a' : '#63c2ff'
                };"
              >
                ${tab.etiqueta}
              </button>
            `
            )
            .join('')}
        </div>

        ${renderizarPestanaActiva()}
      </div>
      ${renderizarTarjetaDetalleItem()}
    `;

    // Restaurar foco en buscadores al filtrar en vivo
    if (idFoco === 'buscar-mochila' || idFoco === 'buscar-tienda') {
      const input = modal.querySelector(`#${idFoco}`) as HTMLInputElement | null;
      if (input) {
        input.focus();
        if (cursorPos !== null) input.setSelectionRange(cursorPos, cursorPos);
      }
    }

    conectarEventos();
  };

  const renderizarTarjetaDetalleItem = (): string => {
    if (!itemDetalleAbierto) return '';
    const item = itemDetalleAbierto;
    const codigosPoseidos = new Set(datos.items.map((i) => i.codigo));
    const yaTiene = codigosPoseidos.has(item.codigo) || item.precio === 0;
    const alcanza = datos.monedas >= item.precio;
    const prota = resolverProtagonistaPorId(ropaSeleccionada);

    return `
      <div
        id="overlay-detalle-item"
        style="position:fixed;inset:0;background:rgba(5,32,56,0.72);display:flex;align-items:center;justify-content:center;z-index:5600;padding:16px;"
      >
        <div style="background-color:#0b7bc1;color:#ffffff;border:3px solid #ffffff;border-radius:18px;max-width:520px;width:100%;padding:20px;box-shadow:0 24px 60px rgba(0,0,0,0.6);">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:14px;">
            <div>
              <div style="display:inline-block;background:#ffd43b;color:#0f172a;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;text-transform:uppercase;margin-bottom:4px;">
                ${escaparHtml(obtenerEtiquetaCategoria(item.categoria))}
              </div>
              <h4 style="margin:0;font-size:20px;color:#ffffff;">${escaparHtml(item.nombre)}</h4>
            </div>
            <button
              type="button"
              id="btn-cerrar-detalle-item"
              aria-label="Cerrar tarjeta"
              style="background:#053b5e;border:2px solid #ffffff;color:#ffffff;border-radius:8px;padding:4px 10px;font-weight:800;cursor:pointer;"
            >
              ✕
            </button>
          </div>

          <div style="display:grid;grid-template-columns:1fr 150px;gap:14px;align-items:stretch;margin-bottom:14px;">
            <!-- Imagen GRANDE del accesorio/ropa -->
            <div style="background:#053b5e;border:2px solid #ffd43b;border-radius:14px;padding:14px;display:flex;align-items:center;justify-content:center;min-height:146px;">
              ${renderizarIconoItemHtml(item.codigo, item.categoria, 'grande')}
            </div>

            <!-- Recuadro reservado: cómo se vería en el personaje (sin superponer aún) -->
            <div style="background:#07598c;border:2px dashed #63c2ff;border-radius:14px;padding:10px;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:4px;">
              <div style="font-size:9.5px;font-weight:800;color:#ffd43b;text-transform:uppercase;letter-spacing:0.4px;">
                En personaje
              </div>
              <img
                src="${prota.rutaTrainerPng}"
                alt="${prota.nombre}"
                style="height:72px;width:auto;image-rendering:pixelated;"
              />
              <div style="font-size:9.5px;color:#d8f1ff;line-height:1.25;">
                Disponible con sprites finales
              </div>
            </div>
          </div>

          <div style="background:#07598c;border:2px solid #63c2ff;border-radius:11px;padding:11px 14px;font-size:13px;color:#ffffff;line-height:1.45;margin-bottom:14px;">
            ${escaparHtml(item.descripcion ?? 'Elemento del catálogo UCAB Guayana.')}
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
            <div style="font-size:13px;font-weight:700;color:#d8f1ff;">
              ${
                yaTiene
                  ? '<span style="color:#4ade80;font-weight:800;">Ya está en tu mochila</span>'
                  : `Precio: <strong style="color:#ffd43b;">${item.precio} monedas</strong> · Saldo: <strong>${datos.monedas}</strong>`
              }
            </div>
            <div style="display:flex;gap:8px;">
              <button
                type="button"
                id="btn-cancelar-detalle-item"
                style="font-family:inherit;background:#053b5e;color:#ffffff;border:2px solid #ffffff;border-radius:10px;padding:8px 14px;font-weight:800;font-size:12.5px;cursor:pointer;"
              >
                ${yaTiene ? 'Cerrar' : 'Cancelar'}
              </button>
              ${
                yaTiene
                  ? ''
                  : `<button
                      type="button"
                      id="btn-confirmar-compra-detalle"
                      ${alcanza ? '' : 'disabled'}
                      style="font-family:inherit;background:${
                        alcanza ? '#159960' : '#475569'
                      };color:#ffffff;border:2px solid ${
                        alcanza ? '#0a5232' : '#334155'
                      };border-bottom:4px solid ${
                        alcanza ? '#0a5232' : '#334155'
                      };border-radius:10px;padding:8px 16px;font-weight:800;font-size:12.5px;cursor:${
                        alcanza ? 'pointer' : 'not-allowed'
                      };"
                    >
                      ${alcanza ? `Confirmar compra (${item.precio})` : 'Monedas insuficientes'}
                    </button>`
              }
            </div>
          </div>
        </div>
      </div>
    `;
  };

  const ejecutarCompra = async (codigo: string): Promise<void> => {
    const itemCatalogo = datos.catalogo.find((c) => c.codigo === codigo);
    if (!itemCatalogo) return;

    if (modoVistaPrevia) {
      if (datos.monedas < itemCatalogo.precio) {
        busEventos.emitir(
          'notificacion:mostrar',
          'No tienes suficientes monedas en la vista previa.'
        );
        return;
      }
      datos = {
        ...datos,
        monedas: datos.monedas - itemCatalogo.precio,
        items: [
          ...datos.items,
          {
            id: `preview-${codigo}`,
            codigo: itemCatalogo.codigo,
            nombre: itemCatalogo.nombre,
            categoria: itemCatalogo.categoria,
            equipado: false,
          },
        ],
      };
      itemDetalleAbierto = null;
      busEventos.emitir(
        'notificacion:mostrar',
        `Compra simulada: ${itemCatalogo.nombre} (no se guarda sin iniciar sesión).`
      );
      pintarModal();
      return;
    }

    const r = await comprarItemApi(codigo);
    if (r.exito && r.datos) {
      itemDetalleAbierto = null;
      busEventos.emitir('monedas:actualizadas', r.datos.monedasRestantes);
      busEventos.emitir('notificacion:mostrar', `Compraste ${itemCatalogo.nombre}.`);
      const recarga = await obtenerInventarioApi();
      if (recarga.exito && recarga.datos) {
        datos = recarga.datos;
      }
      pintarModal();
    } else {
      busEventos.emitir(
        'notificacion:mostrar',
        r.mensaje ?? 'No se pudo completar la compra.'
      );
    }
  };

  const conectarEventos = (): void => {
    modal.querySelector('#cerrar-inv')?.addEventListener('click', cerrarModal);

    modal.querySelector('#btn-ir-login-inv')?.addEventListener('click', () => {
      cerrarModal();
      busEventos.emitir('menu:abrir-acceso', { vista: 'inicio' });
    });

    modal.querySelectorAll<HTMLButtonElement>('[data-pestana]').forEach((btn) => {
      btn.addEventListener('click', () => {
        pestanaActual = btn.dataset.pestana as PestanaModal;
        pintarModal();
      });
    });

    // Eventos pestaña Personaje
    modal.querySelectorAll<HTMLButtonElement>('[data-elegir-poke]').forEach((btn) => {
      btn.addEventListener('click', () => {
        ropaSeleccionada = btn.dataset.elegirPoke ?? 'chico-hilbert';
        pintarModal();
      });
    });

    modal.querySelectorAll<HTMLButtonElement>('[data-color-piel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        colorPielSeleccionado = btn.dataset.colorPiel ?? '#f1c27d';
        pintarModal();
      });
    });

    modal.querySelectorAll<HTMLButtonElement>('[data-color-ropa]').forEach((btn) => {
      btn.addEventListener('click', () => {
        colorRopaSeleccionado = btn.dataset.colorRopa ?? '#7c3aed';
        pintarModal();
      });
    });

    const selectAccesorio = modal.querySelector(
      '#av-accesorio-desbloqueado'
    ) as HTMLSelectElement | null;
    selectAccesorio?.addEventListener('change', () => {
      accesorioSeleccionado = selectAccesorio.value === '' ? null : selectAccesorio.value;
      pintarModal();
    });

    modal.querySelector('#btn-guardar-avatar')?.addEventListener('click', async () => {
      if (modoVistaPrevia) {
        busEventos.emitir('avatar:actualizado', {
          colorPiel: colorPielSeleccionado,
          colorRopa: colorRopaSeleccionado,
          ropaId: ropaSeleccionada,
          accesorioId: accesorioSeleccionado,
        });
        busEventos.emitir(
          'notificacion:mostrar',
          'Vista previa aplicada (inicia sesión para guardar en PostgreSQL).'
        );
        cerrarModal();
        return;
      }

      const r = await guardarAvatarApi({
        ropaId: ropaSeleccionada,
        colorPiel: colorPielSeleccionado,
        colorRopa: colorRopaSeleccionado,
        accesorioId: accesorioSeleccionado,
      });
      if (r.exito && r.datos) {
        actualizarAvatarSesionLocal(r.datos);
        busEventos.emitir('avatar:actualizado', r.datos);
        busEventos.emitir('notificacion:mostrar', 'Personaje actualizado en PostgreSQL.');
        cerrarModal();
      } else {
        busEventos.emitir(
          'notificacion:mostrar',
          r.mensaje ?? 'No se pudo actualizar el personaje.'
        );
      }
    });

    // Eventos pestaña Mochila
    modal.querySelectorAll<HTMLButtonElement>('[data-filtro-mochila]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filtroMochila = btn.dataset.filtroMochila as FiltroCategoria;
        pintarModal();
      });
    });

    const inputMochila = modal.querySelector('#buscar-mochila') as HTMLInputElement | null;
    inputMochila?.addEventListener('input', () => {
      busquedaMochila = inputMochila.value;
      pintarModal();
    });

    // Eventos pestaña Tienda
    modal.querySelectorAll<HTMLButtonElement>('[data-filtro-tienda]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filtroTienda = btn.dataset.filtroTienda as FiltroCategoria;
        pintarModal();
      });
    });

    const inputTienda = modal.querySelector('#buscar-tienda') as HTMLInputElement | null;
    inputTienda?.addEventListener('input', () => {
      busquedaTienda = inputTienda.value;
      pintarModal();
    });

    const selectOrden = modal.querySelector('#orden-tienda') as HTMLSelectElement | null;
    selectOrden?.addEventListener('change', () => {
      ordenTienda = selectOrden.value as CriterioOrdenTienda;
      pintarModal();
    });

    // Abrir tarjeta de detalle / confirmación desde Tienda o Mochila
    modal.querySelectorAll<HTMLElement>('[data-ver-detalle]').forEach((el) => {
      el.addEventListener('click', () => {
        const codigo = el.dataset.verDetalle;
        const encontrado = datos.catalogo.find((c) => c.codigo === codigo) ?? null;
        if (encontrado) {
          itemDetalleAbierto = encontrado;
          pintarModal();
        }
      });
    });

    modal.querySelectorAll<HTMLButtonElement>('[data-abrir-compra]').forEach((btn) => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const codigo = btn.dataset.abrirCompra;
        const encontrado = datos.catalogo.find((c) => c.codigo === codigo) ?? null;
        if (encontrado) {
          itemDetalleAbierto = encontrado;
          pintarModal();
        }
      });
    });

    const cerrarDetalle = (): void => {
      itemDetalleAbierto = null;
      pintarModal();
    };
    modal.querySelector('#btn-cerrar-detalle-item')?.addEventListener('click', cerrarDetalle);
    modal.querySelector('#btn-cancelar-detalle-item')?.addEventListener('click', cerrarDetalle);
    modal.querySelector('#overlay-detalle-item')?.addEventListener('click', (ev) => {
      if (ev.target === ev.currentTarget) cerrarDetalle();
    });
    modal.querySelector('#btn-confirmar-compra-detalle')?.addEventListener('click', () => {
      if (itemDetalleAbierto) {
        void ejecutarCompra(itemDetalleAbierto.codigo);
      }
    });

    // Eventos pestaña Historial
    const selectMinijuego = modal.querySelector('#filtro-minijuego') as HTMLSelectElement | null;
    selectMinijuego?.addEventListener('change', () => {
      filtroMinijuego = selectMinijuego.value;
      pintarModal();
    });
  };

  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) cerrarModal();
  });

  pintarModal();
}

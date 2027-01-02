import {
  COLORES_ROPA_OFICIALES,
  normalizarColorPiel,
  normalizarColorRopa,
  obtenerProtagonistasJugables,
  resolverProtagonistaPorId,
  TONOS_PIEL_OFICIALES,
} from '../../entidades/personalizacionAvatar';
import {
  ItemCatalogoCliente,
  renderizarIconoItemHtml,
} from '../inventario/filtrosInventario';

export const resolverProtagonistaJugable = resolverProtagonistaPorId;

export interface OpcionesPanelAvatar {
  readonly ropaSeleccionada: string;
  readonly colorPielSeleccionado: string;
  readonly colorRopaSeleccionado: string;
  readonly accesorioSeleccionado: string | null;
  readonly accesoriosDesbloqueados: readonly ItemCatalogoCliente[];
  readonly modoVistaPrevia: boolean;
}

/**
 * Panel oficial de personalización de personaje (Editar Avatar):
 * - 2 personajes: Hombre (Hilbert) y Mujer (Hilda).
 * - 2 tonos de piel: Blanco y Moreno.
 * - 3 colores de ropa: Morado, Verde y Blanco.
 * - Accesorios equipables solo si están desbloqueados en el inventario.
 */
export function renderizarPanelAvatarHtml(opciones: OpcionesPanelAvatar): string {
  const actual = resolverProtagonistaPorId(opciones.ropaSeleccionada);
  const pielActual = normalizarColorPiel(opciones.colorPielSeleccionado);
  const ropaActual = normalizarColorRopa(opciones.colorRopaSeleccionado);
  const protagonistas = obtenerProtagonistasJugables();
  const accesorioActual = opciones.accesorioSeleccionado
    ? opciones.accesoriosDesbloqueados.find(
        (a) => a.codigo === opciones.accesorioSeleccionado
      ) ?? null
    : null;

  const tarjetasPersonajes = protagonistas
    .map((p) => {
      const activo = actual.ropaId === p.ropaId;
      const etiquetaGenero = p.genero === 'mujer' ? 'Mujer' : 'Hombre';
      return `
        <button
          type="button"
          data-elegir-poke="${p.ropaId}"
          style="font-family:inherit;display:flex;align-items:center;gap:10px;padding:10px 12px;border-radius:12px;cursor:pointer;background-color:${
            activo ? '#ffd43b' : '#053b5e'
          };color:${activo ? '#0f172a' : '#ffffff'};border:2px solid ${
            activo ? '#0f172a' : '#63c2ff'
          };font-size:13.5px;font-weight:800;text-align:left;"
        >
          <img
            src="${p.rutaTrainerPng}"
            alt="${etiquetaGenero}"
            style="height:54px;width:auto;image-rendering:pixelated;flex-shrink:0;"
          />
          <div>
            <div>${etiquetaGenero}</div>
            <div style="font-size:11.5px;font-weight:600;opacity:0.85;">${p.nombre}</div>
          </div>
        </button>
      `;
    })
    .join('');

  const botonesPiel = TONOS_PIEL_OFICIALES.map((tono) => {
    const activo = pielActual === tono.hex.toLowerCase();
    return `
      <button
        type="button"
        data-color-piel="${tono.hex}"
        style="font-family:inherit;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:10px;cursor:pointer;background-color:${
          activo ? '#ffd43b' : '#053b5e'
        };color:${activo ? '#0f172a' : '#ffffff'};border:2px solid ${
          activo ? '#0f172a' : '#63c2ff'
        };font-size:12.5px;font-weight:800;"
      >
        <span style="width:18px;height:18px;border-radius:999px;background-color:${tono.hex};border:2px solid #0f172a;display:inline-block;"></span>
        ${tono.nombre}
      </button>
    `;
  }).join('');

  const botonesRopa = COLORES_ROPA_OFICIALES.map((color) => {
    const activo = ropaActual === color.hex.toLowerCase();
    return `
      <button
        type="button"
        data-color-ropa="${color.hex}"
        style="font-family:inherit;display:inline-flex;align-items:center;gap:8px;padding:8px 14px;border-radius:10px;cursor:pointer;background-color:${
          activo ? '#ffd43b' : '#053b5e'
        };color:${activo ? '#0f172a' : '#ffffff'};border:2px solid ${
          activo ? '#0f172a' : '#63c2ff'
        };font-size:12.5px;font-weight:800;"
      >
        <span style="width:18px;height:18px;border-radius:999px;background-color:${color.hex};border:2px solid #0f172a;display:inline-block;"></span>
        ${color.nombre}
      </button>
    `;
  }).join('');

  const opcionesAccesorio = opciones.accesoriosDesbloqueados
    .map(
      (acc) => `
      <option value="${acc.codigo}" ${opciones.accesorioSeleccionado === acc.codigo ? 'selected' : ''}>
        ${acc.nombre}
      </option>
    `
    )
    .join('');

  const tarjetaVistaPreviaAccesorio = accesorioActual
    ? `
      <div style="margin-top:12px;background-color:#07598c;border:2px solid #ffd43b;border-radius:12px;padding:12px;text-align:center;">
        <div style="font-size:10.5px;font-weight:800;color:#ffd43b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">
          Vista previa del accesorio
        </div>
        <div style="width:146px;height:126px;margin:0 auto 8px;background-color:#053b5e;border:2px solid #ffffff;border-radius:12px;display:flex;align-items:center;justify-content:center;padding:8px;">
          ${renderizarIconoItemHtml(accesorioActual.codigo, accesorioActual.categoria, 'grande')}
        </div>
        <div style="font-size:13px;font-weight:800;color:#ffffff;">${accesorioActual.nombre}</div>
        <div style="font-size:11.5px;color:#d8f1ff;margin-top:3px;line-height:1.35;">
          ${accesorioActual.descripcion ?? 'Accesorio desbloqueado listo para equipar.'}
        </div>
      </div>
    `
    : `
      <div style="margin-top:12px;background-color:#07598c;border:2px dashed #63c2ff;border-radius:12px;padding:12px;text-align:center;font-size:11.5px;color:#d8f1ff;">
        Sin accesorio equipado. Selecciona uno desbloqueado para ver su vista previa detallada.
      </div>
    `;

  return `
    <div style="display:grid;grid-template-columns:236px 1fr;gap:18px;align-items:start;">
      <div style="background-color:#053b5e;border:2px solid #63c2ff;border-radius:14px;padding:16px;text-align:center;">
        <div style="font-size:11px;font-weight:800;color:#ffd43b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">
          Vista Previa
        </div>
        <div style="background-color:#07598c;border:3px solid #ffffff;border-radius:14px;padding:12px;margin-bottom:10px;">
          <img
            id="av-preview-trainer"
            src="${actual.rutaTrainerPng}"
            alt="${actual.nombre}"
            style="height:126px;width:auto;image-rendering:pixelated;display:block;margin:0 auto;"
          />
        </div>
        <div style="font-size:16px;font-weight:800;color:#ffffff;">
          ${actual.genero === 'mujer' ? 'Mujer' : 'Hombre'} · ${actual.nombre}
        </div>
        <div style="display:flex;justify-content:center;gap:12px;margin-top:10px;font-size:11.5px;color:#d8f1ff;font-weight:700;">
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <span style="width:12px;height:12px;border-radius:999px;background-color:${pielActual};border:1.5px solid #ffffff;display:inline-block;"></span>
            Piel
          </span>
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <span style="width:12px;height:12px;border-radius:999px;background-color:${ropaActual};border:1.5px solid #ffffff;display:inline-block;"></span>
            Ropa
          </span>
        </div>

        ${tarjetaVistaPreviaAccesorio}
      </div>

      <div style="background-color:#07598c;border:2px solid #63c2ff;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:14px;">
        <div>
          <h4 style="margin:0 0 8px;font-size:14px;color:#ffd43b;">Personaje</h4>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
            ${tarjetasPersonajes}
          </div>
        </div>

        <div>
          <div style="font-size:13px;font-weight:700;color:#ffd43b;margin-bottom:7px;">Color de piel</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            ${botonesPiel}
          </div>
        </div>

        <div>
          <div style="font-size:13px;font-weight:700;color:#ffd43b;margin-bottom:7px;">Color de ropa</div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            ${botonesRopa}
          </div>
        </div>

        <div>
          <label for="av-accesorio-desbloqueado" style="display:block;font-size:13px;font-weight:700;color:#ffd43b;margin-bottom:6px;">
            Accesorio equipado (solo desbloqueados)
          </label>
          <select
            id="av-accesorio-desbloqueado"
            style="font-family:inherit;width:100%;padding:9px 10px;border-radius:10px;border:2px solid #63c2ff;background-color:#053b5e;color:#ffffff;font-weight:600;font-size:13px;"
          >
            <option value="" ${!opciones.accesorioSeleccionado ? 'selected' : ''}>Ninguno</option>
            ${opcionesAccesorio}
          </select>
          ${
            opciones.accesoriosDesbloqueados.length === 0
              ? `<div style="font-size:11.5px;color:#d8f1ff;margin-top:6px;">Aún no tienes accesorios. Compra Lentes o Gorra en la pestaña <strong>Tienda UCAB</strong>.</div>`
              : ''
          }
        </div>

        <button
          type="button"
          id="btn-guardar-avatar"
          style="font-family:inherit;width:100%;background-color:#159960;color:#ffffff;border:2px solid #0a5232;border-bottom:4px solid #0a5232;padding:11px;border-radius:10px;font-weight:800;font-size:14px;cursor:pointer;"
        >
          ${opciones.modoVistaPrevia ? 'Aplicar en Vista Previa' : 'Guardar Personaje'}
        </button>
      </div>
    </div>
  `;
}

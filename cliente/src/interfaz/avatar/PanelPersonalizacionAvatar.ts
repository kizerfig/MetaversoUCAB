import {
  CATALOGO_PERSONAJES_POKEMON,
  resolverPersonajePokemon,
} from '../../entidades/catalogoSpritesPokemon';
import { ItemCatalogoCliente } from '../inventario/filtrosInventario';

export const TONOS_PIEL_AVATAR: ReadonlyArray<{ readonly hex: string; readonly nombre: string }> = [
  { hex: '#ffdbac', nombre: 'Claro' },
  { hex: '#f1c27d', nombre: 'Cálido' },
  { hex: '#e0ac69', nombre: 'Trigueño' },
  { hex: '#c68642', nombre: 'Canela' },
  { hex: '#8d5524', nombre: 'Moreno' },
];

export const COLORES_ROPA_AVATAR: ReadonlyArray<{ readonly hex: string; readonly nombre: string }> = [
  { hex: '#003366', nombre: 'Azul UCAB' },
  { hex: '#1094e8', nombre: 'Celeste' },
  { hex: '#159960', nombre: 'Verde' },
  { hex: '#d97706', nombre: 'Naranja' },
  { hex: '#ffd43b', nombre: 'Amarillo UCAB' },
  { hex: '#dc2626', nombre: 'Rojo' },
  { hex: '#7c3aed', nombre: 'Morado' },
];

// Solo los dos protagonistas jugables (Hombre: Hilbert, Mujer: Hilda);
// el resto de sprites quedan reservados para los NPCs del campus.
const IDS_PROTAGONISTAS_JUGABLES = new Set(['chico-hilbert', 'chica-hilda']);

export function resolverProtagonistaJugable(ropaId?: string | null) {
  const personaje = resolverPersonajePokemon(ropaId);
  if (IDS_PROTAGONISTAS_JUGABLES.has(personaje.ropaId)) {
    return personaje;
  }
  const destino = personaje.genero === 'mujer' ? 'chica-hilda' : 'chico-hilbert';
  return CATALOGO_PERSONAJES_POKEMON.find((p) => p.ropaId === destino)!;
}

export interface OpcionesPanelAvatar {
  readonly ropaSeleccionada: string;
  readonly colorPielSeleccionado: string;
  readonly colorRopaSeleccionado: string;
  readonly accesorioSeleccionado: string | null;
  readonly accesoriosDesbloqueados: readonly ItemCatalogoCliente[];
  readonly modoVistaPrevia: boolean;
}

/**
 * Construye el HTML del panel de personalización de personaje (estilo Club Penguin).
 * Muestra los 2 protagonistas jugables (Hilbert e Hilda), colores de piel/ropa
 * y solo permite equipar accesorios que el jugador haya desbloqueado.
 */
export function renderizarPanelAvatarHtml(opciones: OpcionesPanelAvatar): string {
  const actual = resolverProtagonistaJugable(opciones.ropaSeleccionada);
  const protagonistas = CATALOGO_PERSONAJES_POKEMON.filter((p) =>
    IDS_PROTAGONISTAS_JUGABLES.has(p.ropaId)
  );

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
          };font-size:13px;font-weight:800;text-align:left;"
        >
          <img
            src="${p.rutaTrainerPng}"
            alt="${p.nombre}"
            style="height:56px;width:auto;image-rendering:pixelated;flex-shrink:0;"
          />
          <div>
            <div>${etiquetaGenero}</div>
            <div style="font-size:11.5px;font-weight:600;opacity:0.85;">${p.nombre}</div>
          </div>
        </button>
      `;
    })
    .join('');

  const botonesPiel = TONOS_PIEL_AVATAR.map((tono) => {
    const activo =
      opciones.colorPielSeleccionado.toLowerCase() === tono.hex.toLowerCase();
    return `
      <button
        type="button"
        data-color-piel="${tono.hex}"
        title="${tono.nombre}"
        aria-label="Tono de piel ${tono.nombre}"
        style="width:30px;height:30px;border-radius:999px;background-color:${tono.hex};cursor:pointer;border:${
          activo ? '3px solid #ffd43b' : '2px solid #ffffff'
        };box-shadow:${activo ? '0 0 0 2px #0f172a' : 'none'};"
      ></button>
    `;
  }).join('');

  const botonesRopa = COLORES_ROPA_AVATAR.map((color) => {
    const activo =
      opciones.colorRopaSeleccionado.toLowerCase() === color.hex.toLowerCase();
    return `
      <button
        type="button"
        data-color-ropa="${color.hex}"
        title="${color.nombre}"
        aria-label="Color de ropa ${color.nombre}"
        style="width:30px;height:30px;border-radius:999px;background-color:${color.hex};cursor:pointer;border:${
          activo ? '3px solid #ffd43b' : '2px solid #ffffff'
        };box-shadow:${activo ? '0 0 0 2px #0f172a' : 'none'};"
      ></button>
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

  return `
    <div style="display:grid;grid-template-columns:220px 1fr;gap:18px;align-items:start;">
      <div style="background-color:#053b5e;border:2px solid #63c2ff;border-radius:14px;padding:16px;text-align:center;">
        <div style="font-size:11px;font-weight:800;color:#ffd43b;text-transform:uppercase;letter-spacing:0.5px;margin-bottom:8px;">
          Vista Previa
        </div>
        <div style="background-color:#07598c;border:4px solid ${opciones.colorRopaSeleccionado};border-radius:14px;padding:12px;margin-bottom:10px;">
          <img
            src="${actual.rutaTrainerPng}"
            alt="${actual.nombre}"
            style="height:122px;width:auto;image-rendering:pixelated;display:block;margin:0 auto;"
          />
        </div>
        <div style="font-size:16px;font-weight:800;color:#ffffff;">${actual.nombre}</div>
        <div style="font-size:12px;color:#d8f1ff;margin-top:2px;">
          ${actual.genero === 'mujer' ? 'Personaje Femenino' : 'Personaje Masculino'}
        </div>
        <div style="display:flex;justify-content:center;gap:12px;margin-top:10px;font-size:11px;color:#d8f1ff;font-weight:700;">
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <span style="width:12px;height:12px;border-radius:999px;background-color:${opciones.colorPielSeleccionado};border:1.5px solid #ffffff;display:inline-block;"></span>
            Piel
          </span>
          <span style="display:inline-flex;align-items:center;gap:5px;">
            <span style="width:12px;height:12px;border-radius:999px;background-color:${opciones.colorRopaSeleccionado};border:1.5px solid #ffffff;display:inline-block;"></span>
            Ropa
          </span>
        </div>
      </div>

      <div style="background-color:#07598c;border:2px solid #63c2ff;border-radius:14px;padding:16px;display:flex;flex-direction:column;gap:14px;">
        <div>
          <h4 style="margin:0 0 8px;font-size:14px;color:#ffd43b;">Personaje base</h4>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
            ${tarjetasPersonajes}
          </div>
        </div>

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:12px;">
          <div>
            <div style="font-size:13px;font-weight:700;color:#ffd43b;margin-bottom:7px;">Tono de piel</div>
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
        </div>

        <div style="font-size:11.5px;color:#d8f1ff;background-color:#053b5e;border:1px solid #63c2ff;border-radius:9px;padding:7px 10px;">
          Los colores se guardan en tu perfil. El color de ropa se refleja en el distintivo de tu nombre dentro de las salas (los sprites temporales de Pokémon traen piel y ropa fijas).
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

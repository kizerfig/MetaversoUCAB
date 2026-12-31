import { AccionDialogoNPC, ConfiguracionNPC } from '../../entidades/catalogoNPCs';

const ID_MODAL_DIALOGO = 'modal-dialogo-npc-ucab';

export interface OpcionesDialogoNPC {
  readonly npc: ConfiguracionNPC;
  readonly alEjecutarAccion: (accion: AccionDialogoNPC) => void;
}

/**
 * Cuadro de diálogo interactivo para NPCs Guías (estilo Club Penguin / Pokémon).
 * Marca [data-modal-activo="true"] para pausar el movimiento del jugador mientras lee.
 */
export function abrirModalDialogoNPC(opciones: OpcionesDialogoNPC): void {
  const { npc, alEjecutarAccion } = opciones;
  document.getElementById(ID_MODAL_DIALOGO)?.remove();

  const parrafos =
    npc.dialogoGuia && npc.dialogoGuia.length > 0
      ? npc.dialogoGuia
      : npc.frasesReactivas && npc.frasesReactivas.length > 0
        ? [npc.frasesReactivas[Math.floor(Math.random() * npc.frasesReactivas.length)]]
        : ['¡Hola! Bienvenido al Metaverso UCAB Guayana.'];

  const modal = document.createElement('div');
  modal.id = ID_MODAL_DIALOGO;
  modal.setAttribute('data-modal-activo', 'true');
  modal.style.cssText =
    "position:fixed;inset:0;background-color:rgba(5,59,94,0.62);display:flex;align-items:flex-end;justify-content:center;z-index:4500;padding:24px;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;";

  const cerrarModal = (): void => {
    window.removeEventListener('keydown', manejarEscape);
    modal.remove();
  };

  const manejarEscape = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      cerrarModal();
    }
  };

  window.addEventListener('keydown', manejarEscape);

  const botonesAccionHtml = (npc.acciones ?? [])
    .map(
      (accion, idx) => `
      <button
        type="button"
        data-accion-npc="${idx}"
        style="font-family:inherit;background-color:#ffd43b;color:#0f172a;border:2px solid #053b5e;border-bottom:4px solid #053b5e;border-radius:10px;padding:9px 15px;font-weight:800;font-size:13px;cursor:pointer;"
      >
        ${accion.etiqueta}
      </button>
    `
    )
    .join('');

  modal.innerHTML = `
    <div style="background-color:#0b7bc1;color:#ffffff;border:3px solid #ffffff;border-radius:18px;max-width:740px;width:100%;padding:18px 20px;box-shadow:0 20px 50px rgba(0,0,0,0.45);display:grid;grid-template-columns:120px 1fr;gap:18px;align-items:center;">
      <div style="background-color:#053b5e;border:2px solid #63c2ff;border-radius:14px;padding:8px;text-align:center;">
        <img
          src="${npc.rutaTrainerPng}"
          alt="${npc.nombre}"
          style="height:108px;width:auto;image-rendering:pixelated;display:block;margin:0 auto;"
        />
      </div>

      <div style="display:flex;flex-direction:column;gap:10px;">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
          <div>
            <div style="display:inline-block;background-color:#ffd43b;color:#0f172a;font-size:10.5px;font-weight:800;padding:2px 8px;border-radius:999px;margin-bottom:4px;text-transform:uppercase;letter-spacing:0.4px;">
              ${npc.tipo === 'guia' ? 'NPC Guía' : 'NPC Campus'}
            </div>
            <h3 style="margin:0;font-size:19px;font-weight:800;color:#ffffff;">${npc.nombre}</h3>
            <div style="font-size:12px;color:#d8f1ff;font-weight:600;">${npc.cargo}</div>
          </div>
          <button
            type="button"
            id="btn-cerrar-dialogo-npc"
            aria-label="Cerrar diálogo"
            style="background-color:#053b5e;color:#ffffff;border:2px solid #ffffff;border-radius:8px;padding:4px 10px;font-weight:800;cursor:pointer;"
          >
            ✕
          </button>
        </div>

        <div style="background-color:#07598c;border:2px solid #63c2ff;border-radius:12px;padding:12px 14px;font-size:13.5px;line-height:1.45;color:#ffffff;display:flex;flex-direction:column;gap:8px;">
          ${parrafos.map((texto) => `<p style="margin:0;">${texto}</p>`).join('')}
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:flex-end;">
          ${botonesAccionHtml}
          <button
            type="button"
            id="btn-entendido-dialogo-npc"
            style="font-family:inherit;background-color:#159960;color:#ffffff;border:2px solid #0a5232;border-bottom:4px solid #0a5232;border-radius:10px;padding:9px 16px;font-weight:800;font-size:13px;cursor:pointer;"
          >
            Entendido
          </button>
        </div>
      </div>
    </div>
  `;

  modal.addEventListener('click', (ev) => {
    if (ev.target === modal) {
      cerrarModal();
    }
  });

  modal.querySelector('#btn-cerrar-dialogo-npc')?.addEventListener('click', cerrarModal);
  modal.querySelector('#btn-entendido-dialogo-npc')?.addEventListener('click', cerrarModal);

  modal.querySelectorAll<HTMLButtonElement>('[data-accion-npc]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.accionNpc);
      const accion = npc.acciones?.[idx];
      cerrarModal();
      if (accion) {
        alEjecutarAccion(accion);
      }
    });
  });

  document.body.appendChild(modal);
}

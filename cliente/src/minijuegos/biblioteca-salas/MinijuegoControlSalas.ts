import { SALAS_ACTIVAS } from '../../../../compartido/constantes/salas';
import { SOLICITUDES_BASE, SolicitudSala } from './datosSolicitudes';
import {
  calcularResumenRonda,
  evaluarDecisionJugador,
  ResultadoDecision,
  ResumenRonda,
} from './logicaFuncional';

export interface OpcionesMinijuegoSalas {
  readonly apiUrl: string;
  readonly tokenJwt?: string | null;
  readonly onFinalizar?: (resumen: ResumenRonda) => void;
  readonly onCerrar?: () => void;
}

/**
 * Minijuego estilo "Papers, Please" del mostrador de salas de Biblioteca (Piso 2).
 * Puede abrirse directamente desde EscenaBiblioteca o desde una pantalla de prueba.
 */
export function abrirMinijuegoControlSalas(opciones: OpcionesMinijuegoSalas): void {
  const existente = document.getElementById('modal-control-salas-ucab');
  if (existente) existente.remove();

  const overlay = document.createElement('div');
  overlay.id = 'modal-control-salas-ucab';
  overlay.style.cssText =
    'position:fixed;inset:0;background:rgba(10,18,32,0.82);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:system-ui,-apple-system,sans-serif;padding:16px;';

  let indiceActual = 0;
  let resultados: readonly ResultadoDecision[] = [];
  let esperandoSiguiente = false;

  const renderizarCaso = (): void => {
    const solicitud: SolicitudSala = SOLICITUDES_BASE[indiceActual];
    const esCedula = solicitud.documento.tipo === 'cedula-identidad';

    overlay.innerHTML = `
      <div style="background:#f8fafc;color:#0f172a;border-radius:16px;max-width:860px;width:100%;overflow:hidden;box-shadow:0 24px 60px rgba(0,0,0,0.45);border:3px solid #003366;">
        <div style="background:#003366;color:#fff;padding:16px 22px;display:flex;justify-content:space-between;align-items:center;">
          <div>
            <h2 style="margin:0;font-size:20px;font-weight:800;">🪪 ¡Carnet, Por Favor! — Mostrador Biblioteca Piso 2</h2>
            <p style="margin:4px 0 0;font-size:13px;color:#cbd5e1;">ODS 4 & 16 · Valida cada solicitud antes de entregar la llave de la sala</p>
          </div>
          <div style="display:flex;align-items:center;gap:12px;">
            <span style="background:#eab308;color:#0f172a;font-weight:700;padding:4px 10px;border-radius:999px;font-size:13px;">
              Caso ${indiceActual + 1} / ${SOLICITUDES_BASE.length}
            </span>
            <button id="btn-cerrar-salas" style="background:transparent;border:1px solid #94a3b8;color:#fff;border-radius:8px;padding:4px 10px;cursor:pointer;">✕</button>
          </div>
        </div>

        <div style="background:#e2e8f0;padding:10px 22px;font-size:12px;color:#1e293b;display:flex;flex-wrap:wrap;gap:14px;">
          <span><strong>📋 Reglas vigentes:</strong></span>
          <span>✔ Solo <strong>Carnet UCAB</strong> (no cédula)</span>
          <span>✔ Vigencia <strong>2026-2027</strong></span>
          <span>✔ Nombre igual al solicitante</span>
          <span>✔ Grupo de <strong>2 a 6</strong> estudiantes</span>
          <span>✔ Sello <strong>UCAB Guayana</strong></span>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:18px;padding:20px 22px;">
          <div style="background:#ffffff;border:2px dashed #94a3b8;border-radius:12px;padding:16px;">
            <div style="font-size:12px;text-transform:uppercase;letter-spacing:0.06em;color:#64748b;font-weight:700;margin-bottom:8px;">Planilla de Solicitud</div>
            <p style="margin:6px 0;"><strong>Estudiante:</strong> ${solicitud.solicitante}</p>
            <p style="margin:6px 0;"><strong>Carrera:</strong> ${solicitud.carrera}</p>
            <p style="margin:6px 0;"><strong>Sala pedida:</strong> ${solicitud.salaSolicitada}</p>
            <p style="margin:6px 0;"><strong>Integrantes:</strong> ${solicitud.cantidadEstudiantes} persona(s)</p>
            <p style="margin:6px 0;"><strong>Motivo:</strong> ${solicitud.motivo}</p>
          </div>

          <div style="background:${esCedula ? '#fef3c7' : '#eff6ff'};border:2px solid ${esCedula ? '#b45309' : '#1d4ed8'};border-radius:12px;padding:16px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;">
              <span style="font-size:12px;font-weight:800;text-transform:uppercase;color:${esCedula ? '#92400e' : '#1e3a8a'};">
                ${esCedula ? '🇻🇪 CÉDULA DE IDENTIDAD' : '🎓 CARNET UNIVERSITARIO'}
              </span>
              <span style="font-size:11px;background:#fff;padding:2px 8px;border-radius:6px;border:1px solid #cbd5e1;font-weight:700;">
                ${solicitud.documento.institucion}
              </span>
            </div>
            <p style="margin:6px 0;"><strong>Titular:</strong> ${solicitud.documento.nombreEnDocumento}</p>
            <p style="margin:6px 0;"><strong>Expediente / ID:</strong> ${solicitud.documento.expediente}</p>
            <p style="margin:6px 0;"><strong>Vigencia:</strong> ${solicitud.documento.vigencia}</p>
          </div>
        </div>

        <div id="zona-feedback" style="padding:0 22px 12px;min-height:46px;"></div>

        <div style="padding:14px 22px 20px;display:flex;justify-content:center;gap:16px;">
          <button id="btn-aprobar" style="background:#16a34a;color:#fff;border:none;padding:12px 28px;border-radius:10px;font-size:15px;font-weight:800;cursor:pointer;">
            ✅ APROBAR SALA
          </button>
          <button id="btn-rechazar" style="background:#dc2626;color:#fff;border:none;padding:12px 28px;border-radius:10px;font-size:15px;font-weight:800;cursor:pointer;">
            ❌ RECHAZAR
          </button>
        </div>
      </div>
    `;

    overlay.querySelector('#btn-cerrar-salas')?.addEventListener('click', () => {
      overlay.remove();
      opciones.onCerrar?.();
    });

    const manejarDecision = (aprobo: boolean): void => {
      if (esperandoSiguiente) return;
      esperandoSiguiente = true;

      const decision = evaluarDecisionJugador(solicitud, aprobo);
      // Actualización inmutable del arreglo de resultados
      resultados = [...resultados, decision];

      const zonaFeedback = overlay.querySelector('#zona-feedback');
      if (zonaFeedback) {
        const motivoTexto =
          decision.erroresDetectados.length > 0
            ? decision.erroresDetectados.join(' | ')
            : 'Todos los requisitos del Carnet UCAB están en regla.';

        zonaFeedback.innerHTML = `
          <div style="padding:10px 14px;border-radius:10px;font-size:13px;background:${decision.acierto ? '#dcfce7' : '#fee2e2'};color:${decision.acierto ? '#166534' : '#991b1b'};border:1px solid ${decision.acierto ? '#86efac' : '#fca5a5'};">
            <strong>${decision.acierto ? '✔ ¡Decisión correcta!' : '✖ Decisión incorrecta.'}</strong> ${motivoTexto}
          </div>
        `;
      }

      setTimeout(() => {
        esperandoSiguiente = false;
        indiceActual += 1;
        if (indiceActual < SOLICITUDES_BASE.length) {
          renderizarCaso();
        } else {
          void renderizarResumenFinal();
        }
      }, 1400);
    };

    overlay.querySelector('#btn-aprobar')?.addEventListener('click', () => manejarDecision(true));
    overlay.querySelector('#btn-rechazar')?.addEventListener('click', () => manejarDecision(false));
  };

  const renderizarResumenFinal = async (): Promise<void> => {
    const resumen = calcularResumenRonda(resultados);
    let estadoGuardado = 'Inicia sesión para acreditar estas monedas en tu cuenta.';

    if (opciones.tokenJwt) {
      estadoGuardado = 'Guardando recompensa en PostgreSQL...';
    }

    const pintarPantallaFinal = (mensajeDb: string): void => {
      overlay.innerHTML = `
        <div style="background:#f8fafc;color:#0f172a;border-radius:16px;max-width:520px;width:100%;padding:28px;text-align:center;border:3px solid #003366;box-shadow:0 24px 60px rgba(0,0,0,0.45);">
          <h2 style="margin:0 0 8px;color:#003366;">🏁 Turno en Biblioteca Finalizado</h2>
          <p style="margin:0 0 18px;color:#475569;font-size:14px;">¡Gracias por mantener el orden justo en las salas de estudio UCAB!</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;">
            <div style="background:#eff6ff;padding:12px;border-radius:10px;">
              <div style="font-size:12px;color:#1e40af;">Aciertos</div>
              <div style="font-size:24px;font-weight:800;">${resumen.aciertos} / ${resumen.totalCasos}</div>
            </div>
            <div style="background:#fef9c3;padding:12px;border-radius:10px;">
              <div style="font-size:12px;color:#854d0e;">Monedas Ganadas</div>
              <div style="font-size:24px;font-weight:800;">🪙 +${resumen.monedasGanadas}</div>
            </div>
          </div>
          <p style="font-size:13px;color:#334155;margin-bottom:20px;">Precisión: <strong>${resumen.precisionPorcentaje}%</strong> · Puntaje: <strong>${resumen.puntajeTotal} pts</strong></p>
          <p style="font-size:12px;background:#e2e8f0;padding:8px 12px;border-radius:8px;margin-bottom:20px;">${mensajeDb}</p>
          <button id="btn-salir-final" style="background:#003366;color:#fff;border:none;padding:12px 26px;border-radius:10px;font-weight:700;cursor:pointer;">
            Volver a la Biblioteca
          </button>
        </div>
      `;

      overlay.querySelector('#btn-salir-final')?.addEventListener('click', () => {
        overlay.remove();
        opciones.onFinalizar?.(resumen);
        opciones.onCerrar?.();
      });
    };

    pintarPantallaFinal(estadoGuardado);

    if (opciones.tokenJwt) {
      try {
        const resp = await fetch(`${opciones.apiUrl}/api/inventario/recompensa`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${opciones.tokenJwt}`,
          },
          body: JSON.stringify({
            salaId: SALAS_ACTIVAS.BIBLIOTECA_P2,
            minijuegoCodigo: 'biblioteca-salas',
            puntaje: resumen.puntajeTotal,
            monedasGanadas: resumen.monedasGanadas,
          }),
        });

        const data = (await resp.json()) as {
          exito: boolean;
          datos?: { monedasTotales: number };
          mensaje?: string;
        };

        if (resp.ok && data.exito && data.datos) {
          pintarPantallaFinal(
            `✅ Recompensa acreditada en tu cuenta. Saldo actual: 🪙 ${data.datos.monedasTotales} monedas.`
          );
        } else {
          pintarPantallaFinal(`⚠️ No se pudo acreditar: ${data.mensaje ?? 'Error desconocido'}`);
        }
      } catch {
        pintarPantallaFinal('⚠️ No se pudo conectar con el servidor para guardar las monedas.');
      }
    }
  };

  document.body.appendChild(overlay);
  renderizarCaso();
}

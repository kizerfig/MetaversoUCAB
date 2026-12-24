import { SALAS_ACTIVAS } from '../../../../compartido/constantes/salas';
import { busEventos } from '../../red/BusEventos';
import { SOLICITUDES_BASE, SolicitudSala } from './datosSolicitudes';
import {
  calcularResumenRonda,
  evaluarDecisionJugador,
  ResultadoDecision,
  ResumenRonda,
} from './logicaFuncional';
import { renderizarRetratoSvg } from './retratosEstudiantes';

export interface OpcionesMinijuegoSalas {
  readonly apiUrl: string;
  readonly tokenJwt?: string | null;
  readonly onFinalizar?: (resumen: ResumenRonda) => void;
  readonly onCerrar?: () => void;
}

function inyectarEstilosMinijuego(): void {
  if (document.getElementById('estilos-control-salas-ucab')) return;
  const style = document.createElement('style');
  style.id = 'estilos-control-salas-ucab';
  style.textContent = `
    @keyframes selloGolpe {
      0% { transform: scale(2.4) rotate(-18deg); opacity: 0; }
      70% { transform: scale(0.95) rotate(-10deg); opacity: 1; }
      100% { transform: scale(1) rotate(-12deg); opacity: 0.94; }
    }
    .sello-animado {
      animation: selloGolpe 0.28s cubic-bezier(0.22, 1, 0.36, 1) forwards;
    }
    .btn-sello {
      transition: transform 0.12s ease, box-shadow 0.12s ease;
    }
    .btn-sello:hover {
      transform: translateY(-2px);
      box-shadow: 0 8px 18px rgba(0,0,0,0.28);
    }
    .btn-sello:active {
      transform: translateY(1px);
    }
  `;
  document.head.appendChild(style);
}

/**
 * Minijuego estilo "Papers, Please" del mostrador de salas de Biblioteca (Piso 2).
 */
export function abrirMinijuegoControlSalas(opciones: OpcionesMinijuegoSalas): void {
  inyectarEstilosMinijuego();

  const existente = document.getElementById('modal-control-salas-ucab');
  if (existente) existente.remove();

  const overlay = document.createElement('div');
  overlay.id = 'modal-control-salas-ucab';
  overlay.setAttribute('data-modal-activo', 'true');
  overlay.style.cssText =
    'position:fixed;inset:0;background:rgba(7,14,26,0.86);backdrop-filter:blur(4px);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:system-ui,-apple-system,sans-serif;padding:16px;';

  let indiceActual = 0;
  let resultados: readonly ResultadoDecision[] = [];
  let esperandoSiguiente = false;

  const renderizarCaso = (): void => {
    const solicitud: SolicitudSala = SOLICITUDES_BASE[indiceActual];
    const esCedula = solicitud.documento.tipo === 'cedula-identidad';
    const aciertosActuales = resultados.filter((r) => r.acierto).length;

    const svgEstudiante = renderizarRetratoSvg(solicitud.retratoSolicitante, 102, '#bae6fd');
    const svgFotoDoc = renderizarRetratoSvg(
      solicitud.documento.retratoDocumento,
      74,
      esCedula ? '#fde68a' : '#dbeafe'
    );

    overlay.innerHTML = `
      <div style="background:#1e293b;color:#f8fafc;border-radius:18px;max-width:920px;width:100%;overflow:hidden;box-shadow:0 28px 70px rgba(0,0,0,0.6);border:3px solid #eab308;">
        <!-- Barra superior -->
        <div style="background:linear-gradient(90deg,#002b5c,#004080);padding:14px 22px;display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #eab308;">
          <div>
            <h2 style="margin:0;font-size:19px;font-weight:800;letter-spacing:0.01em;">🪪 ¡Carnet, Por Favor! — Mostrador Biblioteca Piso 2</h2>
            <p style="margin:3px 0 0;font-size:12px;color:#cbd5e1;">ODS 4 & 16 · Inspecciona al estudiante, la planilla y su documento</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span style="background:rgba(255,255,255,0.14);color:#fde047;font-weight:700;padding:4px 10px;border-radius:999px;font-size:12px;">
              ✔ ${aciertosActuales} aciertos
            </span>
            <span style="background:#eab308;color:#0f172a;font-weight:800;padding:4px 12px;border-radius:999px;font-size:12px;">
              Turno ${indiceActual + 1} / ${SOLICITUDES_BASE.length}
            </span>
            <button id="btn-cerrar-salas" style="background:rgba(255,255,255,0.12);border:1px solid #94a3b8;color:#fff;border-radius:8px;padding:4px 10px;cursor:pointer;font-weight:700;">✕</button>
          </div>
        </div>

        <!-- Ventanilla del mostrador con el estudiante -->
        <div style="background:linear-gradient(180deg,#334155 0%,#1e293b 100%);padding:16px 22px;display:flex;align-items:center;gap:18px;border-bottom:4px solid #78350f;">
          <div style="background:#0f172a;padding:6px;border-radius:14px;border:2px solid #64748b;box-shadow:inset 0 0 12px rgba(0,0,0,0.6);">
            ${svgEstudiante}
          </div>
          <div style="flex:1;">
            <div style="font-size:11px;text-transform:uppercase;letter-spacing:0.08em;color:#fde047;font-weight:700;margin-bottom:6px;">
              Estudiante en ventanilla
            </div>
            <div style="background:#ffffff;color:#0f172a;padding:12px 16px;border-radius:14px 14px 14px 4px;font-size:14px;line-height:1.4;box-shadow:0 6px 16px rgba(0,0,0,0.25);">
              "${solicitud.dialogo}"
            </div>
          </div>
        </div>

        <!-- Reglas rápidas pegadas al escritorio -->
        <div style="background:#0f172a;padding:8px 22px;font-size:11.5px;color:#e2e8f0;display:flex;flex-wrap:wrap;gap:12px;justify-content:center;border-bottom:1px solid #334155;">
          <span style="color:#facc15;font-weight:800;">📌 REGLAS:</span>
          <span>✔ Solo <strong>Carnet UCAB</strong></span>
          <span>✔ Vigencia <strong>2026-2027</strong></span>
          <span>✔ Foto y nombre coinciden</span>
          <span>✔ Grupo de <strong>2 a 6</strong> personas</span>
          <span>✔ Sello <strong>UCAB Guayana</strong></span>
        </div>

        <!-- Superficie del escritorio (madera) con planilla y documento -->
        <div style="position:relative;background:radial-gradient(circle at top,#92400e,#78350f);padding:18px 22px;display:grid;grid-template-columns:1fr 1fr;gap:18px;">
          <!-- Contenedor del sello animado -->
          <div id="capa-sello" style="pointer-events:none;position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:20;"></div>

          <!-- Planilla de solicitud -->
          <div style="background:#fefce8;color:#1e293b;border-radius:10px;padding:16px;box-shadow:0 10px 24px rgba(0,0,0,0.35);border-top:8px solid #003366;">
            <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px dashed #94a3b8;padding-bottom:6px;margin-bottom:10px;">
              <span style="font-size:11px;font-weight:800;letter-spacing:0.06em;color:#003366;text-transform:uppercase;">📋 Planilla de Sala de Estudio</span>
              <span style="font-size:11px;color:#64748b;">Piso 2</span>
            </div>
            <p style="margin:5px 0;font-size:13.5px;"><strong>Solicitante:</strong> ${solicitud.solicitante}</p>
            <p style="margin:5px 0;font-size:13.5px;"><strong>Carrera:</strong> ${solicitud.carrera}</p>
            <p style="margin:5px 0;font-size:13.5px;"><strong>Sala pedida:</strong> ${solicitud.salaSolicitada}</p>
            <p style="margin:5px 0;font-size:13.5px;"><strong>Grupo:</strong> ${solicitud.cantidadEstudiantes} estudiante(s)</p>
            <p style="margin:5px 0;font-size:13px;color:#475569;"><strong>Motivo:</strong> ${solicitud.motivo}</p>
          </div>

          <!-- Documento entregado (Carnet UCAB o Cédula) -->
          <div style="background:${esCedula ? 'linear-gradient(135deg,#fef3c7,#fde68a)' : 'linear-gradient(135deg,#ffffff,#e0f2fe)'};color:#0f172a;border-radius:12px;padding:15px;box-shadow:0 10px 24px rgba(0,0,0,0.35);border:2px solid ${esCedula ? '#b45309' : '#003366'};">
            <div style="display:flex;justify-content:space-between;align-items:center;background:${esCedula ? '#92400e' : '#003366'};color:#fff;padding:6px 10px;border-radius:8px;margin-bottom:12px;">
              <span style="font-size:11px;font-weight:800;letter-spacing:0.05em;">
                ${esCedula ? '🇻🇪 CÉDULA DE IDENTIDAD' : '🎓 CARNET ESTUDIANTIL'}
              </span>
              <span style="font-size:11px;color:#fde047;font-weight:700;">${solicitud.documento.institucion}</span>
            </div>
            <div style="display:flex;gap:12px;align-items:center;">
              <div style="border:2px solid ${esCedula ? '#b45309' : '#1d4ed8'};border-radius:10px;overflow:hidden;flex-shrink:0;">
                ${svgFotoDoc}
              </div>
              <div style="font-size:13px;line-height:1.45;">
                <div style="font-weight:800;font-size:14px;color:#0f172a;">${solicitud.documento.nombreEnDocumento}</div>
                <div><strong>Exp / ID:</strong> ${solicitud.documento.expediente}</div>
                <div><strong>Vigencia:</strong> <span style="font-weight:700;">${solicitud.documento.vigencia}</span></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Feedback + Botones de Sello -->
        <div style="background:#0f172a;padding:14px 22px 18px;">
          <div id="zona-feedback" style="min-height:42px;margin-bottom:10px;"></div>
          <div style="display:flex;justify-content:center;gap:18px;">
            <button id="btn-aprobar" class="btn-sello" style="background:#16a34a;color:#fff;border:2px solid #86efac;padding:11px 30px;border-radius:10px;font-size:15px;font-weight:800;cursor:pointer;">
              ✅ APROBAR SALA
            </button>
            <button id="btn-rechazar" class="btn-sello" style="background:#dc2626;color:#fff;border:2px solid #fca5a5;padding:11px 30px;border-radius:10px;font-size:15px;font-weight:800;cursor:pointer;">
              ❌ RECHAZAR
            </button>
          </div>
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
      resultados = [...resultados, decision];

      const capaSello = overlay.querySelector('#capa-sello');
      if (capaSello) {
        capaSello.innerHTML = `
          <div class="sello-animado" style="border:6px solid ${aprobo ? '#16a34a' : '#dc2626'};color:${aprobo ? '#16a34a' : '#dc2626'};background:rgba(255,255,255,0.92);padding:10px 28px;border-radius:12px;font-size:34px;font-weight:900;letter-spacing:0.12em;box-shadow:0 10px 30px rgba(0,0,0,0.4);">
            ${aprobo ? 'APROBADO' : 'RECHAZADO'}
          </div>
        `;
      }

      const zonaFeedback = overlay.querySelector('#zona-feedback');
      if (zonaFeedback) {
        const motivoTexto =
          decision.erroresDetectados.length > 0
            ? decision.erroresDetectados.join(' · ')
            : 'Todos los requisitos del Carnet UCAB están en regla.';

        zonaFeedback.innerHTML = `
          <div style="padding:9px 14px;border-radius:10px;font-size:13px;background:${decision.acierto ? '#14532d' : '#7f1d1d'};color:#f8fafc;border:1px solid ${decision.acierto ? '#4ade80' : '#f87171'};">
            <strong>${decision.acierto ? '✔ ¡Excelente ojo!' : '✖ Error de auditoría:'}</strong> ${motivoTexto}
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
      }, 1550);
    };

    overlay.querySelector('#btn-aprobar')?.addEventListener('click', () => manejarDecision(true));
    overlay.querySelector('#btn-rechazar')?.addEventListener('click', () => manejarDecision(false));
  };

  const renderizarResumenFinal = async (): Promise<void> => {
    const resumen = calcularResumenRonda(resultados);
    const estadoInicial = opciones.tokenJwt
      ? 'Guardando recompensa en PostgreSQL...'
      : 'Modo prueba local (inicia sesión para guardar las monedas en Neon).';

    const pintarPantallaFinal = (mensajeDb: string): void => {
      overlay.innerHTML = `
        <div style="background:#0f172a;color:#f8fafc;border-radius:18px;max-width:520px;width:100%;padding:28px;text-align:center;border:3px solid #eab308;box-shadow:0 28px 70px rgba(0,0,0,0.6);">
          <h2 style="margin:0 0 8px;color:#fde047;font-size:22px;">🏁 Turno en Biblioteca Finalizado</h2>
          <p style="margin:0 0 18px;color:#cbd5e1;font-size:14px;">¡Gracias por cuidar el acceso justo a las salas de estudio UCAB!</p>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-bottom:18px;">
            <div style="background:#1e293b;padding:14px;border-radius:12px;border:1px solid #334155;">
              <div style="font-size:12px;color:#93c5fd;">Aciertos</div>
              <div style="font-size:26px;font-weight:800;">${resumen.aciertos} / ${resumen.totalCasos}</div>
            </div>
            <div style="background:#1e293b;padding:14px;border-radius:12px;border:1px solid #854d0e;">
              <div style="font-size:12px;color:#fde047;">Monedas Ganadas</div>
              <div style="font-size:26px;font-weight:800;color:#facc15;">🪙 +${resumen.monedasGanadas}</div>
            </div>
          </div>
          <p style="font-size:13px;color:#cbd5e1;margin-bottom:16px;">Precisión: <strong>${resumen.precisionPorcentaje}%</strong> · Puntaje: <strong>${resumen.puntajeTotal} pts</strong></p>
          <p style="font-size:12px;background:#1e293b;color:#e2e8f0;padding:10px 14px;border-radius:8px;margin-bottom:20px;border:1px solid #334155;">${mensajeDb}</p>
          <button id="btn-salir-final" class="btn-sello" style="background:#eab308;color:#0f172a;border:none;padding:12px 28px;border-radius:10px;font-weight:800;font-size:15px;cursor:pointer;">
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

    pintarPantallaFinal(estadoInicial);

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
          busEventos.emitir('monedas:actualizadas', data.datos.monedasTotales);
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

import { SALAS_ACTIVAS } from '../../../../compartido/constantes/salas';
import { busEventos } from '../../red/BusEventos';
import { FECHA_TURNO_ACTUAL, SOLICITUDES_BASE, SolicitudSala } from './datosSolicitudes';
import {
  calcularResumenRonda,
  CampoInspeccionable,
  evaluarDecisionJugador,
  ResultadoDecision,
  ResumenRonda,
  verificarDiscrepanciaCampos,
} from './logicaFuncional';
import { audioPixel } from './motorAudioPixel';
import {
  generarFotoDocumentoPixelUrl,
  generarRombosUcabSvg,
  renderizarCabinaBibliotecaPixel,
  renderizarFilaSuperiorPixel,
} from './retratosEstudiantes';

export interface OpcionesMinijuegoSalas {
  readonly apiUrl: string;
  readonly tokenJwt?: string | null;
  readonly onFinalizar?: (resumen: ResumenRonda) => void;
  readonly onCerrar?: () => void;
}

function inyectarEstilosNítidos(): void {
  if (!document.getElementById('fuente-limpia-ucab')) {
    const link = document.createElement('link');
    link.id = 'fuente-limpia-ucab';
    link.rel = 'stylesheet';
    link.href =
      'https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@500;700;800&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap';
    document.head.appendChild(link);
  }

  let style = document.getElementById('estilos-control-salas-ucab') as HTMLStyleElement | null;
  if (!style) {
    style = document.createElement('style');
    style.id = 'estilos-control-salas-ucab';
    document.head.appendChild(style);
  }

  style.textContent = `
    #modal-control-salas-ucab, #modal-control-salas-ucab * {
      box-sizing: border-box;
      user-select: none;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    .fuente-ui-titulo {
      font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
      font-weight: 800;
      letter-spacing: 0.02em;
    }
    .fuente-ui-texto {
      font-family: 'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif;
      font-size: 13px;
      line-height: 1.35;
    }
    .fuente-mono-doc {
      font-family: 'JetBrains Mono', 'Consolas', monospace;
    }
    .canvas-pixel {
      image-rendering: -moz-crisp-edges;
      image-rendering: -webkit-crisp-edges;
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .borde-gabinete {
      border: 3px solid #181412;
      box-shadow: inset -2px -2px 0 rgba(0,0,0,0.32), inset 2px 2px 0 rgba(255,255,255,0.08), 0 16px 36px rgba(0,0,0,0.55);
    }
    .sombra-documento {
      border: 2px solid #1e293b;
      box-shadow: 0 8px 20px rgba(0,0,0,0.45);
    }
    .doc-arrastrable {
      position: absolute;
      cursor: grab;
    }
    .doc-arrastrable:active {
      cursor: grabbing;
    }
    .modo-inspeccion-activo [data-inspeccion] {
      outline: 2px dashed #f97316;
      outline-offset: 2px;
      cursor: crosshair !important;
      background-color: rgba(249, 115, 22, 0.14);
      border-radius: 3px;
    }
    .modo-inspeccion-activo [data-inspeccion]:hover {
      outline: 2px solid #fde047;
      background-color: rgba(250, 204, 21, 0.28);
    }
    [data-inspeccion].campo-seleccionado {
      outline: 3px solid #ef4444 !important;
      background-color: rgba(239, 68, 68, 0.28) !important;
    }
    @keyframes parpadeoAltavoz {
      0%, 100% { background: #15803d; color: #fef08a; border-color: #4ade80; }
      50% { background: #22c55e; color: #052e16; border-color: #fde047; }
    }
    .altavoz-listo {
      animation: parpadeoAltavoz 0.9s infinite;
    }
    @keyframes golpeEmbolo {
      0% { transform: translateY(0); }
      45% { transform: translateY(15px); }
      100% { transform: translateY(0); }
    }
    .embolo-golpeando {
      animation: golpeEmbolo 0.22s ease-out;
    }
    @keyframes sacudidaMesa {
      0%, 100% { transform: translate(0, 0); }
      25% { transform: translate(-3px, 3px); }
      50% { transform: translate(3px, -2px); }
      75% { transform: translate(-2px, 1px); }
    }
    .sacudida-sello {
      animation: sacudidaMesa 0.18s linear;
    }
    @keyframes deslizarBoleta {
      0% { transform: translateY(26px); opacity: 0; }
      100% { transform: translateY(0); opacity: 1; }
    }
    .boleta-impresa {
      animation: deslizarBoleta 0.32s ease-out forwards;
    }
  `;
}

export function abrirMinijuegoControlSalas(opciones: OpcionesMinijuegoSalas): void {
  inyectarEstilosNítidos();

  document.getElementById('modal-control-salas-ucab')?.remove();

  const overlay = document.createElement('div');
  overlay.id = 'modal-control-salas-ucab';
  overlay.setAttribute('data-modal-activo', 'true');
  overlay.style.cssText =
    'position:fixed;inset:0;background:rgba(8,10,14,0.9);display:flex;align-items:center;justify-content:center;z-index:9999;padding:10px;';

  let indiceCaso = -1;
  let resultados: readonly ResultadoDecision[] = [];
  let zMaximo = 30;
  let barraSellosAbierta = true;
  let pestanaReglamento: 'reglas' | 'sellos' = 'reglas';

  let estudianteEnCabina = false;
  let progresoEntrada = 0;
  let persianaAbierta = 0;
  let estudianteHablando = false;
  let estudianteNervioso = false;
  let decisionEstampada: 'aprobado' | 'rechazado' | null = null;
  let discrepanciaDetectadaTurno = false;
  let entregandoTurno = false;

  let modoInspeccion = false;
  let primerCampoSeleccionado: { campo: CampoInspeccionable; el: HTMLElement } | null = null;

  let animFrameId = 0;
  let tick = 0;

  overlay.innerHTML = `
    <div id="gabinete-papers" class="borde-gabinete" style="width:1050px;max-width:98vw;height:656px;max-height:95vh;background:#161311;display:flex;flex-direction:column;overflow:hidden;position:relative;border-radius:10px;">
      
      <!-- 1. FRANJA SUPERIOR PANORÁMICA (Chibis Pokémon en Biblioteca UCAB) -->
      <div style="height:140px;position:relative;border-bottom:4px solid #0c0a09;background:#1c1917;flex-shrink:0;">
        <canvas id="canvas-fila-ucab" class="canvas-pixel" style="width:100%;height:100%;display:block;"></canvas>
        
        <div style="position:absolute;top:8px;left:10px;right:10px;display:flex;justify-content:space-between;align-items:center;pointer-events:none;">
          <div class="fuente-ui-titulo" style="background:rgba(15,23,42,0.92);color:#fde047;border:2px solid #eab308;border-radius:8px;padding:5px 12px;font-size:12.5px;pointer-events:auto;display:flex;align-items:center;gap:8px;">
            ${generarRombosUcabSvg(true, 0.85)}
            <span>BIBLIOTECA UCAB GUAYANA · CONTROL DE SALAS</span>
          </div>
          <div style="display:flex;gap:8px;align-items:center;pointer-events:auto;">
            <span id="hud-reloj-turno" class="fuente-ui-titulo fuente-mono-doc" style="background:#0f172a;color:#86efac;border:2px solid #334155;border-radius:7px;padding:5px 10px;font-size:12px;">
              08:00 · Caso 0/${SOLICITUDES_BASE.length}
            </span>
            <span id="hud-aciertos-turno" class="fuente-ui-titulo" style="background:#0f172a;color:#fde047;border:2px solid #334155;border-radius:7px;padding:5px 10px;font-size:12px;">
              Aciertos: 0
            </span>
            <button id="btn-audio-pixel" class="fuente-ui-titulo" style="background:#1e293b;color:#f8fafc;border:2px solid #475569;border-radius:7px;padding:5px 10px;font-size:12px;cursor:pointer;">
              ${audioPixel.silenciado ? '🔇 Mudo' : '🔊 SFX'}
            </button>
            <button id="btn-salir-papers" class="fuente-ui-titulo" style="background:#991b1b;color:#fef2f2;border:2px solid #f87171;border-radius:7px;padding:5px 11px;font-size:12px;cursor:pointer;">
              ✕
            </button>
          </div>
        </div>
      </div>

      <!-- 2. MITAD INFERIOR: CABINA (Izquierda) + MESA DE MADERA CLÁSICA (Derecha) -->
      <div style="flex:1;display:grid;grid-template-columns:342px 1fr;min-height:0;position:relative;">
        
        <!-- COLUMNA IZQUIERDA: CABINA Y MOSTRADOR DE MADERA -->
        <div style="background:#261f1d;border-right:4px solid #0c0a09;display:flex;flex-direction:column;position:relative;">
          
          <div id="ventana-cabina" style="position:relative;height:300px;background:#1c1917;border-bottom:4px solid #14110f;overflow:hidden;">
            <canvas id="canvas-cabina-ucab" class="canvas-pixel" style="width:100%;height:100%;display:block;"></canvas>
            
            <div id="hotspot-rostro" data-inspeccion="cabina-rostro" title="Rostro del estudiante en cabina" style="display:none;position:absolute;left:98px;top:70px;width:142px;height:155px;z-index:8;"></div>

            <!-- Globo de diálogo nítido y limpio -->
            <div id="globo-dialogo" class="fuente-ui-texto" style="display:none;position:absolute;left:10px;right:10px;top:10px;background:#ffffff;color:#0f172a;font-weight:600;border:2.5px solid #0f172a;border-radius:10px;padding:8px 12px;z-index:12;box-shadow:0 6px 16px rgba(0,0,0,0.38);"></div>
          </div>

          <!-- Consola de Cabina -->
          <div style="flex:1;background:#2f241f;padding:10px 12px;display:flex;flex-direction:column;justify-content:space-between;gap:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
              <button id="btn-llamar-siguiente" class="fuente-ui-titulo altavoz-listo" style="flex:1;padding:10px 10px;border:2.5px solid #4ade80;border-radius:8px;font-size:12px;cursor:pointer;text-align:center;">
                📢 LLAMAR SIGUIENTE
              </button>

              <div data-inspeccion="cabina-reloj" class="fuente-mono-doc" style="background:#141210;color:#fca5a5;border:2px solid #57534e;border-radius:7px;padding:6px 10px;font-size:11px;font-weight:700;text-align:center;">
                FECHA<br/>${FECHA_TURNO_ACTUAL}
              </div>
            </div>

            <button id="btn-interrogar" class="fuente-ui-titulo" style="display:none;background:#c2410c;color:#fff7ed;border:2px solid #fdba74;border-radius:8px;padding:8px;font-size:11.5px;cursor:pointer;">
              🎙️ INTERROGAR DISCREPANCIA
            </button>

            <div id="bandeja-entrega" style="flex:1;min-height:64px;background:#1c1613;border:2.5px dashed #78716c;border-radius:8px;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:6px;text-align:center;transition:background 0.15s,border-color 0.15s;">
              <div id="texto-bandeja" class="fuente-ui-texto" style="font-size:11.5px;font-weight:700;color:#d6d3d1;">
                Cabina en espera · Pulsa 📢 Llamar Siguiente
              </div>
              <button id="btn-entregar-rapido" class="fuente-ui-titulo" style="display:none;margin-top:6px;background:#eab308;color:#0f172a;border:2px solid #fef08a;border-radius:6px;padding:5px 12px;font-size:11px;cursor:pointer;">
                ⬅ Entregar al Estudiante
              </button>
            </div>
          </div>
        </div>

        <!-- COLUMNA DERECHA: MESA DE MADERA CAOBA CLÁSICA (El fondo original que te gustó) -->
        <div id="mesa-inspeccion" style="position:relative;background:radial-gradient(circle at 45% 45%,#3d261c 0%,#271710 85%);overflow:hidden;">
          
          <div class="fuente-ui-titulo" style="position:absolute;bottom:12px;left:16px;color:rgba(255,255,255,0.14);font-size:11px;pointer-events:none;">
            MESA DE INSPECCIÓN · ARRASTRA LOS DOCUMENTOS
          </div>

          <svg id="svg-escaner" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;z-index:180;"></svg>

          <div id="banner-escaner" class="fuente-ui-texto" style="display:none;position:absolute;top:12px;left:14px;z-index:190;background:#0f172a;color:#fde047;border:2.5px solid #f97316;border-radius:8px;padding:8px 14px;font-size:12px;font-weight:700;max-width:370px;box-shadow:0 8px 20px rgba(0,0,0,0.5);"></div>

          <!-- LIBRO DE REGLAMENTO BIBLIOTECA UCAB -->
          <div id="doc-reglamento" class="doc-arrastrable sombra-documento" style="left:16px;top:186px;width:262px;background:#f5f0dc;color:#1c1917;z-index:20;border-radius:8px;overflow:hidden;">
            <div style="background:#0c2340;color:#fef08a;padding:7px 10px;display:flex;justify-content:space-between;align-items:center;">
              <span class="fuente-ui-titulo" style="font-size:11.5px;">📘 Reglamento UCAB</span>
              <div style="display:flex;gap:5px;">
                <button data-tab-regla="reglas" class="fuente-ui-titulo" style="background:#eab308;color:#0f172a;border:none;border-radius:4px;font-size:10px;padding:3px 7px;cursor:pointer;">Reglas</button>
                <button data-tab-regla="sellos" class="fuente-ui-titulo" style="background:#cbd5e1;color:#0f172a;border:none;border-radius:4px;font-size:10px;padding:3px 7px;cursor:pointer;">Carnet</button>
              </div>
            </div>
            <div style="height:4px;display:grid;grid-template-columns:1fr 1fr 1fr;">
              <div style="background:#eab308;"></div>
              <div style="background:#0284c7;"></div>
              <div style="background:#15803d;"></div>
            </div>
            <div id="cuerpo-reglamento" class="fuente-ui-texto" style="padding:10px 12px;"></div>
          </div>

          <!-- Contenedor dinámico para Planilla, Carnet UCAB, Cédula Venezolana y Boletas -->
          <div id="capa-documentos-turno" style="position:absolute;inset:0;pointer-events:none;"></div>

          <!-- BARRA MECÁNICA DE SELLOS -->
          <div id="barra-sellos" style="position:absolute;top:14px;right:0;z-index:160;display:flex;align-items:stretch;transition:transform 0.22s cubic-bezier(0.22,1,0.36,1);">
            <button id="btn-toggle-sellos" class="fuente-ui-titulo" title="Abrir/Cerrar Sellos (Tab)" style="background:#3f3f46;color:#fde047;border:2px solid #18181b;border-right:none;border-radius:8px 0 0 8px;width:28px;padding:6px 2px;font-size:10.5px;cursor:pointer;writing-mode:vertical-rl;text-orientation:mixed;">
              SELLOS
            </button>

            <div style="background:#27272a;border:2.5px solid #18181b;padding:9px 12px 10px;display:flex;flex-direction:column;align-items:center;gap:6px;width:274px;box-shadow:0 10px 24px rgba(0,0,0,0.5);">
              <div style="display:flex;gap:12px;width:100%;justify-content:center;">
                <button id="btn-sello-rechazar" class="fuente-ui-titulo" style="flex:1;background:#7f1d1d;color:#fecaca;border:2.5px solid #18181b;border-radius:6px;padding:10px 6px 8px;cursor:pointer;box-shadow:inset 0 3px 0 #991b1b, 0 4px 0 #09090b;">
                  <div style="width:24px;height:10px;background:#3f3f46;margin:0 auto 5px;border:2px solid #09090b;border-radius:2px;"></div>
                  <div style="background:#991b1b;padding:4px 2px;border:1px solid #f87171;border-radius:3px;font-size:11.5px;">DENEGADO</div>
                </button>

                <button id="btn-sello-aprobar" class="fuente-ui-titulo" style="flex:1;background:#14532d;color:#bbf7d0;border:2.5px solid #18181b;border-radius:6px;padding:10px 6px 8px;cursor:pointer;box-shadow:inset 0 3px 0 #166534, 0 4px 0 #09090b;">
                  <div style="width:24px;height:10px;background:#3f3f46;margin:0 auto 5px;border:2px solid #09090b;border-radius:2px;"></div>
                  <div style="background:#166534;padding:4px 2px;border:1px solid #4ade80;border-radius:3px;font-size:11.5px;">APROBADO</div>
                </button>
              </div>
              <div class="fuente-ui-titulo" style="font-size:9.5px;color:#a1a1aa;">
                Alinea la planilla debajo del sello
              </div>
            </div>
          </div>

          <!-- BOTÓN ROJO [!] ESCÁNER DE DISCREPANCIAS -->
          <button id="btn-modo-inspeccion" class="fuente-ui-titulo" title="Modo Inspección (I)" style="position:absolute;right:14px;bottom:14px;z-index:175;background:#991b1b;color:#fef08a;border:2.5px solid #fca5a5;border-radius:8px;padding:10px 16px;font-size:12.5px;cursor:pointer;box-shadow:0 6px 16px rgba(0,0,0,0.45);">
            [!] INSPECCIONAR
          </button>

        </div>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  const gabinete = overlay.querySelector('#gabinete-papers') as HTMLDivElement;
  const canvasFila = overlay.querySelector('#canvas-fila-ucab') as HTMLCanvasElement;
  const canvasCabina = overlay.querySelector('#canvas-cabina-ucab') as HTMLCanvasElement;
  const hudReloj = overlay.querySelector('#hud-reloj-turno') as HTMLSpanElement;
  const hudAciertos = overlay.querySelector('#hud-aciertos-turno') as HTMLSpanElement;
  const btnAudio = overlay.querySelector('#btn-audio-pixel') as HTMLButtonElement;
  const hotspotRostro = overlay.querySelector('#hotspot-rostro') as HTMLDivElement;
  const globoDialogo = overlay.querySelector('#globo-dialogo') as HTMLDivElement;
  const btnSiguiente = overlay.querySelector('#btn-llamar-siguiente') as HTMLButtonElement;
  const btnInterrogar = overlay.querySelector('#btn-interrogar') as HTMLButtonElement;
  const bandejaEntrega = overlay.querySelector('#bandeja-entrega') as HTMLDivElement;
  const textoBandeja = overlay.querySelector('#texto-bandeja') as HTMLDivElement;
  const btnEntregarRapido = overlay.querySelector('#btn-entregar-rapido') as HTMLButtonElement;
  const mesaInspeccion = overlay.querySelector('#mesa-inspeccion') as HTMLDivElement;
  const docReglamento = overlay.querySelector('#doc-reglamento') as HTMLDivElement;
  const cuerpoReglamento = overlay.querySelector('#cuerpo-reglamento') as HTMLDivElement;
  const capaDocumentosTurno = overlay.querySelector('#capa-documentos-turno') as HTMLDivElement;
  const barraSellos = overlay.querySelector('#barra-sellos') as HTMLDivElement;
  const btnToggleSellos = overlay.querySelector('#btn-toggle-sellos') as HTMLButtonElement;
  const btnSelloRechazar = overlay.querySelector('#btn-sello-rechazar') as HTMLButtonElement;
  const btnSelloAprobar = overlay.querySelector('#btn-sello-aprobar') as HTMLButtonElement;
  const btnInspeccion = overlay.querySelector('#btn-modo-inspeccion') as HTMLButtonElement;
  const svgEscaner = overlay.querySelector('#svg-escaner') as SVGSVGElement;
  const bannerEscaner = overlay.querySelector('#banner-escaner') as HTMLDivElement;

  const pintarReglamento = (): void => {
    overlay.querySelectorAll<HTMLButtonElement>('[data-tab-regla]').forEach((b) => {
      const activa = b.dataset.tabRegla === pestanaReglamento;
      b.style.background = activa ? '#eab308' : '#cbd5e1';
    });

    if (pestanaReglamento === 'reglas') {
      cuerpoReglamento.innerHTML = `
        <div style="font-weight:800;color:#0c2340;border-bottom:1.5px solid #cbd5e1;margin-bottom:6px;padding-bottom:3px;font-size:12px;">
          PROTOCOLO SALAS PISO 2
        </div>
        <div data-inspeccion="regla-carnet" style="padding:3px 4px;margin-bottom:3px;">
          1. Solo <strong>Carnet UCAB</strong> (Cédula prohibida).
        </div>
        <div data-inspeccion="regla-vigencia" style="padding:3px 4px;margin-bottom:3px;">
          2. Vigencia obligatoria: <strong>Vence ≥ 2027</strong>.
        </div>
        <div data-inspeccion="regla-identidad" style="padding:3px 4px;margin-bottom:3px;">
          3. CI, Nombre y Foto deben coincidir.
        </div>
        <div data-inspeccion="regla-grupo" style="padding:3px 4px;">
          4. Cupo grupal: <strong>2 a 6 estudiantes</strong>.
        </div>
      `;
    } else {
      cuerpoReglamento.innerHTML = `
        <div style="font-weight:800;color:#0c2340;border-bottom:1.5px solid #cbd5e1;margin-bottom:6px;padding-bottom:3px;font-size:12px;">
          AUTENTICIDAD CARNET UCAB
        </div>
        <div data-inspeccion="regla-sello" style="padding:8px;background:#ffffff;border:1.5px solid #94a3b8;border-radius:6px;">
          <div style="display:flex;align-items:center;gap:6px;margin-bottom:5px;">
            <strong style="font-family:Georgia,serif;font-size:15px;">UCAB</strong>
            ${generarRombosUcabSvg(true, 0.95)}
          </div>
          <div style="font-size:12px;">• Rombos: <strong>Amarillo, Azul y Verde</strong></div>
          <div style="font-size:12px;">• Sede exacta: <strong>Estudiante - Guayana</strong></div>
        </div>
      `;
    }
  };
  pintarReglamento();

  overlay.querySelectorAll<HTMLButtonElement>('[data-tab-regla]').forEach((btn) => {
    btn.addEventListener('pointerdown', (e) => e.stopPropagation());
    btn.addEventListener('click', () => {
      pestanaReglamento = btn.dataset.tabRegla as 'reglas' | 'sellos';
      audioPixel.papelTomar();
      limpiarSeleccionInspeccion();
      pintarReglamento();
    });
  });

  const hacerArrastrable = (
    elemento: HTMLElement,
    opcionesDrag?: { puedeEntregarEnVentanilla?: boolean }
  ): void => {
    elemento.style.pointerEvents = 'auto';

    let arrastrando = false;
    let offsetX = 0;
    let offsetY = 0;

    elemento.addEventListener('pointerdown', (e: PointerEvent) => {
      const target = e.target as HTMLElement;
      if (modoInspeccion && target.closest('[data-inspeccion]')) return;
      if (target.tagName === 'BUTTON') return;

      arrastrando = true;
      zMaximo += 1;
      elemento.style.zIndex = String(zMaximo);
      audioPixel.papelTomar();

      const rectDoc = elemento.getBoundingClientRect();
      offsetX = e.clientX - rectDoc.left;
      offsetY = e.clientY - rectDoc.top;
      elemento.setPointerCapture(e.pointerId);
    });

    elemento.addEventListener('pointermove', (e: PointerEvent) => {
      if (!arrastrando) return;
      const rectMesa = mesaInspeccion.getBoundingClientRect();
      const nuevoX = e.clientX - rectMesa.left - offsetX;
      const nuevoY = e.clientY - rectMesa.top - offsetY;

      const minX = opcionesDrag?.puedeEntregarEnVentanilla ? -310 : 4;
      const maxX = rectMesa.width - elemento.offsetWidth - 4;
      const maxY = rectMesa.height - elemento.offsetHeight - 4;

      elemento.style.left = `${Math.max(minX, Math.min(maxX, nuevoX))}px`;
      elemento.style.top = `${Math.max(4, Math.min(maxY, nuevoY))}px`;

      if (opcionesDrag?.puedeEntregarEnVentanilla && decisionEstampada) {
        const sobreCabina = e.clientX < rectMesa.left;
        bandejaEntrega.style.borderColor = sobreCabina ? '#4ade80' : '#eab308';
        bandejaEntrega.style.background = sobreCabina ? '#14532d' : '#1c1613';
      }
    });

    elemento.addEventListener('pointerup', (e: PointerEvent) => {
      if (!arrastrando) return;
      arrastrando = false;
      audioPixel.papelSoltar();
      elemento.releasePointerCapture(e.pointerId);

      const rectMesa = mesaInspeccion.getBoundingClientRect();
      if (
        opcionesDrag?.puedeEntregarEnVentanilla &&
        decisionEstampada &&
        e.clientX < rectMesa.left
      ) {
        entregarDocumentosAlEstudiante();
      } else {
        if (Number.parseFloat(elemento.style.left) < 6) {
          elemento.style.left = '24px';
        }
        actualizarEstadoBandeja();
      }
    });
  };

  hacerArrastrable(docReglamento);

  const mostrarDialogo = (texto: string): void => {
    globoDialogo.textContent = `"${texto}"`;
    globoDialogo.style.display = 'block';
    estudianteHablando = true;
    window.setTimeout(() => {
      estudianteHablando = false;
    }, 1400);
  };

  const actualizarHudTurno = (): void => {
    const casoMostrado = Math.max(0, indiceCaso + 1);
    const hora = 8 + Math.max(0, indiceCaso);
    const horaStr = `${String(hora).padStart(2, '0')}:00`;
    const aciertos = resultados.filter((r) => r.acierto).length;
    hudReloj.textContent = `${horaStr} · Caso ${casoMostrado}/${SOLICITUDES_BASE.length}`;
    hudAciertos.textContent = `Aciertos: ${aciertos}`;
  };

  const actualizarEstadoBandeja = (): void => {
    if (!estudianteEnCabina) {
      bandejaEntrega.style.borderColor = '#57534e';
      bandejaEntrega.style.background = '#1c1613';
      textoBandeja.innerHTML = 'Cabina en espera · Pulsa 📢 Llamar Siguiente';
      btnEntregarRapido.style.display = 'none';
      return;
    }

    if (!decisionEstampada) {
      bandejaEntrega.style.borderColor = '#78716c';
      bandejaEntrega.style.background = '#1c1613';
      textoBandeja.innerHTML = '1. Revisa Planilla y Documento<br/>2. Estampa APROBADO o DENEGADO';
      btnEntregarRapido.style.display = 'none';
    } else {
      bandejaEntrega.style.borderColor = '#eab308';
      bandejaEntrega.style.background = '#292014';
      textoBandeja.innerHTML = `Planilla sellada (${decisionEstampada.toUpperCase()})<br/>Arrástrala aquí para devolver`;
      btnEntregarRapido.style.display = 'inline-block';
    }
  };

  // --- Construcción de Planilla + CARNET UCAB REAL + CÉDULA VENEZOLANA REAL ---
  const desplegarDocumentosEstudiante = (sol: SolicitudSala): void => {
    capaDocumentosTurno
      .querySelectorAll('[data-doc-turno="true"]')
      .forEach((n) => n.remove());

    const esCedula = sol.documento.tipo === 'cedula-identidad';
    const fotoUrl = generarFotoDocumentoPixelUrl(sol.documento.retratoDocumento, esCedula);

    // 1. PLANILLA DE RESERVA DE CUBÍCULO
    const elPlanilla = document.createElement('div');
    elPlanilla.id = 'doc-planilla-actual';
    elPlanilla.setAttribute('data-doc-turno', 'true');
    elPlanilla.className = 'doc-arrastrable sombra-documento';
    elPlanilla.style.cssText =
      'left:415px;top:155px;width:254px;background:#faf7ea;color:#0f172a;z-index:35;border-radius:8px;overflow:hidden;';

    elPlanilla.innerHTML = `
      <div style="background:#0c2340;color:#fde047;padding:6px 10px;display:flex;justify-content:space-between;align-items:center;">
        <span class="fuente-ui-titulo" style="font-size:11px;">PLANILLA DE SALA</span>
        <span class="fuente-mono-doc" style="font-size:11px;color:#93c5fd;font-weight:700;">${sol.planilla.numeroPlanilla}</span>
      </div>
      <div style="height:3px;display:grid;grid-template-columns:1fr 1fr 1fr;">
        <div style="background:#eab308;"></div>
        <div style="background:#0284c7;"></div>
        <div style="background:#15803d;"></div>
      </div>

      <div id="zona-tinta-planilla" style="position:relative;margin:9px 11px 7px;height:48px;border:2px dashed #94a3b8;border-radius:6px;background:#f1ecda;display:flex;align-items:center;justify-content:center;">
        <span class="fuente-ui-titulo" style="font-size:10px;color:#64748b;">SELLAR AQUÍ</span>
      </div>

      <div class="fuente-ui-texto" style="padding:4px 12px 11px;display:flex;flex-direction:column;gap:2px;">
        <div data-inspeccion="planilla-fecha" style="padding:1px 3px;">
          <strong>Fecha:</strong> <span class="fuente-mono-doc">${sol.planilla.fechaSolicitud}</span>
        </div>
        <div data-inspeccion="planilla-cedula" style="padding:1px 3px;">
          <strong>Cédula:</strong> <span class="fuente-mono-doc">${sol.planilla.cedulaDeclarada}</span>
        </div>
        <div data-inspeccion="planilla-nombre" style="padding:1px 3px;">
          <strong>Solicitante:</strong> ${sol.planilla.apellidosNombres}
        </div>
        <div style="padding:1px 3px;">
          <strong>Carrera:</strong> ${sol.planilla.carrera}
        </div>
        <div style="padding:1px 3px;">
          <strong>Espacio:</strong> ${sol.planilla.salaSolicitada}
        </div>
        <div data-inspeccion="planilla-grupo" style="padding:1px 3px;">
          <strong>Integrantes:</strong> ${sol.planilla.cantidadEstudiantes} estudiante(s)
        </div>
      </div>
    `;

    // 2. DOCUMENTO: CÉDULA DE IDENTIDAD VENEZOLANA REAL (igual a tu imagen) O CARNET UCAB REAL
    const elCarnet = document.createElement('div');
    elCarnet.id = 'doc-carnet-actual';
    elCarnet.setAttribute('data-doc-turno', 'true');
    elCarnet.className = 'doc-arrastrable sombra-documento';

    if (esCedula) {
      const partesNombre = sol.documento.apellidosNombres.split(',');
      const apellidosVe = (partesNombre[0] ?? sol.documento.apellidosNombres).trim().toUpperCase();
      const nombresVe = (partesNombre[1] ?? '').trim().toUpperCase();
      const numeroSolo = sol.documento.cedula.replace(/[^0-9]/g, '');
      const numeroFormateado =
        numeroSolo.length === 8
          ? `${numeroSolo.slice(0, 2)}.${numeroSolo.slice(2, 5)}.${numeroSolo.slice(5)}`
          : sol.documento.cedula;

      elCarnet.style.cssText =
        'left:42px;top:14px;width:338px;background:#f8fafc;color:#0f172a;z-index:36;border-radius:11px;overflow:hidden;padding:7px 9px 9px;';

      elCarnet.innerHTML = `
        <!-- Cápsula superior tricolor oficial de la Cédula Venezolana -->
        <div data-inspeccion="doc-tipo" style="border:2px solid #0f172a;border-radius:999px;overflow:hidden;margin-bottom:5px;">
          <div style="height:6px;background:#facc15;"></div>
          <div style="background:#1d4ed8;color:#ffffff;font-size:8.5px;font-weight:800;text-align:center;letter-spacing:0.12em;padding:1.5px 0;">
            REPUBLICA BOLIVARIANA DE VENEZUELA
          </div>
          <div style="height:6px;background:#dc2626;"></div>
          <div style="background:#ffffff;color:#0f172a;font-size:9px;font-weight:900;text-align:center;letter-spacing:0.24em;padding:1.5px 0;">
            CEDULA DE IDENTIDAD
          </div>
        </div>

        <!-- Cuerpo de la Cédula con Escudo amarillo tenue de fondo, Huella a la izquierda, Datos al centro y Foto a la derecha -->
        <div style="position:relative;display:grid;grid-template-columns:1fr 84px;gap:8px;align-items:end;padding-top:2px;">
          <!-- Marca de agua central amarilla estilo Escudo -->
          <div style="position:absolute;left:88px;top:14px;width:82px;height:96px;background:radial-gradient(circle,#fef08a 15%,rgba(253,224,71,0.18) 65%,transparent 75%);pointer-events:none;z-index:0;"></div>

          <div style="position:relative;z-index:1;">
            <!-- Fila V + Número y Serial MM683 -->
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:3px;">
              <div data-inspeccion="doc-cedula" class="fuente-mono-doc" style="font-weight:900;font-size:15px;margin-left:56px;">
                V &nbsp;${numeroFormateado}
              </div>
              <div style="text-align:right;line-height:1;">
                <div class="fuente-mono-doc" style="font-weight:800;font-size:10px;">MM683</div>
                <div style="font-size:7.5px;font-weight:700;">Director</div>
              </div>
            </div>

            <!-- Apellidos y Nombres -->
            <div style="font-size:10px;margin-bottom:2px;">
              <span style="font-size:7.5px;font-weight:700;color:#334155;margin-right:6px;">APELLIDOS</span>
              <strong data-inspeccion="doc-nombre" class="fuente-mono-doc" style="font-size:11.5px;">${apellidosVe}</strong>
            </div>
            <div style="font-size:10px;margin-bottom:6px;">
              <span style="font-size:7.5px;font-weight:700;color:#334155;margin-right:10px;">NOMBRES</span>
              <strong class="fuente-mono-doc" style="font-size:11.5px;">${nombresVe}</strong>
            </div>

            <!-- Fila inferior: Huella dactilar + Fechas + VENEZOLANO -->
            <div style="display:flex;align-items:flex-end;gap:10px;">
              <!-- Huella dactilar ovalada -->
              <div style="text-align:center;">
                <div style="font-size:6.5px;font-weight:700;margin-bottom:2px;">FIRMA TITULAR</div>
                <svg width="42" height="54" viewBox="0 0 42 54" xmlns="http://www.w3.org/2000/svg">
                  <ellipse cx="21" cy="27" rx="18" ry="24" fill="none" stroke="#1e293b" stroke-width="1.3"/>
                  <ellipse cx="21" cy="28" rx="14" ry="19" fill="none" stroke="#1e293b" stroke-width="1.2" stroke-dasharray="6,2"/>
                  <ellipse cx="21" cy="29" rx="10" ry="14" fill="none" stroke="#1e293b" stroke-width="1.2"/>
                  <ellipse cx="21" cy="30" rx="6" ry="9" fill="none" stroke="#1e293b" stroke-width="1.2"/>
                  <line x1="21" y1="24" x2="21" y2="36" stroke="#1e293b" stroke-width="1.2"/>
                </svg>
              </div>

              <!-- Fechas y Nacionalidad -->
              <div style="flex:1;line-height:1.15;">
                <div style="display:flex;gap:10px;margin-bottom:4px;">
                  <div>
                    <div class="fuente-mono-doc" style="font-weight:800;font-size:10.5px;">10-12-03</div>
                    <div style="font-size:6.5px;font-weight:700;">F. NACIMIENTO</div>
                  </div>
                  <div>
                    <div style="font-weight:800;font-size:10.5px;">SOLTERO</div>
                    <div style="font-size:6.5px;font-weight:700;">EDO CIVIL</div>
                  </div>
                </div>
                <div style="display:flex;gap:10px;margin-bottom:5px;">
                  <div>
                    <div class="fuente-mono-doc" style="font-weight:800;font-size:10.5px;">08-05-21</div>
                    <div style="font-size:6.5px;font-weight:700;">F. EXPEDICION</div>
                  </div>
                  <div data-inspeccion="doc-vigencia">
                    <div class="fuente-mono-doc" style="font-weight:800;font-size:10.5px;">05-${sol.documento.anioVencimiento}</div>
                    <div style="font-size:6.5px;font-weight:700;">F. VENCIMIENTO</div>
                  </div>
                </div>
                <div data-inspeccion="doc-sello" style="font-weight:900;font-size:13.5px;letter-spacing:0.06em;">
                  VENEZOLANO
                </div>
              </div>
            </div>
          </div>

          <!-- Foto derecha sobre fondo blanco -->
          <div data-inspeccion="doc-foto" style="background:#ffffff;border:1px solid #cbd5e1;padding:2px;position:relative;z-index:1;">
            <img src="${fotoUrl}" class="canvas-pixel" style="width:78px;height:86px;display:block;" />
          </div>
        </div>
      `;
    } else {
      // CARNET OFICIAL UCAB GUAYANA
      const c1 = sol.documento.rombosAutenticos ? '#eab308' : '#ef4444';
      const c2 = sol.documento.rombosAutenticos ? '#0284c7' : '#9333ea';
      const c3 = sol.documento.rombosAutenticos ? '#15803d' : '#f97316';

      elCarnet.style.cssText =
        'left:44px;top:16px;width:332px;background:#f8fafc;color:#0f172a;z-index:36;border-radius:11px;overflow:hidden;';

      elCarnet.innerHTML = `
        <div data-inspeccion="doc-tipo" style="position:relative;background:linear-gradient(115deg,#fef08a 0%,#ffffff 42%,#f8fafc 100%);padding:9px 12px 6px;display:flex;justify-content:space-between;align-items:center;">
          <div data-inspeccion="doc-sello" style="display:flex;align-items:center;gap:6px;">
            <span style="font-family:Georgia,serif;font-weight:900;font-size:20px;letter-spacing:0.02em;color:#1e293b;">UCAB</span>
            ${generarRombosUcabSvg(sol.documento.rombosAutenticos, 0.92)}
            <div style="line-height:1.05;">
              <div style="font-size:10px;font-weight:700;color:#334155;">Universidad Católica</div>
              <div style="font-size:6.5px;font-weight:700;letter-spacing:0.22em;color:#64748b;">ANDRÉS BELLO</div>
            </div>
          </div>

          <svg width="58" height="28" viewBox="0 0 58 28" xmlns="http://www.w3.org/2000/svg">
            <polygon points="9,2 16,7 16,21 9,26 2,21 2,7" fill="none" stroke="${c1}" stroke-width="1.7"/>
            <polygon points="29,2 36,7 36,21 29,26 22,21 22,7" fill="none" stroke="${c2}" stroke-width="1.7"/>
            <polygon points="49,2 56,7 56,21 49,26 42,21 42,7" fill="none" stroke="${c3}" stroke-width="1.7"/>
          </svg>
        </div>

        <div style="display:flex;flex-direction:column;">
          <div style="height:3px;background:${c1};"></div>
          <div style="height:3px;background:${c2};"></div>
          <div style="height:3px;background:${c3};"></div>
        </div>

        <div style="position:relative;display:flex;justify-content:space-between;padding:11px 12px 11px 18px;gap:10px;background:#f8fafc;">
          <div style="position:absolute;left:0;top:0;bottom:0;width:10px;background:linear-gradient(180deg,#0284c7 0%,#10b981 100%);opacity:0.85;"></div>

          <div class="fuente-ui-texto" style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:3px;padding-right:4px;">
            <div data-inspeccion="doc-cedula" class="fuente-mono-doc" style="font-weight:800;font-size:13.5px;color:#0f172a;">
              ${sol.documento.cedula}
            </div>
            <div data-inspeccion="doc-nombre" style="font-weight:800;font-size:13px;color:#0f172a;">
              ${sol.documento.apellidosNombres}
            </div>
            <div style="font-weight:700;font-size:12.5px;color:#1e293b;">
              ${sol.documento.carrera}
            </div>
            <div data-inspeccion="doc-sello" style="font-weight:800;font-size:12.5px;color:#0f172a;">
              ${sol.documento.rolSede}
            </div>
          </div>

          <div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0;">
            <div data-inspeccion="doc-foto" style="border:1px solid #cbd5e1;background:#e5e9f0;padding:1px;">
              <img src="${fotoUrl}" class="canvas-pixel" style="width:74px;height:80px;display:block;" />
            </div>
            <div data-inspeccion="doc-vigencia" class="fuente-mono-doc" style="margin-top:4px;padding:1px 8px;font-weight:800;font-size:11.5px;color:#0f172a;border-left:2px solid ${c2};border-right:2px solid ${c3};">
              Vence: ${sol.documento.anioVencimiento}
            </div>
          </div>
        </div>
      `;
    }

    capaDocumentosTurno.appendChild(elPlanilla);
    capaDocumentosTurno.appendChild(elCarnet);

    hacerArrastrable(elPlanilla, { puedeEntregarEnVentanilla: true });
    hacerArrastrable(elCarnet, { puedeEntregarEnVentanilla: true });
  };

  const imprimirBoletaAmonestacion = (textoFalta: string, numeroFalta: number): void => {
    audioPixel.impresoraAmonestacion();

    const boleta = document.createElement('div');
    boleta.className = 'doc-arrastrable sombra-documento boleta-impresa';
    const offset = (numeroFalta - 1) * 14;
    boleta.style.cssText = `left:${20 + offset}px;top:${358 - offset}px;width:280px;background:#ffe4e6;color:#4c0519;z-index:${++zMaximo};border-radius:6px;overflow:hidden;`;

    boleta.innerHTML = `
      <div class="fuente-ui-titulo" style="background:#9f1239;color:#fff1f2;padding:5px 10px;font-size:11px;display:flex;justify-content:space-between;">
        <span>⚠ AMONESTACIÓN BIBLIOTECA</span>
        <span>#${numeroFalta}</span>
      </div>
      <div class="fuente-ui-texto" style="padding:8px 10px;border-top:2px dotted #9f1239;font-size:12px;">
        <div><strong>Protocolo violado:</strong></div>
        <div style="margin-top:2px;">${textoFalta}</div>
      </div>
    `;

    capaDocumentosTurno.appendChild(boleta);
    hacerArrastrable(boleta);
  };

  const llamarSiguienteEstudiante = (): void => {
    if (estudianteEnCabina || entregandoTurno) return;

    indiceCaso += 1;
    if (indiceCaso >= SOLICITUDES_BASE.length) {
      void mostrarLiquidacionFinal();
      return;
    }

    audioPixel.altavozSiguiente();
    limpiarSeleccionInspeccion();

    const solicitud = SOLICITUDES_BASE[indiceCaso];
    estudianteEnCabina = true;
    progresoEntrada = 0;
    estudianteNervioso = false;
    decisionEstampada = null;
    discrepanciaDetectadaTurno = false;

    btnSiguiente.classList.remove('altavoz-listo');
    btnSiguiente.style.opacity = '0.45';
    btnInterrogar.style.display = 'none';
    hotspotRostro.style.display = 'block';
    globoDialogo.style.display = 'none';

    actualizarHudTurno();
    actualizarEstadoBandeja();

    window.setTimeout(() => {
      if (!document.body.contains(overlay)) return;
      audioPixel.papelSoltar();
      desplegarDocumentosEstudiante(solicitud);
      mostrarDialogo(solicitud.dialogoInicial);
    }, 520);
  };

  const estamparPlanilla = (tipo: 'aprobado' | 'rechazado'): void => {
    if (!estudianteEnCabina || entregandoTurno) return;
    const planilla = overlay.querySelector('#doc-planilla-actual') as HTMLDivElement | null;
    if (!planilla) return;

    const btnEmbolo = tipo === 'aprobado' ? btnSelloAprobar : btnSelloRechazar;
    const rectMesa = mesaInspeccion.getBoundingClientRect();
    const rectEmbolo = btnEmbolo.getBoundingClientRect();
    const rectPlanilla = planilla.getBoundingClientRect();

    const centroEmboloX = rectEmbolo.left + rectEmbolo.width / 2;
    const estaAlineada =
      centroEmboloX >= rectPlanilla.left &&
      centroEmboloX <= rectPlanilla.right &&
      rectPlanilla.top < rectEmbolo.bottom + 95;

    const aplicarTinta = (): void => {
      btnEmbolo.classList.remove('embolo-golpeando');
      void btnEmbolo.offsetWidth;
      btnEmbolo.classList.add('embolo-golpeando');

      gabinete.classList.remove('sacudida-sello');
      void gabinete.offsetWidth;
      gabinete.classList.add('sacudida-sello');

      audioPixel.golpeSello();
      decisionEstampada = tipo;

      const zonaTinta = planilla.querySelector('#zona-tinta-planilla') as HTMLDivElement;
      const esAprobado = tipo === 'aprobado';
      zonaTinta.innerHTML = `
        <div class="fuente-ui-titulo" style="border:3px solid ${esAprobado ? '#15803d' : '#b91c1c'};color:${esAprobado ? '#15803d' : '#b91c1c'};background:${esAprobado ? 'rgba(187,247,208,0.7)' : 'rgba(254,202,202,0.75)'};padding:4px 12px;border-radius:4px;font-size:13px;transform:rotate(-5deg);letter-spacing:0.08em;">
          ${esAprobado ? 'APROBADO · UCAB' : 'DENEGADO'}
        </div>
      `;

      zMaximo += 1;
      planilla.style.zIndex = String(zMaximo);
      actualizarEstadoBandeja();
    };

    if (!barraSellosAbierta) {
      barraSellosAbierta = true;
      actualizarPosicionBarraSellos();
    }

    if (estaAlineada) {
      aplicarTinta();
    } else {
      const destinoLeft = Math.max(
        16,
        Math.min(rectMesa.width - planilla.offsetWidth - 10, centroEmboloX - rectMesa.left - 115)
      );
      planilla.style.transition = 'left 0.16s ease, top 0.16s ease';
      planilla.style.left = `${destinoLeft}px`;
      planilla.style.top = '96px';
      window.setTimeout(() => {
        planilla.style.transition = 'none';
        aplicarTinta();
      }, 165);
    }
  };

  const entregarDocumentosAlEstudiante = (): void => {
    if (!estudianteEnCabina || !decisionEstampada || entregandoTurno) return;
    entregandoTurno = true;
    limpiarSeleccionInspeccion();

    const solicitud = SOLICITUDES_BASE[indiceCaso];
    const aprobo = decisionEstampada === 'aprobado';
    const faltasPrevias = resultados.filter((r) => !r.acierto).length;

    const evaluacion = evaluarDecisionJugador(
      solicitud,
      aprobo,
      discrepanciaDetectadaTurno,
      faltasPrevias
    );
    resultados = [...resultados, evaluacion];

    capaDocumentosTurno
      .querySelectorAll('[data-doc-turno="true"]')
      .forEach((n) => n.remove());

    mostrarDialogo(aprobo ? solicitud.dialogoAprobado : solicitud.dialogoRechazado);
    actualizarHudTurno();

    if (evaluacion.acierto) {
      audioPixel.turnoExitoso();
    } else if (evaluacion.textoAmonestacion) {
      imprimirBoletaAmonestacion(evaluacion.textoAmonestacion, faltasPrevias + 1);
    }

    window.setTimeout(() => {
      estudianteEnCabina = false;
      hotspotRostro.style.display = 'none';
      globoDialogo.style.display = 'none';
      btnInterrogar.style.display = 'none';
      decisionEstampada = null;
      entregandoTurno = false;

      if (indiceCaso + 1 >= SOLICITUDES_BASE.length) {
        void mostrarLiquidacionFinal();
      } else {
        btnSiguiente.classList.add('altavoz-listo');
        btnSiguiente.style.opacity = '1';
        actualizarEstadoBandeja();
      }
    }, 1450);
  };

  const limpiarSeleccionInspeccion = (): void => {
    overlay
      .querySelectorAll('.campo-seleccionado')
      .forEach((el) => el.classList.remove('campo-seleccionado'));
    primerCampoSeleccionado = null;
    svgEscaner.innerHTML = '';
    bannerEscaner.style.display = 'none';
  };

  const toggleModoInspeccion = (): void => {
    modoInspeccion = !modoInspeccion;
    gabinete.classList.toggle('modo-inspeccion-activo', modoInspeccion);
    btnInspeccion.style.background = modoInspeccion ? '#f97316' : '#991b1b';
    btnInspeccion.style.color = modoInspeccion ? '#0f172a' : '#fef08a';
    audioPixel.escanearClick();
    limpiarSeleccionInspeccion();

    if (modoInspeccion) {
      bannerEscaner.textContent = 'Modo Inspección: Haz clic en 2 datos para compararlos';
      bannerEscaner.style.borderColor = '#f97316';
      bannerEscaner.style.display = 'block';
    }
  };

  gabinete.addEventListener('click', (e: MouseEvent) => {
    if (!modoInspeccion || !estudianteEnCabina) return;
    const objetivo = (e.target as HTMLElement).closest('[data-inspeccion]') as HTMLElement | null;
    if (!objetivo) return;

    e.stopPropagation();
    const campo = objetivo.dataset.inspeccion as CampoInspeccionable;
    audioPixel.escanearClick();

    if (!primerCampoSeleccionado) {
      primerCampoSeleccionado = { campo, el: objetivo };
      objetivo.classList.add('campo-seleccionado');
      bannerEscaner.textContent = 'Selecciona el segundo elemento para verificar...';
      bannerEscaner.style.display = 'block';
      return;
    }

    if (primerCampoSeleccionado.el === objetivo) {
      limpiarSeleccionInspeccion();
      return;
    }

    objetivo.classList.add('campo-seleccionado');

    const rectSvg = svgEscaner.getBoundingClientRect();
    const r1 = primerCampoSeleccionado.el.getBoundingClientRect();
    const r2 = objetivo.getBoundingClientRect();
    const x1 = r1.left + r1.width / 2 - rectSvg.left;
    const y1 = r1.top + r1.height / 2 - rectSvg.top;
    const x2 = r2.left + r2.width / 2 - rectSvg.left;
    const y2 = r2.top + r2.height / 2 - rectSvg.top;

    const solicitud = SOLICITUDES_BASE[indiceCaso];
    const resultado = verificarDiscrepanciaCampos(
      solicitud,
      primerCampoSeleccionado.campo,
      campo
    );

    const colorLinea = resultado.esDiscrepancia ? '#ef4444' : '#22c55e';
    svgEscaner.innerHTML = `
      <line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${colorLinea}" stroke-width="3" stroke-dasharray="6,4" />
      <circle cx="${x1}" cy="${y1}" r="5" fill="${colorLinea}" />
      <circle cx="${x2}" cy="${y2}" r="5" fill="${colorLinea}" />
    `;

    bannerEscaner.innerHTML = `<div style="color:${colorLinea};font-weight:800;">${resultado.titulo}</div><div style="color:#f8fafc;margin-top:2px;font-weight:600;">${resultado.detalle}</div>`;
    bannerEscaner.style.borderColor = colorLinea;
    bannerEscaner.style.display = 'block';

    if (resultado.esDiscrepancia) {
      audioPixel.discrepanciaDetectada();
      discrepanciaDetectadaTurno = true;
      btnInterrogar.style.display = 'block';
    } else {
      audioPixel.coincidenciaOk();
    }

    window.setTimeout(() => {
      overlay
        .querySelectorAll('.campo-seleccionado')
        .forEach((el) => el.classList.remove('campo-seleccionado'));
      primerCampoSeleccionado = null;
      svgEscaner.innerHTML = '';
    }, 1500);
  });

  const actualizarPosicionBarraSellos = (): void => {
    barraSellos.style.transform = barraSellosAbierta ? 'translateX(0)' : 'translateX(274px)';
  };

  btnToggleSellos.addEventListener('click', () => {
    barraSellosAbierta = !barraSellosAbierta;
    audioPixel.barraSellos();
    actualizarPosicionBarraSellos();
  });

  btnSiguiente.addEventListener('click', llamarSiguienteEstudiante);
  btnSelloAprobar.addEventListener('click', () => estamparPlanilla('aprobado'));
  btnSelloRechazar.addEventListener('click', () => estamparPlanilla('rechazado'));
  btnEntregarRapido.addEventListener('click', entregarDocumentosAlEstudiante);
  btnInspeccion.addEventListener('click', toggleModoInspeccion);

  btnInterrogar.addEventListener('click', () => {
    if (!estudianteEnCabina) return;
    const solicitud = SOLICITUDES_BASE[indiceCaso];
    estudianteNervioso = true;
    audioPixel.discrepanciaDetectada();
    mostrarDialogo(solicitud.dialogoInterrogatorio);
  });

  btnAudio.addEventListener('click', () => {
    audioPixel.silenciado = !audioPixel.silenciado;
    btnAudio.textContent = audioPixel.silenciado ? '🔇 Mudo' : '🔊 SFX';
  });

  const cerrarMinijuego = (): void => {
    window.cancelAnimationFrame(animFrameId);
    window.removeEventListener('keydown', manejadorTeclado);
    overlay.remove();
    opciones.onCerrar?.();
  };

  overlay.querySelector('#btn-salir-papers')?.addEventListener('click', cerrarMinijuego);

  const manejadorTeclado = (e: KeyboardEvent): void => {
    if (e.key === 'Tab') {
      e.preventDefault();
      barraSellosAbierta = !barraSellosAbierta;
      audioPixel.barraSellos();
      actualizarPosicionBarraSellos();
    } else if (e.key === ' ' && !estudianteEnCabina) {
      e.preventDefault();
      llamarSiguienteEstudiante();
    } else if (e.key.toLowerCase() === 'i') {
      toggleModoInspeccion();
    }
  };
  window.addEventListener('keydown', manejadorTeclado);

  const bucleRenderPixel = (): void => {
    tick += 1;

    const metaPersiana = estudianteEnCabina ? 1 : 0.16;
    persianaAbierta += (metaPersiana - persianaAbierta) * 0.16;

    if (estudianteEnCabina && progresoEntrada < 1) {
      progresoEntrada = Math.min(1, progresoEntrada + 0.045);
    }

    const restantesFila = Math.max(0, SOLICITUDES_BASE.length - Math.max(0, indiceCaso + 1));
    renderizarFilaSuperiorPixel(canvasFila, restantesFila, tick);

    const estudianteActual =
      estudianteEnCabina && indiceCaso >= 0 && indiceCaso < SOLICITUDES_BASE.length
        ? SOLICITUDES_BASE[indiceCaso].retratoVentanilla
        : null;

    renderizarCabinaBibliotecaPixel(canvasCabina, {
      estudiante: estudianteActual,
      progresoEntrada,
      persianaAbierta,
      hablando: estudianteHablando && tick % 10 < 5,
      parpadeando: tick % 140 > 134,
      nervioso: estudianteNervioso,
      tick,
    });

    animFrameId = window.requestAnimationFrame(bucleRenderPixel);
  };
  animFrameId = window.requestAnimationFrame(bucleRenderPixel);

  const mostrarLiquidacionFinal = async (): Promise<void> => {
    window.cancelAnimationFrame(animFrameId);
    window.removeEventListener('keydown', manejadorTeclado);

    const resumen = calcularResumenRonda(resultados);
    const estadoInicial = opciones.tokenJwt
      ? 'Sincronizando recompensa con PostgreSQL (Neon)...'
      : 'Modo invitado (Inicia sesión para guardar tus monedas en Neon)';

    const pintarLiquidacion = (mensajeDb: string): void => {
      overlay.innerHTML = `
        <div class="borde-gabinete" style="background:#0c2340;color:#f8fafc;max-width:540px;width:100%;padding:26px;border-color:#eab308;border-radius:14px;">
          <div class="fuente-ui-titulo" style="font-size:17px;color:#fde047;padding-bottom:10px;text-align:center;">
            ${generarRombosUcabSvg(true, 1)} Cierre de Turno · Biblioteca UCAB
          </div>
          <div style="height:4px;display:grid;grid-template-columns:1fr 1fr 1fr;margin-bottom:18px;border-radius:2px;overflow:hidden;">
            <div style="background:#eab308;"></div>
            <div style="background:#0284c7;"></div>
            <div style="background:#15803d;"></div>
          </div>

          <div class="fuente-ui-texto" style="font-size:15px;display:flex;flex-direction:column;gap:9px;margin-bottom:18px;">
            <div style="display:flex;justify-content:space-between;">
              <span>Solicitudes procesadas (${resumen.aciertos}/${resumen.totalCasos}):</span>
              <strong style="color:#86efac;">+${resumen.aciertos * 10} monedas</strong>
            </div>
            <div style="display:flex;justify-content:space-between;color:#7dd3fc;">
              <span>Bono auditoría discrepancias (${resumen.discrepanciasAuditadas}):</span>
              <strong>+${resumen.discrepanciasAuditadas * 5} monedas</strong>
            </div>
            <div style="display:flex;justify-content:space-between;color:#fde047;">
              <span>Bono turno perfecto (0 faltas):</span>
              <strong>+${resumen.errores === 0 && resumen.totalCasos > 0 ? 20 : 0} monedas</strong>
            </div>
            <div style="display:flex;justify-content:space-between;color:#fda4af;border-bottom:1.5px dashed #38bdf8;padding-bottom:10px;">
              <span>Multas por amonestaciones (${resumen.errores} faltas):</span>
              <strong>-${resumen.multasMonedas} monedas</strong>
            </div>
            <div class="fuente-ui-titulo" style="display:flex;justify-content:space-between;font-size:18px;color:#fde047;padding-top:4px;">
              <span>TOTAL ACREDITADO:</span>
              <span>🪙 +${resumen.monedasGanadas}</span>
            </div>
          </div>

          <div class="fuente-ui-texto" style="background:#071529;color:#bae6fd;padding:10px 14px;font-size:12.5px;font-weight:700;text-align:center;margin-bottom:18px;border:1.5px solid #0284c7;border-radius:8px;">
            ${mensajeDb}
          </div>

          <div style="text-align:center;">
            <button id="btn-cerrar-liquidacion" class="fuente-ui-titulo" style="background:#eab308;color:#0f172a;border:none;border-radius:10px;padding:12px 26px;font-size:14px;cursor:pointer;">
              Volver a la Biblioteca
            </button>
          </div>
        </div>
      `;

      overlay.querySelector('#btn-cerrar-liquidacion')?.addEventListener('click', () => {
        overlay.remove();
        opciones.onFinalizar?.(resumen);
        opciones.onCerrar?.();
      });
    };

    pintarLiquidacion(estadoInicial);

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
          pintarLiquidacion(
            `✅ Guardado en Neon · Saldo total: 🪙 ${data.datos.monedasTotales} monedas`
          );
        } else {
          pintarLiquidacion(`⚠️ Error al acreditar: ${data.mensaje ?? 'Desconocido'}`);
        }
      } catch {
        pintarLiquidacion('⚠️ Servidor local desconectado — monedas no guardadas');
      }
    }
  };
}

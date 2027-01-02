import { SALAS_ACTIVAS } from '../../../../compartido/constantes/salas';
import { RespuestaApi } from '../../../../compartido/tipos/red';
import { resolverProtagonistaPorId } from '../../entidades/personalizacionAvatar';
import { busEventos } from '../../red/BusEventos';
import { obtenerSesionLocal } from '../../red/clienteApi';
import {
  CATALOGO_DONACIONES,
  CategoriaAcopio,
  DonacionAcopio,
} from './datosDonaciones';
import {
  calcularResumenRondaKits,
  ETIQUETA_CATEGORIA_ACOPIO,
  evaluarClasificacion,
  ResultadoClasificacion,
  seleccionarRondaDonaciones,
} from './logicaFuncional';
import { audioKits } from './motorAudioKits';

const ID_MODAL_KITS = 'modal-minijuego-kits-ucab';
const CUOTA_POR_ESTANTE = 4;
const RUTA_BASE = '/recursos/minijuegos/kits';

// Posiciones X (en %) donde se para el personaje frente a cada estante y al centro
const POS_X_ESTANTE: Readonly<Record<CategoriaAcopio, number>> = {
  'ods-3': 18,
  'ods-10': 50,
  descartar: 82,
};

// Mapea 0..4 cajas guardadas a los 7 sprites del estante (mostrando FULL al llegar a 4/4)
const SPRITE_ESTANTE_POR_CANTIDAD: readonly string[] = [
  `${RUTA_BASE}/estante_0.png`,
  `${RUTA_BASE}/estante_1.png`,
  `${RUTA_BASE}/estante_2.png`,
  `${RUTA_BASE}/estante_4.png`,
  `${RUTA_BASE}/estante_6.png`,
];

type DireccionSprite = 'abajo' | 'izquierda' | 'derecha' | 'arriba';
const FILA_SPRITE_Y: Readonly<Record<DireccionSprite, number>> = {
  abajo: 0,
  izquierda: -64,
  derecha: -128,
  arriba: -192,
};

type EstadoJuego = 'intro' | 'caja-cerrada' | 'caja-abierta' | 'animando' | 'resumen';

export interface OpcionesMinijuegoKits {
  readonly apiUrl: string;
  readonly tokenJwt?: string | null;
}

interface RespuestaRecompensa {
  readonly monedasTotales: number;
}

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function inyectarEstilosKits(): void {
  if (document.getElementById('estilos-kits-solidarios')) return;
  const style = document.createElement('style');
  style.id = 'estilos-kits-solidarios';
  style.textContent = `
    .kits-pixel {
      image-rendering: pixelated;
      image-rendering: crisp-edges;
    }
    .kits-estante {
      transition: transform 0.16s ease, filter 0.16s ease;
    }
    .kits-estante-hover {
      transform: translateY(-4px) scale(1.03);
      filter: drop-shadow(0 0 10px #ffd43b) drop-shadow(0 10px 10px rgba(0,0,0,0.35));
    }
    @keyframes kits-caja-pulso {
      0%, 100% { transform: scale(1) translateY(0); }
      50% { transform: scale(1.045) translateY(-4px); }
    }
    .kits-caja-cerrada-btn {
      animation: kits-caja-pulso 1.5s ease-in-out infinite;
      cursor: pointer;
    }
    @keyframes kits-pop-producto {
      0% { transform: translate(-50%, 16px) scale(0.5); opacity: 0; }
      70% { transform: translate(-50%, -8px) scale(1.06); opacity: 1; }
      100% { transform: translate(-50%, 0px) scale(1); opacity: 1; }
    }
    .kits-producto-salido {
      animation: kits-pop-producto 0.28s ease-out;
      touch-action: none;
      user-select: none;
      cursor: grab;
    }
    @keyframes kits-pop-estante {
      0% { transform: scale(0.95); }
      55% { transform: scale(1.06); }
      100% { transform: scale(1); }
    }
    .kits-estante-pop {
      animation: kits-pop-estante 0.3s ease;
    }
    .kits-pj-sprite {
      width: 64px;
      height: 64px;
      background-repeat: no-repeat;
      background-size: 256px 256px;
      transform: scale(1.48);
      transform-origin: bottom center;
      image-rendering: pixelated;
    }
    @keyframes kits-toast-in {
      0% { opacity: 0; transform: translate(-50%, 6px); }
      100% { opacity: 1; transform: translate(-50%, 0); }
    }
    .kits-toast {
      animation: kits-toast-in 0.16s ease;
    }
  `;
  document.head.appendChild(style);
}

/**
 * Minijuego visual "Kits Solidarios UCAB — Centro de Acopio" (ODS 3 / ODS 10).
 * - Los productos llegan en cajas cerradas sobre el mesón; al hacer clic se abren.
 * - Al abrir, el personaje mira al frente y luego hacia los 3 estantes reales.
 * - Arrastras el producto (o haces clic/tecla 1-3) hacia el estante; el personaje camina
 *   rápido al estante elegido (si te equivocas, pasa primero por el elegido y luego lo
 *   lleva al estante correcto) y cada estante se va llenando hasta quedar FULL.
 */
export function abrirMinijuegoKitsSolidarios(opciones: OpcionesMinijuegoKits): void {
  inyectarEstilosKits();
  document.getElementById(ID_MODAL_KITS)?.remove();

  const sesion = obtenerSesionLocal();
  const personaje = resolverProtagonistaPorId(sesion?.usuario.avatar?.ropaId);

  const overlay = document.createElement('div');
  overlay.id = ID_MODAL_KITS;
  overlay.setAttribute('data-modal-activo', 'true');
  overlay.style.cssText =
    "position:fixed;inset:0;background-color:rgba(5,32,56,0.92);display:flex;align-items:center;justify-content:center;z-index:5500;padding:12px;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;";

  let cola: readonly DonacionAcopio[] = [];
  let indiceActual = 0;
  let resultados: ResultadoClasificacion[] = [];
  let enEstantes: Record<CategoriaAcopio, number> = {
    'ods-3': 0,
    'ods-10': 0,
    descartar: 0,
  };

  let estado: EstadoJuego = 'intro';
  let cerrado = false;

  // Estado del personaje animado
  let pjX = 50; // %
  let pjY = 0; // px offset vertical (0 = junto al mesón, -28 = frente al estante)
  let pjDir: DireccionSprite = 'abajo';
  let pjFrame = 0;
  let pjLlevaProducto: string | null = null;
  let timerAnimPaso: number | undefined;

  // Estado de arrastre
  let estanteHover: CategoriaAcopio | null = null;
  let fantasmaArrastre: HTMLImageElement | null = null;
  let arrastrando = false;

  // Feedback
  let feedbackTexto = '';
  let feedbackDetalle = '';
  let feedbackOk = true;
  let timerFeedback: number | undefined;
  let estadoAcreditacion = '';
  let acreditando = false;

  const esperar = (ms: number): Promise<void> =>
    new Promise((resolve) => window.setTimeout(resolve, ms));

  const aplicarVisualPersonaje = (duracionMs = 0): void => {
    const pjWrap = overlay.querySelector('#kits-pj-wrap') as HTMLDivElement | null;
    const pjSprite = overlay.querySelector('#kits-pj-sprite') as HTMLDivElement | null;
    const pjCarry = overlay.querySelector('#kits-pj-carry') as HTMLImageElement | null;
    if (pjWrap) {
      pjWrap.style.transition =
        duracionMs > 0
          ? `left ${duracionMs}ms linear, transform ${duracionMs}ms linear`
          : 'none';
      pjWrap.style.left = `${pjX}%`;
      pjWrap.style.transform = `translate(-50%, ${pjY}px)`;
    }
    if (pjSprite) {
      const fx = -(pjFrame % 4) * 64;
      pjSprite.style.backgroundPosition = `${fx}px ${FILA_SPRITE_Y[pjDir]}px`;
    }
    if (pjCarry) {
      if (pjLlevaProducto) {
        pjCarry.src = pjLlevaProducto;
        pjCarry.style.display = 'block';
      } else {
        pjCarry.style.display = 'none';
      }
    }
  };

  const iniciarCicloPasos = (): void => {
    window.clearInterval(timerAnimPaso);
    timerAnimPaso = window.setInterval(() => {
      pjFrame = (pjFrame + 1) % 4;
      aplicarVisualPersonaje(0);
    }, 95);
  };

  const detenerCicloPasos = (): void => {
    window.clearInterval(timerAnimPaso);
    pjFrame = 0;
    aplicarVisualPersonaje(0);
  };

  const caminarHasta = async (
    destinoX: number,
    destinoY: number,
    duracionMs: number,
    direccionFinal: DireccionSprite
  ): Promise<void> => {
    if (cerrado) return;
    const dx = destinoX - pjX;
    if (Math.abs(dx) > 2) {
      pjDir = dx < 0 ? 'izquierda' : 'derecha';
    } else {
      pjDir = destinoY < pjY ? 'arriba' : 'abajo';
    }
    pjX = destinoX;
    pjY = destinoY;
    iniciarCicloPasos();
    aplicarVisualPersonaje(duracionMs);
    await esperar(duracionMs);
    detenerCicloPasos();
    if (cerrado) return;
    pjDir = direccionFinal;
    aplicarVisualPersonaje(0);
  };

  const mostrarFeedback = (ok: boolean, titulo: string, detalle: string, duracionMs = 2600): void => {
    feedbackOk = ok;
    feedbackTexto = titulo;
    feedbackDetalle = detalle;
    window.clearTimeout(timerFeedback);
    renderizarSoloToast();
    timerFeedback = window.setTimeout(() => {
      feedbackTexto = '';
      feedbackDetalle = '';
      renderizarSoloToast();
    }, duracionMs);
  };

  const renderizarSoloToast = (): void => {
    const slot = overlay.querySelector('#kits-toast-slot');
    if (!slot) return;
    if (!feedbackTexto) {
      slot.innerHTML = '';
      return;
    }
    slot.innerHTML = `
      <div class="kits-toast" style="position:absolute;left:50%;top:10px;transform:translateX(-50%);z-index:35;background-color:${
        feedbackOk ? '#064e3b' : '#7f1d1d'
      };border:2.5px solid ${
        feedbackOk ? '#4ade80' : '#f87171'
      };color:#ffffff;border-radius:11px;padding:7px 14px;text-align:center;box-shadow:0 10px 24px rgba(0,0,0,0.45);max-width:520px;width:92%;pointer-events:none;">
        <div style="font-size:12.5px;font-weight:800;color:${feedbackOk ? '#4ade80' : '#fca5a5'};">${escaparHtml(feedbackTexto)}</div>
        <div style="font-size:11px;color:#ffffff;margin-top:2px;">${escaparHtml(feedbackDetalle)}</div>
      </div>
    `;
  };

  const limpiarArrastre = (): void => {
    window.removeEventListener('pointermove', alMoverArrastre);
    window.removeEventListener('pointerup', alSoltarArrastre);
    if (fantasmaArrastre) {
      fantasmaArrastre.remove();
      fantasmaArrastre = null;
    }
    arrastrando = false;
    estanteHover = null;
    overlay.querySelectorAll('[data-estante-zona]').forEach((el) => el.classList.remove('kits-estante-hover'));
  };

  const cerrar = (): void => {
    cerrado = true;
    limpiarArrastre();
    window.clearInterval(timerAnimPaso);
    window.clearTimeout(timerFeedback);
    window.removeEventListener('keydown', manejarTecla);
    overlay.remove();
  };

  const iniciarRonda = (): void => {
    limpiarArrastre();
    cola = seleccionarRondaDonaciones(CATALOGO_DONACIONES, CUOTA_POR_ESTANTE);
    indiceActual = 0;
    resultados = [];
    enEstantes = { 'ods-3': 0, 'ods-10': 0, descartar: 0 };
    estado = 'caja-cerrada';
    pjX = 50;
    pjY = 0;
    pjDir = 'abajo';
    pjFrame = 0;
    pjLlevaProducto = null;
    feedbackTexto = '';
    feedbackDetalle = '';
    estadoAcreditacion = '';
    acreditando = false;
    renderizar();
  };

  const abrirCajaActual = (): void => {
    if (estado !== 'caja-cerrada') return;
    audioKits.agarrar();
    estado = 'caja-abierta';
    // Primero mira al frente al abrir la caja, luego se gira hacia los estantes
    pjDir = 'abajo';
    renderizar();
    window.setTimeout(() => {
      if (!cerrado && estado === 'caja-abierta') {
        pjDir = 'arriba';
        aplicarVisualPersonaje(0);
      }
    }, 320);
  };

  const acreditarRecompensa = async (
    puntaje: number,
    monedasGanadas: number
  ): Promise<void> => {
    if (!opciones.tokenJwt) {
      estadoAcreditacion =
        'Jugaste como invitado. Inicia sesión para guardar monedas y puntaje en PostgreSQL.';
      renderizar();
      return;
    }
    if (acreditando) return;
    acreditando = true;
    estadoAcreditacion = 'Guardando recompensa en PostgreSQL...';
    renderizar();

    try {
      const resp = await fetch(`${opciones.apiUrl}/api/inventario/recompensa`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${opciones.tokenJwt}`,
        },
        body: JSON.stringify({
          salaId: SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
          minijuegoCodigo: 'desarrollo-kits',
          puntaje,
          monedasGanadas,
        }),
      });
      const data = (await resp.json()) as RespuestaApi<RespuestaRecompensa>;
      if (resp.ok && data.exito && data.datos) {
        busEventos.emitir('monedas:actualizadas', data.datos.monedasTotales);
        estadoAcreditacion = `Acreditadas +${monedasGanadas} monedas. Saldo total: ${data.datos.monedasTotales} monedas.`;
      } else {
        estadoAcreditacion = `No se pudo acreditar: ${data.mensaje ?? 'Error del servidor.'}`;
      }
    } catch {
      estadoAcreditacion = 'No se pudo conectar con el servidor para acreditar monedas.';
    } finally {
      acreditando = false;
      renderizar();
    }
  };

  const actualizarEstanteVisual = (categoria: CategoriaAcopio): void => {
    const cantidad = enEstantes[categoria];
    const imgIdx = Math.min(cantidad, SPRITE_ESTANTE_POR_CANTIDAD.length - 1);
    const img = overlay.querySelector(
      `[data-estante-img="${categoria}"]`
    ) as HTMLImageElement | null;
    const badge = overlay.querySelector(
      `[data-estante-count="${categoria}"]`
    ) as HTMLSpanElement | null;
    const zona = overlay.querySelector(
      `[data-estante-zona="${categoria}"]`
    ) as HTMLDivElement | null;

    if (img) img.src = SPRITE_ESTANTE_POR_CANTIDAD[imgIdx];
    if (badge) {
      badge.textContent =
        cantidad >= CUOTA_POR_ESTANTE ? 'FULL' : `${cantidad}/${CUOTA_POR_ESTANTE}`;
    }
    if (zona) {
      zona.classList.remove('kits-estante-pop');
      void zona.offsetWidth;
      zona.classList.add('kits-estante-pop');
    }
  };

  const clasificarProducto = async (cajaElegida: CategoriaAcopio): Promise<void> => {
    if (estado !== 'caja-abierta') return;
    const donacion = cola[indiceActual];
    if (!donacion) return;

    limpiarArrastre();
    estado = 'animando';

    const evalRes = evaluarClasificacion(donacion, cajaElegida);
    resultados = [...resultados, evalRes];

    // El personaje toma el producto (se oculta del mesón) y camina rápido al estante elegido
    pjLlevaProducto = donacion.rutaSprite;
    renderizar();

    const destElegidoX = POS_X_ESTANTE[cajaElegida];
    await caminarHasta(destElegidoX, -48, Math.abs(destElegidoX - pjX) > 20 ? 440 : 260, 'arriba');
    if (cerrado) return;

    const destCorrecto = evalRes.categoriaCorrecta;

    if (evalRes.acierto) {
      // Depósito correcto en el estante elegido
      enEstantes[destCorrecto] += 1;
      pjLlevaProducto = null;
      aplicarVisualPersonaje(0);
      actualizarEstanteVisual(destCorrecto);

      if (enEstantes[destCorrecto] >= CUOTA_POR_ESTANTE) {
        audioKits.cajaCerrada();
      } else {
        audioKits.acierto();
      }
      mostrarFeedback(true, 'Correcto (+10 pts · +10 monedas)', evalRes.explicacion, 2200);
      await esperar(280);
    } else {
      // Error: se detiene brevemente en el estante elegido, luego lo lleva rápido al correcto
      audioKits.error();
      mostrarFeedback(
        false,
        `Incorrecto — va en ${ETIQUETA_CATEGORIA_ACOPIO[destCorrecto]}`,
        evalRes.explicacion,
        2900
      );
      await esperar(360);
      if (cerrado) return;

      const destCorrectoX = POS_X_ESTANTE[destCorrecto];
      await caminarHasta(
        destCorrectoX,
        -48,
        Math.abs(destCorrectoX - pjX) > 40 ? 520 : 380,
        'arriba'
      );
      if (cerrado) return;

      enEstantes[destCorrecto] += 1;
      pjLlevaProducto = null;
      aplicarVisualPersonaje(0);
      actualizarEstanteVisual(destCorrecto);

      if (enEstantes[destCorrecto] >= CUOTA_POR_ESTANTE) {
        audioKits.cajaCerrada();
      }
      await esperar(300);
    }

    if (cerrado) return;

    // Regresa rápido al centro frente al mesón mirando al frente para abrir la siguiente caja
    await caminarHasta(50, 0, Math.abs(50 - pjX) > 20 ? 360 : 220, 'abajo');
    if (cerrado) return;

    indiceActual += 1;
    if (indiceActual >= cola.length) {
      estado = 'resumen';
      audioKits.victoria();
      const resumen = calcularResumenRondaKits(resultados);
      renderizar();
      void acreditarRecompensa(resumen.puntajeTotal, resumen.monedasGanadas);
      return;
    }

    estado = 'caja-cerrada';
    renderizar();
  };

  const detectarEstanteBajoPunto = (x: number, y: number): CategoriaAcopio | null => {
    const zonas = overlay.querySelectorAll<HTMLElement>('[data-estante-zona]');
    for (const zona of zonas) {
      const rect = zona.getBoundingClientRect();
      if (x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom) {
        return zona.dataset.estanteZona as CategoriaAcopio;
      }
    }
    return null;
  };

  const alMoverArrastre = (ev: PointerEvent): void => {
    if (!arrastrando || !fantasmaArrastre) return;
    fantasmaArrastre.style.left = `${ev.clientX}px`;
    fantasmaArrastre.style.top = `${ev.clientY}px`;

    const nuevo = detectarEstanteBajoPunto(ev.clientX, ev.clientY);
    if (nuevo !== estanteHover) {
      estanteHover = nuevo;
      overlay.querySelectorAll<HTMLElement>('[data-estante-zona]').forEach((el) => {
        el.classList.toggle('kits-estante-hover', el.dataset.estanteZona === estanteHover);
      });
    }
  };

  const alSoltarArrastre = (ev: PointerEvent): void => {
    const destino = detectarEstanteBajoPunto(ev.clientX, ev.clientY);
    limpiarArrastre();
    if (destino && estado === 'caja-abierta') {
      void clasificarProducto(destino);
    }
  };

  const iniciarArrastreProducto = (ev: PointerEvent): void => {
    if (estado !== 'caja-abierta') return;
    const donacion = cola[indiceActual];
    if (!donacion) return;

    ev.preventDefault();
    audioKits.agarrar();
    arrastrando = true;

    const img = document.createElement('img');
    img.src = donacion.rutaSprite;
    img.className = 'kits-pixel';
    img.style.cssText = `position:fixed;left:${ev.clientX}px;top:${ev.clientY}px;width:96px;height:96px;object-fit:contain;transform:translate(-50%,-55%);pointer-events:none;z-index:6500;filter:drop-shadow(0 12px 10px rgba(0,0,0,0.45));`;
    document.body.appendChild(img);
    fantasmaArrastre = img;

    window.addEventListener('pointermove', alMoverArrastre);
    window.addEventListener('pointerup', alSoltarArrastre);
  };

  const manejarTecla = (ev: KeyboardEvent): void => {
    if (ev.key === 'Escape') {
      cerrar();
      return;
    }
    if (estado === 'caja-cerrada' && (ev.key === 'Enter' || ev.key === ' ')) {
      ev.preventDefault();
      abrirCajaActual();
      return;
    }
    if (estado === 'caja-abierta') {
      if (ev.key === '1') void clasificarProducto('ods-3');
      if (ev.key === '2') void clasificarProducto('ods-10');
      if (ev.key === '3') void clasificarProducto('descartar');
    }
  };
  window.addEventListener('keydown', manejarTecla);

  const renderizarEstanteHtml = (
    id: CategoriaAcopio,
    titulo: string,
    notaPared: string,
    colorBadge: string,
    tecla: string
  ): string => {
    const cantidad = enEstantes[id];
    const spriteSrc = SPRITE_ESTANTE_POR_CANTIDAD[Math.min(cantidad, 4)];
    const full = cantidad >= CUOTA_POR_ESTANTE;

    return `
      <div
        data-estante-zona="${id}"
        class="kits-estante"
        style="cursor:${estado === 'caja-abierta' ? 'pointer' : 'default'};display:flex;flex-direction:column;align-items:center;position:relative;padding:0 6px;"
      >
        <!-- Letrero superior del estante -->
        <div style="background-color:${colorBadge};color:${
          id === 'ods-10' ? '#0f172a' : '#ffffff'
        };border:2.5px solid #0f172a;border-radius:7px;padding:3px 10px;font-size:11.5px;font-weight:800;display:flex;align-items:center;gap:6px;margin-bottom:5px;box-shadow:0 3px 0 rgba(0,0,0,0.28);z-index:3;">
          <span>[${tecla}] ${titulo}</span>
          <span
            data-estante-count="${id}"
            style="background:rgba(15,23,42,0.22);border-radius:5px;padding:1px 6px;font-size:10.5px;"
          >${full ? 'FULL' : `${cantidad}/${CUOTA_POR_ESTANTE}`}</span>
        </div>

        <!-- Estante parado en el piso + papel pequeño y derecho en la pared -->
        <div style="position:relative;display:flex;align-items:flex-end;justify-content:center;">
          <div style="position:absolute;right:-74px;top:16px;z-index:1;width:46px;background:repeating-linear-gradient(180deg,#ffffff 0px,#ffffff 11px,#dbeafe 11px,#dbeafe 12px);border:1.5px solid #94a3b8;border-left:2px solid #f87171;border-radius:2px;padding:7px 4px 5px 6px;text-align:center;color:#0f172a;font-size:11px;font-weight:900;line-height:1.15;box-shadow:1px 2px 0 rgba(0,0,0,0.12);pointer-events:none;">
            <div style="position:absolute;top:-4px;left:50%;transform:translateX(-50%);width:18px;height:6px;background:rgba(226,232,240,0.88);border:1px solid #cbd5e1;"></div>
            ${notaPared}
          </div>

          <!-- Estante (delante del papel de pared) -->
          <div style="position:relative;display:flex;flex-direction:column;align-items:center;z-index:2;">
            <img
              data-estante-img="${id}"
              src="${spriteSrc}"
              alt="${titulo}"
              class="kits-pixel"
              style="height:166px;width:auto;object-fit:contain;display:block;position:relative;z-index:2;filter:drop-shadow(0 4px 3px rgba(0,0,0,0.24));"
            />
            <div style="width:154px;height:14px;background:rgba(30,20,10,0.3);border-radius:999px;margin-top:-7px;position:relative;z-index:1;"></div>
          </div>
        </div>
      </div>
    `;
  };

  const renderizarEscenario = (): string => {
    const restantes = Math.max(0, cola.length - indiceActual);
    const resumenParcial = calcularResumenRondaKits(resultados);
    const actual = cola[indiceActual];

    const contenidoEstacionCaja = (() => {
      if (estado === 'caja-cerrada') {
        return `
          <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;">
            <div style="background-color:#ffd43b;color:#0f172a;border:2px solid #0f172a;border-radius:8px;padding:3px 10px;font-size:11.5px;font-weight:800;">
              Clic para abrir la caja
            </div>
            <img
              id="kits-caja-cerrada"
              src="${RUTA_BASE}/caja_cerrada.png"
              alt="Caja cerrada"
              class="kits-pixel kits-caja-cerrada-btn"
              style="height:104px;width:auto;object-fit:contain;filter:drop-shadow(0 8px 6px rgba(0,0,0,0.38));"
            />
          </div>
        `;
      }

      if (estado === 'caja-abierta' && actual) {
        return `
          <div style="position:relative;display:flex;align-items:flex-end;justify-content:center;gap:14px;">
            <div style="position:relative;width:128px;height:122px;display:flex;align-items:flex-end;justify-content:center;">
              <img
                src="${RUTA_BASE}/caja_abierta.png"
                alt="Caja abierta"
                class="kits-pixel"
                style="height:88px;width:auto;object-fit:contain;filter:drop-shadow(0 6px 5px rgba(0,0,0,0.38));"
              />
              <img
                id="kits-producto-actual"
                src="${actual.rutaSprite}"
                alt="${escaparHtml(actual.nombre)}"
                draggable="false"
                class="kits-pixel kits-producto-salido"
                style="position:absolute;left:50%;bottom:36px;max-width:98px;max-height:94px;object-fit:contain;filter:drop-shadow(0 10px 8px rgba(0,0,0,0.45));z-index:5;"
              />
            </div>

            <div style="background-color:#053b5e;border:2px solid #ffd43b;border-radius:11px;padding:9px 12px;color:#ffffff;min-width:190px;max-width:230px;margin-bottom:8px;box-shadow:0 6px 14px rgba(0,0,0,0.3);">
              <div style="font-size:10px;font-weight:800;color:#ffd43b;text-transform:uppercase;letter-spacing:0.5px;">Producto en caja</div>
              <div style="font-size:14px;font-weight:800;margin-top:2px;">${escaparHtml(actual.nombre)}</div>
              <div style="font-size:11px;color:#d8f1ff;margin-top:4px;">Arrástralo al estante o pulsa 1, 2 o 3.</div>
            </div>
          </div>
        `;
      }

      if (estado === 'animando') {
        return `
          <div style="position:relative;display:flex;flex-direction:column;align-items:center;gap:4px;">
            <img
              src="${RUTA_BASE}/caja_abierta.png"
              alt="Caja abierta"
              class="kits-pixel"
              style="height:88px;width:auto;object-fit:contain;opacity:0.85;"
            />
            <div style="font-size:11.5px;font-weight:800;color:#fef08a;">Guardando en el estante...</div>
          </div>
        `;
      }

      return `
        <div style="height:104px;display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;color:#fef08a;">
          Todas las cajas fueron clasificadas
        </div>
      `;
    })();

    return `
      <!-- Escenario 2D pixel-art: Centro de Acopio (pared atrás + piso donde apoyan los estantes) -->
      <div style="position:relative;overflow:hidden;background:#f5ead3;flex:1;display:flex;flex-direction:column;">
        <!-- Habitación: capa de pared (arriba) + zócalo + capa de piso (abajo) -->
        <div style="position:relative;flex:1;min-height:366px;display:flex;flex-direction:column;justify-content:flex-end;">
          <!-- Pared de fondo -->
          <div style="position:absolute;top:0;left:0;right:0;height:212px;background:repeating-linear-gradient(90deg,#d8ebe0 0px,#d8ebe0 62px,#cde2d6 62px,#cde2d6 64px);border-bottom:9px solid #0f766e;box-shadow:inset 0 -3px 0 #115e59;z-index:0;">
            <!-- Ventanas + cartel institucional -->
            <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 22px 0;">
              <div style="width:94px;height:40px;background:#7dd3fc;border:3px solid #0f172a;border-radius:3px;box-shadow:inset 0 0 0 3px #e0f2fe;position:relative;">
                <div style="position:absolute;left:50%;top:0;bottom:0;width:3px;background:#0f172a;transform:translateX(-50%);"></div>
                <div style="position:absolute;top:50%;left:0;right:0;height:3px;background:#0f172a;transform:translateY(-50%);"></div>
              </div>

              <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
                <div style="background-color:#0f172a;color:#fde047;border:2px solid #eab308;border-radius:6px;padding:4px 16px;font-weight:900;font-size:12px;letter-spacing:0.7px;text-align:center;">
                  CENTRO DE ACOPIO · DESARROLLO ESTUDIANTIL UCAB
                </div>
                <div style="display:flex;gap:5px;">
                  <span style="width:18px;height:8px;background:#ffd43b;clip-path:polygon(0 0,100% 0,50% 100%);"></span>
                  <span style="width:18px;height:8px;background:#0b7bc1;clip-path:polygon(0 0,100% 0,50% 100%);"></span>
                  <span style="width:18px;height:8px;background:#159960;clip-path:polygon(0 0,100% 0,50% 100%);"></span>
                  <span style="width:18px;height:8px;background:#ffd43b;clip-path:polygon(0 0,100% 0,50% 100%);"></span>
                  <span style="width:18px;height:8px;background:#0b7bc1;clip-path:polygon(0 0,100% 0,50% 100%);"></span>
                  <span style="width:18px;height:8px;background:#159960;clip-path:polygon(0 0,100% 0,50% 100%);"></span>
                </div>
              </div>

              <div style="width:94px;height:40px;background:#7dd3fc;border:3px solid #0f172a;border-radius:3px;box-shadow:inset 0 0 0 3px #e0f2fe;position:relative;">
                <div style="position:absolute;left:50%;top:0;bottom:0;width:3px;background:#0f172a;transform:translateX(-50%);"></div>
                <div style="position:absolute;top:50%;left:0;right:0;height:3px;background:#0f172a;transform:translateY(-50%);"></div>
              </div>
            </div>

            <!-- 6 pequeños detalles pixel-art pegados en la pared -->
            <img src="${RUTA_BASE}/deco_calendario.png" alt="" class="kits-pixel" style="position:absolute;left:16px;top:72px;height:38px;width:auto;pointer-events:none;" />
            <img src="${RUTA_BASE}/deco_postit_amarillo.png" alt="" class="kits-pixel" style="position:absolute;left:22px;top:124px;height:30px;width:auto;pointer-events:none;" />
            <img src="${RUTA_BASE}/deco_dibujo.png" alt="" class="kits-pixel" style="position:absolute;left:142px;top:16px;height:40px;width:auto;pointer-events:none;" />
            <img src="${RUTA_BASE}/deco_mapa.png" alt="" class="kits-pixel" style="position:absolute;right:138px;top:14px;height:42px;width:auto;pointer-events:none;" />
            <img src="${RUTA_BASE}/deco_tabla.png" alt="" class="kits-pixel" style="position:absolute;right:18px;top:70px;height:38px;width:auto;pointer-events:none;" />
            <img src="${RUTA_BASE}/deco_postit_verde.png" alt="" class="kits-pixel" style="position:absolute;right:24px;top:124px;height:28px;width:auto;pointer-events:none;" />
          </div>

          <!-- Piso cálido donde se apoyan de verdad las patas de los 3 estantes -->
          <div style="position:absolute;top:221px;left:0;right:0;bottom:0;background:repeating-linear-gradient(90deg,#f5ead3 0px,#f5ead3 56px,#eadbb7 56px,#eadbb7 58px),linear-gradient(180deg,#e7d6b0 0%,#f5ead3 45%);z-index:0;">
            <!-- Líneas horizontales suaves para dar profundidad al piso -->
            <div style="position:absolute;top:42px;left:0;right:0;height:2px;background:rgba(120,90,45,0.16);"></div>
            <div style="position:absolute;top:92px;left:0;right:0;height:2px;background:rgba(120,90,45,0.16);"></div>
          </div>

          <!-- Toast de feedback flotante -->
          <div id="kits-toast-slot" style="position:absolute;top:64px;left:0;right:0;z-index:35;pointer-events:none;"></div>

          <!-- 3 Estantes de pie, con las patas apoyadas SOBRE el piso (delante del zócalo) -->
          <div style="position:relative;z-index:4;display:grid;grid-template-columns:repeat(3,1fr);gap:14px;padding:0 72px 0 26px;margin-bottom:84px;align-items:end;">
            ${renderizarEstanteHtml('ods-3', 'Salud y Bienestar', 'ODS<br/>3', '#159960', '1')}
            ${renderizarEstanteHtml('ods-10', 'Apoyo Social', 'ODS<br/>10', '#ffd43b', '2')}
            ${renderizarEstanteHtml('descartar', 'Descartar', 'NO<br/>APTO', '#dc2626', '3')}
          </div>

          <!-- Personaje animado caminando sobre el piso frente a los estantes -->
          <div
            id="kits-pj-wrap"
            style="position:absolute;bottom:14px;left:${pjX}%;transform:translate(-50%, ${pjY}px);z-index:10;display:flex;flex-direction:column;align-items:center;pointer-events:none;"
          >
            <img
              id="kits-pj-carry"
              src="${pjLlevaProducto ?? ''}"
              alt=""
              class="kits-pixel"
              style="display:${pjLlevaProducto ? 'block' : 'none'};position:absolute;top:-54px;width:48px;height:48px;object-fit:contain;filter:drop-shadow(0 4px 3px rgba(0,0,0,0.38));z-index:12;"
            />
            <div style="position:absolute;bottom:0;width:44px;height:12px;background:rgba(15,23,42,0.32);border-radius:999px;"></div>
            <div
              id="kits-pj-sprite"
              class="kits-pj-sprite"
              style="background-image:url('${personaje.rutaWalkPng}');background-position:${-(pjFrame % 4) * 64}px ${FILA_SPRITE_Y[pjDir]}px;"
            ></div>
          </div>

          <!-- Contadores discretos sobre el piso -->
          <div style="position:absolute;left:14px;bottom:10px;background:rgba(15,23,42,0.9);border:2px solid #eab308;border-radius:7px;padding:4px 10px;font-size:11.5px;font-weight:800;color:#fde047;z-index:3;">
            Pendientes: ${restantes}
          </div>
          <div style="position:absolute;right:14px;bottom:10px;background:rgba(15,23,42,0.9);border:2px solid #eab308;border-radius:7px;padding:4px 10px;font-size:11.5px;font-weight:800;color:#fde047;z-index:3;">
            ${resumenParcial.aciertos} aciertos · ${resumenParcial.monedasGanadas} monedas
          </div>
        </div>

        <!-- Mesón grande de madera con la pila GRANDE de cajas a la izquierda y la caja actual SIEMPRE centrada -->
        <div style="position:relative;background:repeating-linear-gradient(0deg,#8f5b31 0px,#8f5b31 24px,#7e4f2a 24px,#7e4f2a 26px);border-top:8px solid #4d2e14;padding:12px 22px 14px;box-shadow:inset 0 6px 0 rgba(255,220,170,0.2);display:flex;justify-content:space-between;align-items:center;min-height:186px;z-index:12;">
          <!-- Pila de cajas pendientes (GRANDE y sobresaliendo un poco del mesón) -->
          <div style="position:relative;width:270px;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;gap:4px;margin-top:-74px;z-index:14;pointer-events:none;">
            <img
              src="${RUTA_BASE}/caja_pila.png"
              alt="Cajas recibidas"
              class="kits-pixel"
              style="height:${restantes > 0 ? 196 : 64}px;width:auto;object-fit:contain;opacity:${
                restantes > 0 ? 1 : 0.25
              };filter:drop-shadow(0 10px 8px rgba(0,0,0,0.5));transition:height 0.25s ease, opacity 0.25s ease;"
            />
            <span style="font-size:11.5px;font-weight:800;color:#fef08a;background:rgba(15,23,42,0.92);border:1.5px solid #eab308;padding:3px 11px;border-radius:6px;">
              Acopio pendiente: ${restantes}
            </span>
          </div>

          <!-- Caja actual (SIEMPRE centrada exactamente en 50%, igual que el personaje) -->
          <div style="position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;align-items:center;justify-content:center;z-index:15;">
            ${contenidoEstacionCaja}
          </div>

          <!-- Acceso rápido a teclas 1 / 2 / 3 -->
          <div style="width:180px;display:flex;flex-direction:column;gap:6px;z-index:16;">
            <button type="button" data-btn-estante="ods-3" ${
              estado !== 'caja-abierta' ? 'disabled' : ''
            } style="font-family:inherit;background:#159960;color:#fff;border:2px solid #0a5232;border-radius:8px;padding:6px 10px;font-size:11.5px;font-weight:800;cursor:${
              estado === 'caja-abierta' ? 'pointer' : 'default'
            };opacity:${estado === 'caja-abierta' ? 1 : 0.55};">
              [1] Salud (ODS 3)
            </button>
            <button type="button" data-btn-estante="ods-10" ${
              estado !== 'caja-abierta' ? 'disabled' : ''
            } style="font-family:inherit;background:#ffd43b;color:#0f172a;border:2px solid #0f172a;border-radius:8px;padding:6px 10px;font-size:11.5px;font-weight:800;cursor:${
              estado === 'caja-abierta' ? 'pointer' : 'default'
            };opacity:${estado === 'caja-abierta' ? 1 : 0.55};">
              [2] Social (ODS 10)
            </button>
            <button type="button" data-btn-estante="descartar" ${
              estado !== 'caja-abierta' ? 'disabled' : ''
            } style="font-family:inherit;background:#dc2626;color:#fff;border:2px solid #7f1d1d;border-radius:8px;padding:6px 10px;font-size:11.5px;font-weight:800;cursor:${
              estado === 'caja-abierta' ? 'pointer' : 'default'
            };opacity:${estado === 'caja-abierta' ? 1 : 0.55};">
              [3] Descartar
            </button>
          </div>
        </div>

        <!-- Overlay de Intro -->
        ${
          estado === 'intro'
            ? `<div style="position:absolute;inset:0;background:rgba(5,32,56,0.78);display:flex;align-items:center;justify-content:center;padding:16px;z-index:40;">
                <div style="background-color:#0b7bc1;border:3px solid #ffffff;border-radius:16px;max-width:520px;width:100%;padding:20px;color:#ffffff;text-align:center;box-shadow:0 20px 50px rgba(0,0,0,0.55);">
                  <h4 style="margin:0 0 8px;font-size:21px;color:#ffd43b;">Jornada de Acopio Solidario</h4>
                  <p style="margin:0 0 14px;font-size:13.5px;line-height:1.5;color:#ffffff;">
                    Inspirado en las jornadas reales de <strong>Desarrollo Estudiantil</strong> tras el doble terremoto en Venezuela. Haz clic en cada caja que llega al mesón para abrirla y lleva el producto al estante correcto.
                  </p>
                  <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:14px;font-size:12px;">
                    <div style="background:#053b5e;border:2px solid #159960;border-radius:9px;padding:8px;">
                      <strong style="color:#4ade80;">Salud (ODS 3)</strong><br/>Agua, higiene y botiquín limpios
                    </div>
                    <div style="background:#053b5e;border:2px solid #ffd43b;border-radius:9px;padding:8px;">
                      <strong style="color:#ffd43b;">Social (ODS 10)</strong><br/>Alimentos, ropa, zapatos y cobija
                    </div>
                    <div style="background:#053b5e;border:2px solid #ef4444;border-radius:9px;padding:8px;">
                      <strong style="color:#fca5a5;">Descartar</strong><br/>Rotos, abiertos, sucios o con moscas
                    </div>
                  </div>
                  <div style="font-size:12px;color:#d8f1ff;margin-bottom:14px;">
                    Sin reloj · <strong>10 pts y 10 monedas</strong> por acierto (+20 bono en 12/12).
                  </div>
                  <button type="button" id="kits-btn-iniciar" style="font-family:inherit;background-color:#159960;color:#ffffff;border:2px solid #0a5232;border-bottom:4px solid #0a5232;border-radius:10px;padding:11px 24px;font-weight:800;font-size:14.5px;cursor:pointer;">
                    Comenzar jornada
                  </button>
                </div>
              </div>`
            : ''
        }

        <!-- Overlay de Resumen Final -->
        ${
          estado === 'resumen'
            ? (() => {
                const resumen = calcularResumenRondaKits(resultados);
                const perfecto = resumen.aciertos === resumen.totalDonaciones;
                return `<div style="position:absolute;inset:0;background:rgba(5,32,56,0.78);display:flex;align-items:center;justify-content:center;padding:16px;z-index:40;">
                  <div style="background-color:#0b7bc1;border:3px solid #ffffff;border-radius:16px;max-width:500px;width:100%;padding:20px;color:#ffffff;box-shadow:0 20px 50px rgba(0,0,0,0.55);display:flex;flex-direction:column;gap:12px;">
                    <div style="text-align:center;">
                      <div style="font-size:11.5px;font-weight:800;color:#ffd43b;text-transform:uppercase;letter-spacing:0.6px;">
                        ${perfecto ? 'Estantes llenos — Clasificación Perfecta' : 'Los 3 estantes quedaron completos'}
                      </div>
                      <h4 style="margin:4px 0 0;font-size:24px;color:#ffffff;">
                        ${resumen.aciertos} / ${resumen.totalDonaciones} aciertos (${resumen.precisionPorcentaje}%)
                      </h4>
                    </div>

                    <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;text-align:center;">
                      <div style="background:#053b5e;border:2px solid #159960;border-radius:10px;padding:8px;">
                        <div style="font-size:18px;font-weight:800;color:#4ade80;">${resumen.aciertosOds3}/${CUOTA_POR_ESTANTE}</div>
                        <div style="font-size:11px;color:#d8f1ff;font-weight:700;">ODS 3</div>
                      </div>
                      <div style="background:#053b5e;border:2px solid #ffd43b;border-radius:10px;padding:8px;">
                        <div style="font-size:18px;font-weight:800;color:#ffd43b;">${resumen.aciertosOds10}/${CUOTA_POR_ESTANTE}</div>
                        <div style="font-size:11px;color:#d8f1ff;font-weight:700;">ODS 10</div>
                      </div>
                      <div style="background:#053b5e;border:2px solid #ef4444;border-radius:10px;padding:8px;">
                        <div style="font-size:18px;font-weight:800;color:#fca5a5;">${resumen.aciertosDescarte}/${CUOTA_POR_ESTANTE}</div>
                        <div style="font-size:11px;color:#d8f1ff;font-weight:700;">Descarte</div>
                      </div>
                    </div>

                    <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;text-align:center;">
                      <div style="background:#053b5e;border:2px solid #63c2ff;border-radius:10px;padding:10px;">
                        <div style="font-size:21px;font-weight:800;">${resumen.puntajeTotal} pts</div>
                        <div style="font-size:11px;color:#d8f1ff;">Puntaje total</div>
                      </div>
                      <div style="background:#053b5e;border:2px solid #ffd43b;border-radius:10px;padding:10px;">
                        <div style="font-size:21px;font-weight:800;color:#ffd43b;">+${resumen.monedasGanadas} monedas</div>
                        <div style="font-size:11px;color:#d8f1ff;">${perfecto ? 'Incluye bono +20' : '10 por acierto'}</div>
                      </div>
                    </div>

                    <div style="background:#053b5e;border:1.5px solid #63c2ff;border-radius:9px;padding:8px 12px;font-size:12px;text-align:center;font-weight:600;">
                      ${escaparHtml(estadoAcreditacion)}
                    </div>

                    <div style="display:flex;justify-content:center;gap:10px;">
                      <button type="button" id="kits-btn-rejugar" style="font-family:inherit;background-color:#159960;color:#ffffff;border:2px solid #0a5232;border-bottom:4px solid #0a5232;border-radius:10px;padding:9px 18px;font-weight:800;font-size:13px;cursor:pointer;">
                        Jugar otra ronda
                      </button>
                      <button type="button" id="kits-btn-salir" style="font-family:inherit;background-color:#053b5e;color:#ffffff;border:2px solid #ffffff;border-radius:10px;padding:9px 18px;font-weight:800;font-size:13px;cursor:pointer;">
                        Volver a la sala
                      </button>
                    </div>
                  </div>
                </div>`;
              })()
            : ''
        }
      </div>
    `;
  };

  const renderizar = (): void => {
    overlay.style.background = 'rgba(8,10,14,0.9)';
    overlay.innerHTML = `
      <div style="width:1050px;max-width:98vw;max-height:95vh;background:#161311;border:4px solid #3f3831;box-shadow:0 24px 60px rgba(0,0,0,0.75),inset 0 0 0 2px #0c0a09;border-radius:10px;display:flex;flex-direction:column;overflow:hidden;position:relative;">
        <div style="display:flex;justify-content:space-between;align-items:center;padding:8px 14px;background:#1c1917;border-bottom:4px solid #0c0a09;gap:12px;">
          <div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap;">
            <span style="background:rgba(15,23,42,0.95);color:#fde047;border:2px solid #eab308;border-radius:7px;padding:4px 11px;font-size:12.5px;font-weight:800;">
              Kits Solidarios UCAB — Centro de Acopio
            </span>
            <span style="color:#d6d3d1;font-size:12px;font-weight:600;">
              ODS 3 (Salud y Bienestar) y ODS 10 (Reducción de Desigualdades)
            </span>
          </div>
          <button
            type="button"
            id="kits-btn-cerrar"
            aria-label="Cerrar minijuego"
            style="background:#292524;border:2px solid #57534e;color:#f5f5f4;border-radius:7px;padding:4px 11px;font-weight:800;cursor:pointer;"
          >
            ✕
          </button>
        </div>
        ${renderizarEscenario()}
      </div>
    `;

    renderizarSoloToast();

    overlay.querySelector('#kits-btn-cerrar')?.addEventListener('click', cerrar);
    overlay.querySelector('#kits-btn-salir')?.addEventListener('click', cerrar);
    overlay.querySelector('#kits-btn-iniciar')?.addEventListener('click', iniciarRonda);
    overlay.querySelector('#kits-btn-rejugar')?.addEventListener('click', iniciarRonda);

    overlay.querySelector('#kits-caja-cerrada')?.addEventListener('click', abrirCajaActual);
    overlay
      .querySelector('#kits-producto-actual')
      ?.addEventListener('pointerdown', (ev) => iniciarArrastreProducto(ev as PointerEvent));

    overlay.querySelectorAll<HTMLElement>('[data-estante-zona]').forEach((el) => {
      el.addEventListener('click', () => {
        if (estado !== 'caja-abierta') return;
        const cat = el.dataset.estanteZona as CategoriaAcopio;
        void clasificarProducto(cat);
      });
    });

    overlay.querySelectorAll<HTMLButtonElement>('[data-btn-estante]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (estado !== 'caja-abierta') return;
        const cat = btn.dataset.btnEstante as CategoriaAcopio;
        void clasificarProducto(cat);
      });
    });
  };

  overlay.addEventListener('click', (ev) => {
    if (ev.target === overlay) cerrar();
  });

  // Inicializa una ronda visible de fondo ya desde la pantalla de intro
  cola = seleccionarRondaDonaciones(CATALOGO_DONACIONES, CUOTA_POR_ESTANTE);

  document.body.appendChild(overlay);
  renderizar();
}

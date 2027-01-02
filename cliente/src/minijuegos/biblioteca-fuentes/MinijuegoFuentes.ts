import { SALAS_ACTIVAS } from '../../../../compartido/constantes/salas';
import { RespuestaApi } from '../../../../compartido/tipos/red';
import { busEventos } from '../../red/BusEventos';
import {
  CATALOGO_FUENTES,
  CODIGO_MINIJUEGO_FUENTES,
  FuenteAcademica,
  TOTAL_FUENTES_POR_PARTIDA,
} from './datosFuentes';
import {
  calcularResumenPartida,
  evaluarRespuesta,
  filtrarResultados,
  ResultadoEvaluacion,
  ResumenPartidaFuentes,
  seleccionarFuentesParaPartida,
} from './logicaFuncional';

// Respuesta esperada de POST /api/inventario/recompensa
interface DatosRecompensaApi {
  readonly monedasTotales: number;
}

// Estado visual de la acreditación en el resumen final
interface EstadoRecompensa {
  readonly tipo: 'enviando' | 'ok' | 'invitado' | 'error';
  readonly mensaje: string;
}

// Envía el puntaje y las monedas ganadas al servidor usando la ruta protegida por JWT
async function acreditarRecompensaFuentes(
  apiUrl: string,
  tokenJwt: string | null,
  resumen: ResumenPartidaFuentes
): Promise<EstadoRecompensa> {
  if (!tokenJwt) {
    return {
      tipo: 'invitado',
      mensaje: 'Modo práctica: inicia sesión para guardar tu puntaje y recibir monedas ODS.',
    };
  }

  try {
    const respuesta = await fetch(`${apiUrl}/api/inventario/recompensa`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenJwt}`,
      },
      body: JSON.stringify({
        salaId: SALAS_ACTIVAS.BIBLIOTECA_P2,
        minijuegoCodigo: CODIGO_MINIJUEGO_FUENTES,
        puntaje: resumen.puntaje,
        monedasGanadas: resumen.monedasGanadas,
      }),
    });

    const json = (await respuesta.json()) as RespuestaApi<DatosRecompensaApi>;

    if (!respuesta.ok || !json.exito || !json.datos) {
      return {
        tipo: 'error',
        mensaje: `No se pudo acreditar la recompensa: ${json.mensaje ?? 'Error del servidor.'}`,
      };
    }

    // Actualiza al instante el contador de monedas en la barra superior del juego
    busEventos.emitir('monedas:actualizadas', json.datos.monedasTotales);

    return {
      tipo: 'ok',
      mensaje: `Recompensa acreditada: +${resumen.monedasGanadas} monedas (saldo total: 🪙 ${json.datos.monedasTotales}).`,
    };
  } catch {
    return {
      tipo: 'error',
      mensaje: 'Error de conexión con el servidor al intentar acreditar las monedas.',
    };
  }
}

// Opciones para abrir el modal del minijuego (compatible con la NPC Guía y con main.ts)
export interface OpcionesMinijuegoFuentes {
  apiUrl: string;
  tokenJwt: string | null;
  onCerrar?: () => void;
  onFinalizarPartida?: (resumen: ResumenPartidaFuentes) => void;
}

const ID_MODAL_FUENTES = 'modal-minijuego-fuentes';

// Crea un botón con estilo plano reutilizable para no repetir código
function crearBoton(
  texto: string,
  colorFondo: string,
  colorTexto: string = '#ffffff'
): HTMLButtonElement {
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = texto;
  boton.style.cssText = `font-family:inherit;background-color:${colorFondo};color:${colorTexto};border:2px solid #ffffff;border-radius:10px;padding:10px 16px;font-weight:800;font-size:13.5px;cursor:pointer;`;
  return boton;
}

// Crea una tarjeta con cabecera de información rápida de la fuente
function crearDatoFicha(etiqueta: string, valor: string): HTMLDivElement {
  const fila = document.createElement('div');
  fila.style.cssText = 'font-size:12.5px;color:#d8f1ff;line-height:1.4;';

  const nombre = document.createElement('strong');
  nombre.textContent = `${etiqueta}: `;
  nombre.style.color = '#ffd43b';

  const contenido = document.createElement('span');
  contenido.textContent = valor;

  fila.appendChild(nombre);
  fila.appendChild(contenido);
  return fila;
}

// Abre el modal interactivo del minijuego ODS 4: Detector de Fuentes Académicas
export function abrirMinijuegoFuentes(opciones: OpcionesMinijuegoFuentes): void {
  // Si ya estaba abierto, lo cerramos primero para no duplicar modales
  document.getElementById(ID_MODAL_FUENTES)?.remove();

  const overlay = document.createElement('div');
  overlay.id = ID_MODAL_FUENTES;
  // Este atributo pausa el movimiento con teclado en Jugador.ts mientras juegas
  overlay.setAttribute('data-modal-activo', 'true');
  overlay.style.cssText =
    "position:fixed;inset:0;background-color:rgba(5,59,94,0.88);display:flex;align-items:center;justify-content:center;z-index:5000;padding:16px;font-family:'Plus Jakarta Sans','Segoe UI',system-ui,sans-serif;";

  const tarjeta = document.createElement('div');
  tarjeta.style.cssText =
    'background-color:#0b7bc1;color:#ffffff;border:3px solid #ffffff;border-radius:16px;max-width:680px;width:100%;max-height:90vh;overflow-y:auto;padding:22px;';

  overlay.appendChild(tarjeta);
  document.body.appendChild(overlay);

  // Estado local de la partida actual
  let fuentesPartida: readonly FuenteAcademica[] = [];
  let indiceActual = 0;
  let resultados: readonly ResultadoEvaluacion[] = [];
  let soloErroresResumen = false;
  let recompensaEnviada = false;
  let estadoRecompensa: EstadoRecompensa = {
    tipo: 'enviando',
    mensaje: 'Acreditando recompensa...',
  };
  let modalCerrado = false;

  const cerrarModal = (): void => {
    modalCerrado = true;
    overlay.remove();
    if (opciones.onCerrar) {
      opciones.onCerrar();
    }
  };

  // Arma la cabecera común con título y botón para salir
  const crearCabecera = (subtitulo: string): HTMLDivElement => {
    const cabecera = document.createElement('div');
    cabecera.style.cssText =
      'display:flex;justify-content:space-between;align-items:flex-start;gap:12px;border-bottom:2px solid #63c2ff;padding-bottom:12px;margin-bottom:16px;';

    const textos = document.createElement('div');
    const titulo = document.createElement('h2');
    titulo.textContent = '📖 Detector de Fuentes Académicas';
    titulo.style.cssText = 'margin:0;font-size:20px;color:#ffffff;';

    const info = document.createElement('p');
    info.textContent = subtitulo;
    info.style.cssText = 'margin:4px 0 0;font-size:13px;color:#d8f1ff;';

    textos.appendChild(titulo);
    textos.appendChild(info);

    const btnCerrar = crearBoton('✕', '#053b5e');
    btnCerrar.style.padding = '6px 12px';
    btnCerrar.addEventListener('click', cerrarModal);

    cabecera.appendChild(textos);
    cabecera.appendChild(btnCerrar);
    return cabecera;
  };

  // 1. Pantalla inicial con explicación breve y botón de inicio
  const renderizarInicio = (): void => {
    tarjeta.innerHTML = '';
    tarjeta.appendChild(crearCabecera('ODS 4 — Educación de Calidad · Biblioteca Piso 2'));

    const caja = document.createElement('div');
    caja.style.cssText =
      'background-color:#07598c;border:2px solid #63c2ff;border-radius:12px;padding:16px;margin-bottom:16px;line-height:1.5;font-size:13.5px;';

    const descripcion = document.createElement('p');
    descripcion.textContent = `Analiza ${TOTAL_FUENTES_POR_PARTIDA} fuentes y decide si son académicamente confiables o no confiables. Fíjate en el autor, la fecha, el origen y las referencias.`;
    descripcion.style.margin = '0 0 10px';

    const avisoSesion = document.createElement('p');
    if (opciones.tokenJwt) {
      avisoSesion.textContent =
        'Sesión activa: al terminar la partida podrás acreditar tus monedas ODS.';
      avisoSesion.style.color = '#ffd43b';
    } else {
      avisoSesion.textContent =
        'Modo práctica (invitado): inicia sesión para guardar tu puntaje y ganar monedas.';
      avisoSesion.style.color = '#fde68a';
    }
    avisoSesion.style.cssText += 'margin:0;font-size:12.5px;font-weight:700;';

    caja.appendChild(descripcion);
    caja.appendChild(avisoSesion);

    const acciones = document.createElement('div');
    acciones.style.cssText = 'display:flex;justify-content:flex-end;gap:10px;';

    const btnSalir = crearBoton('Cerrar', '#053b5e');
    btnSalir.addEventListener('click', cerrarModal);

    const btnIniciar = crearBoton('Comenzar partida', '#159960');
    btnIniciar.addEventListener('click', () => {
      iniciarPartida();
    });

    acciones.appendChild(btnSalir);
    acciones.appendChild(btnIniciar);

    tarjeta.appendChild(caja);
    tarjeta.appendChild(acciones);
  };

  // 2. Inicia una partida nueva tomando una selección aleatoria sin mutar el catálogo
  const iniciarPartida = (): void => {
    fuentesPartida = seleccionarFuentesParaPartida(CATALOGO_FUENTES, TOTAL_FUENTES_POR_PARTIDA);
    indiceActual = 0;
    resultados = [];
    soloErroresResumen = false;
    recompensaEnviada = false;
    estadoRecompensa = {
      tipo: 'enviando',
      mensaje: 'Acreditando recompensa...',
    };
    renderizarFuenteActual();
  };

  // 3. Muestra la fuente actual y los botones para evaluarla
  const renderizarFuenteActual = (ultimoResultado?: ResultadoEvaluacion): void => {
    const fuente = fuentesPartida[indiceActual];
    if (!fuente) {
      renderizarResumen();
      return;
    }

    const progreso = `Fuente ${indiceActual + 1} de ${fuentesPartida.length}`;
    tarjeta.innerHTML = '';
    tarjeta.appendChild(crearCabecera(progreso));

    // Ficha visual de la fuente
    const ficha = document.createElement('div');
    ficha.style.cssText =
      'background-color:#053b5e;border:2px solid #63c2ff;border-radius:12px;padding:16px;display:flex;flex-direction:column;gap:8px;margin-bottom:14px;';

    const tituloFuente = document.createElement('h3');
    tituloFuente.textContent = fuente.titulo;
    tituloFuente.style.cssText = 'margin:0 0 4px;font-size:16.5px;color:#ffffff;';

    const resumen = document.createElement('p');
    resumen.textContent = fuente.resumen;
    resumen.style.cssText =
      'margin:6px 0;font-size:13px;color:#f1f5f9;background-color:#07598c;padding:10px;border-radius:8px;line-height:1.45;';

    const listaPistas = document.createElement('ul');
    listaPistas.style.cssText = 'margin:4px 0 0;padding-left:18px;font-size:12.5px;color:#d8f1ff;';

    for (const pista of fuente.pistas) {
      const item = document.createElement('li');
      item.textContent = pista;
      listaPistas.appendChild(item);
    }

    ficha.appendChild(tituloFuente);
    ficha.appendChild(crearDatoFicha('Autor', fuente.autor));
    ficha.appendChild(crearDatoFicha('Fecha', fuente.fecha));
    ficha.appendChild(crearDatoFicha('Origen', fuente.origen));
    ficha.appendChild(resumen);
    ficha.appendChild(listaPistas);

    tarjeta.appendChild(ficha);

    // Si todavía no respondió, mostramos los 2 botones de decisión
    if (!ultimoResultado) {
      const acciones = document.createElement('div');
      acciones.style.cssText = 'display:flex;justify-content:center;gap:12px;flex-wrap:wrap;';

      const btnConfiable = crearBoton('✅ Fuente confiable', '#159960');
      btnConfiable.addEventListener('click', () => {
        responderFuente(true);
      });

      const btnNoConfiable = crearBoton('❌ No confiable', '#b91c1c');
      btnNoConfiable.addEventListener('click', () => {
        responderFuente(false);
      });

      acciones.appendChild(btnConfiable);
      acciones.appendChild(btnNoConfiable);
      tarjeta.appendChild(acciones);
    } else {
      // Si ya respondió, mostramos retroalimentación educativa y botón siguiente
      const cajaFeedback = document.createElement('div');
      cajaFeedback.style.cssText = `background-color:${
        ultimoResultado.acierto ? '#14532d' : '#7f1d1d'
      };border:2px solid #ffffff;border-radius:10px;padding:12px;margin-bottom:14px;font-size:13px;line-height:1.45;`;

      const tituloFeedback = document.createElement('strong');
      tituloFeedback.textContent = ultimoResultado.acierto
        ? '¡Correcto! '
        : 'Respuesta incorrecta. ';
      tituloFeedback.style.color = '#ffd43b';

      const textoFeedback = document.createElement('span');
      textoFeedback.textContent = fuente.explicacion;

      cajaFeedback.appendChild(tituloFeedback);
      cajaFeedback.appendChild(textoFeedback);

      const acciones = document.createElement('div');
      acciones.style.cssText = 'display:flex;justify-content:flex-end;';

      const esUltima = indiceActual === fuentesPartida.length - 1;
      const btnSiguiente = crearBoton(
        esUltima ? 'Ver resumen final' : 'Siguiente fuente →',
        '#ffd43b',
        '#0f172a'
      );
      btnSiguiente.addEventListener('click', () => {
        indiceActual += 1;
        renderizarFuenteActual();
      });

      acciones.appendChild(btnSiguiente);
      tarjeta.appendChild(cajaFeedback);
      tarjeta.appendChild(acciones);
    }
  };

  // Registra la evaluación usando la función pura evaluarRespuesta
  const responderFuente = (seleccionConfiable: boolean): void => {
    const fuente = fuentesPartida[indiceActual];
    if (!fuente) {
      return;
    }

    const resultado = evaluarRespuesta(fuente, seleccionConfiable);
    resultados = [...resultados, resultado];
    renderizarFuenteActual(resultado);
  };

  // 4. Pantalla final con estadísticas, acreditación de recompensa, filtro de errores y botones
  const renderizarResumen = (esPrimeraVez: boolean = true): void => {
    const resumen = calcularResumenPartida(resultados);

    if (esPrimeraVez && opciones.onFinalizarPartida) {
      opciones.onFinalizarPartida(resumen);
    }

    // Enviamos la recompensa una sola vez por partida (cambiar filtros no vuelve a acreditar)
    if (esPrimeraVez && !recompensaEnviada) {
      recompensaEnviada = true;
      estadoRecompensa = {
        tipo: opciones.tokenJwt ? 'enviando' : 'invitado',
        mensaje: opciones.tokenJwt
          ? 'Guardando puntaje y acreditando monedas...'
          : 'Modo práctica: inicia sesión para guardar tu puntaje y recibir monedas ODS.',
      };

      void acreditarRecompensaFuentes(opciones.apiUrl, opciones.tokenJwt, resumen).then(
        (nuevoEstado) => {
          estadoRecompensa = nuevoEstado;
          if (!modalCerrado && indiceActual >= fuentesPartida.length) {
            renderizarResumen(false);
          }
        }
      );
    }

    tarjeta.innerHTML = '';
    tarjeta.appendChild(crearCabecera(`Resultado final — ${resumen.calificacion}`));

    // Aviso del estado de acreditación en el servidor
    const cajaRecompensa = document.createElement('div');
    let colorFondoAviso = '#07598c';
    if (estadoRecompensa.tipo === 'ok') {
      colorFondoAviso = '#14532d';
    } else if (estadoRecompensa.tipo === 'error') {
      colorFondoAviso = '#7f1d1d';
    }
    cajaRecompensa.textContent = estadoRecompensa.mensaje;
    cajaRecompensa.style.cssText = `background-color:${colorFondoAviso};border:1.5px solid #ffffff;border-radius:10px;padding:9px 12px;margin-bottom:12px;font-size:12.5px;font-weight:700;text-align:center;`;
    tarjeta.appendChild(cajaRecompensa);

    // Cuadro de métricas principales
    const metricas = document.createElement('div');
    metricas.style.cssText =
      'display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:14px;';

    const crearMetrica = (etiqueta: string, valor: string): HTMLDivElement => {
      const caja = document.createElement('div');
      caja.style.cssText =
        'background-color:#053b5e;border:1.5px solid #63c2ff;border-radius:10px;padding:10px;text-align:center;';

      const numero = document.createElement('div');
      numero.textContent = valor;
      numero.style.cssText = 'font-size:18px;font-weight:800;color:#ffd43b;';

      const nombre = document.createElement('div');
      nombre.textContent = etiqueta;
      nombre.style.cssText = 'font-size:11.5px;color:#d8f1ff;margin-top:2px;';

      caja.appendChild(numero);
      caja.appendChild(nombre);
      return caja;
    };

    metricas.appendChild(crearMetrica('Aciertos', `${resumen.aciertos}/${resumen.totalEvaluadas}`));
    metricas.appendChild(crearMetrica('Precisión', `${resumen.porcentajeAcierto}%`));
    metricas.appendChild(crearMetrica('Puntaje', `${resumen.puntaje}`));
    metricas.appendChild(crearMetrica('Monedas', `🪙 ${resumen.monedasGanadas}`));

    tarjeta.appendChild(metricas);

    // Detalle del bono si hubo racha o partida perfecta
    const detalleBono = document.createElement('p');
    detalleBono.style.cssText = 'margin:0 0 12px;font-size:12.5px;color:#d8f1ff;text-align:center;';
    detalleBono.textContent = `Racha máxima: ${resumen.rachaMaxima} · Bono de racha: +${resumen.bonoRacha} pts`;
    tarjeta.appendChild(detalleBono);

    // Filtro puro para revisar todas las respuestas o solo los errores
    const barraFiltro = document.createElement('div');
    barraFiltro.style.cssText = 'display:flex;gap:8px;margin-bottom:10px;';

    const btnTodas = crearBoton(
      `Todas (${resultados.length})`,
      soloErroresResumen ? '#053b5e' : '#0284c7'
    );
    btnTodas.style.padding = '6px 12px';
    btnTodas.style.fontSize = '12px';
    btnTodas.addEventListener('click', () => {
      soloErroresResumen = false;
      renderizarResumen(false);
    });

    const btnErrores = crearBoton(
      `Solo errores (${resumen.errores})`,
      soloErroresResumen ? '#b91c1c' : '#053b5e'
    );
    btnErrores.style.padding = '6px 12px';
    btnErrores.style.fontSize = '12px';
    btnErrores.addEventListener('click', () => {
      soloErroresResumen = true;
      renderizarResumen(false);
    });

    barraFiltro.appendChild(btnTodas);
    barraFiltro.appendChild(btnErrores);
    tarjeta.appendChild(barraFiltro);

    // Lista filtrada de resultados
    const lista = document.createElement('div');
    lista.style.cssText =
      'display:flex;flex-direction:column;gap:8px;max-height:190px;overflow-y:auto;margin-bottom:16px;';

    const resultadosMostrados = filtrarResultados(resultados, soloErroresResumen);

    if (resultadosMostrados.length === 0) {
      const vacio = document.createElement('div');
      vacio.textContent = '¡No cometiste ningún error en esta partida!';
      vacio.style.cssText =
        'background-color:#14532d;border-radius:8px;padding:10px;text-align:center;font-size:13px;';
      lista.appendChild(vacio);
    } else {
      for (const item of resultadosMostrados) {
        const fila = document.createElement('div');
        fila.style.cssText = `background-color:#053b5e;border-left:4px solid ${
          item.acierto ? '#22c55e' : '#ef4444'
        };border-radius:6px;padding:8px 10px;font-size:12.5px;`;

        const cabeceraFila = document.createElement('strong');
        cabeceraFila.textContent = `${item.acierto ? '✅' : '❌'} ${item.fuente.titulo}`;

        const explicacionFila = document.createElement('div');
        explicacionFila.textContent = item.fuente.explicacion;
        explicacionFila.style.cssText = 'color:#d8f1ff;margin-top:3px;font-size:12px;';

        fila.appendChild(cabeceraFila);
        fila.appendChild(explicacionFila);
        lista.appendChild(fila);
      }
    }

    tarjeta.appendChild(lista);

    // Botones finales
    const acciones = document.createElement('div');
    acciones.style.cssText = 'display:flex;justify-content:flex-end;gap:10px;';

    const btnReintentar = crearBoton('Jugar de nuevo', '#159960');
    btnReintentar.addEventListener('click', () => {
      iniciarPartida();
    });

    const btnSalir = crearBoton('Cerrar', '#053b5e');
    btnSalir.addEventListener('click', cerrarModal);

    acciones.appendChild(btnReintentar);
    acciones.appendChild(btnSalir);
    tarjeta.appendChild(acciones);
  };

  renderizarInicio();
}

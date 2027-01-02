import Phaser from 'phaser';
import { Posicion2D } from '../../../compartido/tipos/juego';

const DURACION_BURBUJA_MS = 4500;
const ANCHO_MAXIMO_TEXTO = 200;
const MARGEN_HORIZONTAL = 12;
const MARGEN_VERTICAL = 7;
const RADIO_ESQUINA = 10;
const ALTO_COLITA = 8;
const DESPLAZAMIENTO_Y = -82;
const MAX_CARACTERES_BURBUJA = 90;

// Recorta mensajes muy largos para que la burbuja no tape toda la pantalla
function recortarTextoBurbuja(texto: string): string {
  const limpio = texto.trim();

  if (limpio.length <= MAX_CARACTERES_BURBUJA) {
    return limpio;
  } else {
    return `${limpio.slice(0, MAX_CARACTERES_BURBUJA - 3)}...`;
  }
}

// 1. Burbuja flotante temporal dibujada encima de un avatar en Phaser 3
export class BurbujaChat extends Phaser.GameObjects.Container {
  private readonly fondo: Phaser.GameObjects.Graphics;
  private readonly textoObj: Phaser.GameObjects.Text;
  private temporizador?: Phaser.Time.TimerEvent;

  constructor(scene: Phaser.Scene, x: number = 0, y: number = 0) {
    super(scene, x, y);

    this.fondo = scene.add.graphics();
    this.textoObj = scene.add
      .text(0, 0, '', {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#0f172a',
        align: 'center',
        wordWrap: { width: ANCHO_MAXIMO_TEXTO },
        resolution: 2,
      })
      .setOrigin(0.5, 1);

    this.add([this.fondo, this.textoObj]);
    this.setVisible(false);

    scene.add.existing(this);
  }

  // Dibuja el globo blanco redondeado y su colita según el tamaño del texto
  private dibujarFondo(): void {
    const ancho = Math.max(46, this.textoObj.width + MARGEN_HORIZONTAL * 2);
    const alto = Math.max(24, this.textoObj.height + MARGEN_VERTICAL * 2);
    const xIzq = -ancho / 2;
    const yArriba = -alto - ALTO_COLITA;

    this.fondo.clear();

    // Globo principal
    this.fondo.fillStyle(0xffffff, 0.96);
    this.fondo.lineStyle(2, 0x053b5e, 1);
    this.fondo.fillRoundedRect(xIzq, yArriba, ancho, alto, RADIO_ESQUINA);
    this.fondo.strokeRoundedRect(xIzq, yArriba, ancho, alto, RADIO_ESQUINA);

    // Colita triangular apuntando hacia la cabeza del avatar
    const yBase = -ALTO_COLITA;
    this.fondo.fillStyle(0xffffff, 0.96);
    this.fondo.beginPath();
    this.fondo.moveTo(-6, yBase - 1);
    this.fondo.lineTo(6, yBase - 1);
    this.fondo.lineTo(0, 0);
    this.fondo.closePath();
    this.fondo.fillPath();

    this.fondo.lineStyle(2, 0x053b5e, 1);
    this.fondo.beginPath();
    this.fondo.moveTo(-6, yBase);
    this.fondo.lineTo(0, 0);
    this.fondo.lineTo(6, yBase);
    this.fondo.strokePath();

    // Acomodamos el texto centrado dentro del globo
    this.textoObj.setPosition(0, yArriba + alto - MARGEN_VERTICAL);
  }

  // Muestra un texto y reinicia el temporizador si el jugador vuelve a escribir
  mostrar(texto: string, duracionMs: number = DURACION_BURBUJA_MS): void {
    const contenido = recortarTextoBurbuja(texto);
    if (contenido === '') {
      return;
    }

    this.textoObj.setText(contenido);
    this.dibujarFondo();
    this.setVisible(true);

    if (this.temporizador) {
      this.temporizador.remove(false);
    }

    this.temporizador = this.scene.time.delayedCall(duracionMs, () => {
      this.ocultar();
    });
  }

  // Mueve la burbuja justo encima de la posición actual del jugador
  moverA(x: number, y: number): void {
    this.setPosition(x, y + DESPLAZAMIENTO_Y);
    this.setDepth(y + 1000);
  }

  ocultar(): void {
    if (this.temporizador) {
      this.temporizador.remove(false);
      this.temporizador = undefined;
    }
    this.setVisible(false);
  }

  estaVisible(): boolean {
    return this.visible;
  }

  override destroy(fromScene?: boolean): void {
    if (this.temporizador) {
      this.temporizador.remove(false);
      this.temporizador = undefined;
    }
    super.destroy(fromScene);
  }
}

// 2. Administrador de burbujas por usuario para controlar varios avatares en la misma sala
export class GestorBurbujasChat {
  private readonly scene: Phaser.Scene;
  private readonly burbujas: Map<string, BurbujaChat>;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.burbujas = new Map<string, BurbujaChat>();
  }

  // Muestra o actualiza la burbuja de un jugador en su posición (x, y)
  mostrarMensaje(
    usuarioId: string,
    texto: string,
    posicion: Posicion2D,
    duracionMs: number = DURACION_BURBUJA_MS
  ): void {
    let burbuja = this.burbujas.get(usuarioId);

    if (!burbuja) {
      burbuja = new BurbujaChat(this.scene);
      this.burbujas.set(usuarioId, burbuja);
    }

    burbuja.moverA(posicion.x, posicion.y);
    burbuja.mostrar(texto, duracionMs);
  }

  // Acompaña el movimiento del avatar mientras su burbuja siga visible
  actualizarPosicion(usuarioId: string, posicion: Posicion2D): void {
    const burbuja = this.burbujas.get(usuarioId);
    if (!burbuja) {
      return;
    }

    burbuja.moverA(posicion.x, posicion.y);
  }

  // Borra la burbuja cuando el usuario sale de la sala o se desconecta
  eliminarJugador(usuarioId: string): void {
    const burbuja = this.burbujas.get(usuarioId);
    if (!burbuja) {
      return;
    }

    burbuja.destroy();
    this.burbujas.delete(usuarioId);
  }

  // Limpia todas las burbujas (por ejemplo al cambiar de sala)
  limpiarTodo(): void {
    this.burbujas.forEach((burbuja) => {
      burbuja.destroy();
    });
    this.burbujas.clear();
  }
}

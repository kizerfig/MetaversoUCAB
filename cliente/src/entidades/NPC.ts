import Phaser from 'phaser';
import { ConfiguracionNPC, PuntoPatrulla } from './catalogoNPCs';
import {
  generarPaseoAleatorioEnSala,
  LimitesNavegacionSala,
} from './navegacionSala';

type DireccionNPC = 'abajo' | 'izquierda' | 'derecha' | 'arriba';

const FILA_POR_DIRECCION: Record<DireccionNPC, number> = {
  abajo: 0,
  izquierda: 1,
  derecha: 2,
  arriba: 3,
};

const FILA_POR_DIRECCION_INVERTIDA: Record<DireccionNPC, number> = {
  abajo: 0,
  izquierda: 2,
  derecha: 1,
  arriba: 3,
};

/**
 * Entidad NPC viva 2D (Guía o Reactivo) con sprites 4x4 de Pokémon BW.
 * - Guía: permanece en su puesto con indicador "!" animado; al hacer clic abre diálogo interactivo.
 * - Reactivo: camina entre puntos de patrulla y emite burbujas de diálogo aleatorias.
 */
export class NPC extends Phaser.GameObjects.Container {
  public readonly configuracion: ConfiguracionNPC;

  private readonly sombraSuelo: Phaser.GameObjects.Ellipse;
  private readonly spriteNpc: Phaser.GameObjects.Sprite;
  private readonly etiquetaNombre: Phaser.GameObjects.Text;
  private readonly indicadorGuia?: Phaser.GameObjects.Text;
  private readonly contenedorBurbuja: Phaser.GameObjects.Container;
  private readonly fondoBurbuja: Phaser.GameObjects.Graphics;
  private readonly textoBurbuja: Phaser.GameObjects.Text;

  private readonly temporizadores: Phaser.Time.TimerEvent[] = [];
  private timerOcultarBurbuja?: Phaser.Time.TimerEvent;
  private readonly limitesNavegacion?: LimitesNavegacionSala;
  private colaWaypoints: PuntoPatrulla[] = [];
  private indicePatrulla = 0;
  private objetivoActual: PuntoPatrulla | null = null;
  private esperandoEnPunto = false;
  private direccionActual: DireccionNPC = 'abajo';
  private cuadroPaso = 0;
  private acumuladorFrame = 0;
  private indiceFraseActual = -1;

  private static readonly VELOCIDAD_PATRULLA = 62;

  constructor(
    scene: Phaser.Scene,
    configuracion: ConfiguracionNPC,
    alInteractuar: (npc: NPC) => void,
    limitesNavegacion?: LimitesNavegacionSala
  ) {
    super(scene, configuracion.x, configuracion.y);
    this.configuracion = configuracion;
    this.limitesNavegacion = limitesNavegacion;

    this.sombraSuelo = scene.add.ellipse(0, 1, 32, 11, 0x0f172a, 0.3);

    this.spriteNpc = scene.add
      .sprite(0, 6, configuracion.clavePhaserWalk, 0)
      .setOrigin(0.5, 1)
      .setScale(1.1)
      .setCrop(0, 1, 64, 63);

    const esGuia = configuracion.tipo === 'guia';
    const prefijo = esGuia ? '★ ' : '';
    const colorFondoEtiqueta = esGuia ? '#b45309' : '#0f766e';

    this.etiquetaNombre = scene.add
      .text(0, 10, `${prefijo}${configuracion.nombre}`, {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: colorFondoEtiqueta,
        padding: { x: 7, y: 2 },
        resolution: 2,
      })
      .setOrigin(0.5, 0);

    // Globo de texto flotante para diálogos rápidos de NPCs reactivos
    this.fondoBurbuja = scene.add.graphics();
    this.textoBurbuja = scene.add
      .text(0, -10, '', {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '11.5px',
        fontStyle: 'bold',
        color: '#0f172a',
        align: 'center',
        wordWrap: { width: 205 },
        resolution: 2,
      })
      .setOrigin(0.5, 1);

    // Globo de texto flotante en capa superior independiente para no alterar
    // la profundidad 2.5D (setDepth(y)) del cuerpo del NPC respecto al jugador.
    this.contenedorBurbuja = scene.add
      .container(configuracion.x, configuracion.y - 78, [this.fondoBurbuja, this.textoBurbuja])
      .setDepth(900)
      .setVisible(false);

    const elementos: Phaser.GameObjects.GameObject[] = [
      this.sombraSuelo,
      this.spriteNpc,
      this.etiquetaNombre,
    ];

    if (esGuia) {
      this.indicadorGuia = scene.add
        .text(0, -72, '!', {
          fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
          fontSize: '18px',
          fontStyle: 'bold',
          color: '#0f172a',
          backgroundColor: '#ffd43b',
          padding: { x: 7, y: 1 },
          resolution: 2,
        })
        .setOrigin(0.5, 1);

      scene.tweens.add({
        targets: this.indicadorGuia,
        y: -81,
        duration: 550,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });

      elementos.push(this.indicadorGuia);
    }

    this.add(elementos);

    // Área interactiva de clic sobre el NPC
    const zonaClic = new Phaser.Geom.Rectangle(-28, -72, 56, 86);
    this.setInteractive(zonaClic, Phaser.Geom.Rectangle.Contains);
    if (this.input) {
      this.input.cursor = 'pointer';
    }

    this.on('pointerover', () => {
      this.spriteNpc.setScale(1.16);
    });
    this.on('pointerout', () => {
      this.spriteNpc.setScale(1.1);
    });
    this.on('pointerdown', () => {
      if (document.querySelector('[data-modal-activo="true"]')) return;
      this.mirarAlFrente();
      alInteractuar(this);
    });

    scene.add.existing(this);
    this.setDepth(this.y);

    if (configuracion.tipo === 'reactivo') {
      this.iniciarComportamientoReactivo();
    }
  }

  private refrescarSprite(): void {
    const mapaFilas = this.configuracion.invertirHorizontal
      ? FILA_POR_DIRECCION_INVERTIDA
      : FILA_POR_DIRECCION;
    const fila = mapaFilas[this.direccionActual];
    const frameIndex = fila * 4 + (this.cuadroPaso % 4);
    this.spriteNpc.setTexture(this.configuracion.clavePhaserWalk, frameIndex);
    // Evita el bleeding de 1px de los zapatos de la fila superior / borde y=255
    this.spriteNpc.setCrop(0, 1, 64, 63);
  }

  public mirarAlFrente(): void {
    this.direccionActual = 'abajo';
    this.cuadroPaso = 0;
    this.refrescarSprite();
  }

  public hablarFraseAleatoria(): void {
    const frases = this.configuracion.frasesReactivas;
    if (!frases || frases.length === 0) return;

    let nuevoIndice = Math.floor(Math.random() * frases.length);
    if (frases.length > 1 && nuevoIndice === this.indiceFraseActual) {
      nuevoIndice = (nuevoIndice + 1) % frases.length;
    }
    this.indiceFraseActual = nuevoIndice;
    this.mostrarBurbuja(frases[nuevoIndice]);
  }

  public mostrarBurbuja(texto: string, duracionMs = 3800): void {
    this.textoBurbuja.setText(texto);

    const ancho = Math.max(90, this.textoBurbuja.width + 18);
    const alto = this.textoBurbuja.height + 14;
    const x = -ancho / 2;
    const y = -alto - 8;

    this.textoBurbuja.setPosition(0, -14);

    this.fondoBurbuja.clear();
    this.fondoBurbuja.fillStyle(0xffffff, 0.96);
    this.fondoBurbuja.lineStyle(2, 0x053b5e, 1);
    this.fondoBurbuja.fillRoundedRect(x, y, ancho, alto, 10);
    this.fondoBurbuja.strokeRoundedRect(x, y, ancho, alto, 10);

    // Colita inferior del globo de diálogo
    this.fondoBurbuja.fillStyle(0xffffff, 0.96);
    this.fondoBurbuja.fillTriangle(-6, -8, 6, -8, 0, -1);
    this.fondoBurbuja.lineBetween(-6, -8, 0, -1);
    this.fondoBurbuja.lineBetween(6, -8, 0, -1);

    this.contenedorBurbuja.setPosition(this.x, this.y - 78);
    this.contenedorBurbuja.setVisible(true);
    this.contenedorBurbuja.setAlpha(0);
    this.scene.tweens.killTweensOf(this.contenedorBurbuja);
    this.scene.tweens.add({
      targets: this.contenedorBurbuja,
      alpha: 1,
      duration: 180,
    });

    this.timerOcultarBurbuja?.remove(false);
    this.timerOcultarBurbuja = this.scene.time.delayedCall(duracionMs, () => {
      this.scene.tweens.add({
        targets: this.contenedorBurbuja,
        alpha: 0,
        duration: 220,
        onComplete: () => {
          this.contenedorBurbuja.setVisible(false);
        },
      });
    });
  }

  private iniciarComportamientoReactivo(): void {
    this.objetivoActual = this.elegirSiguienteDestino();

    // Primer saludo breve al entrar a la sala para sentirse vivo desde el inicio
    const saludoInicial = this.scene.time.delayedCall(
      Phaser.Math.Between(1200, 2200),
      () => {
        this.hablarFraseAleatoria();
        this.programarSiguienteFrase();
      }
    );
    this.temporizadores.push(saludoInicial);
  }

  private programarSiguienteFrase(): void {
    const espera = Phaser.Math.Between(6500, 11000);
    const timer = this.scene.time.delayedCall(espera, () => {
      if (!document.querySelector('[data-modal-activo="true"]')) {
        this.hablarFraseAleatoria();
      }
      this.programarSiguienteFrase();
    });
    this.temporizadores.push(timer);
  }

  private elegirSiguienteDestino(): PuntoPatrulla | null {
    // 1. Si hay waypoints pendientes de la ruta actual (rodeando muebles), continúa
    if (this.colaWaypoints.length > 0) {
      return this.colaWaypoints.shift() ?? null;
    }

    // 2. Paseo libre por toda la sala esquivando obstáculos con BFS
    if (this.configuracion.pasearTodaLaSala && this.limitesNavegacion) {
      const nuevaRuta = generarPaseoAleatorioEnSala(
        { x: this.x, y: this.y },
        this.limitesNavegacion
      );
      if (nuevaRuta.length > 0) {
        this.colaWaypoints = [...nuevaRuta];
        return this.colaWaypoints.shift() ?? null;
      }
    }

    // 3. Área libre específica
    const area = this.configuracion.areaMovimiento;
    if (area) {
      let candidatoX = this.x;
      let candidatoY = this.y;
      for (let intento = 0; intento < 8; intento++) {
        candidatoX = Phaser.Math.Between(area.minX, area.maxX);
        candidatoY = Phaser.Math.Between(area.minY, area.maxY);
        if (Math.hypot(candidatoX - this.x, candidatoY - this.y) >= 75) {
          break;
        }
      }
      return { x: candidatoX, y: candidatoY };
    }

    // 4. Ruta fija opcional
    const ruta = this.configuracion.rutaPatrulla;
    if (ruta && ruta.length > 1) {
      this.indicePatrulla = (this.indicePatrulla + 1) % ruta.length;
      return ruta[this.indicePatrulla];
    }

    return null;
  }

  public actualizar(delta: number): void {
    if (this.configuracion.tipo !== 'reactivo') return;

    if (!this.objetivoActual || this.esperandoEnPunto) {
      return;
    }

    // Pausa el movimiento mientras el jugador lee un modal abierto
    if (document.querySelector('[data-modal-activo="true"]')) {
      return;
    }

    const dx = this.objetivoActual.x - this.x;
    const dy = this.objetivoActual.y - this.y;
    const distancia = Math.hypot(dx, dy);

    if (distancia < 5) {
      this.setPosition(this.objetivoActual.x, this.objetivoActual.y);

      // Si es un punto intermedio para rodear un mueble, sigue caminando sin detenerse
      if (this.colaWaypoints.length > 0) {
        this.objetivoActual = this.colaWaypoints.shift() ?? null;
        return;
      }

      this.cuadroPaso = 0;
      // Al llegar al destino final, pausa mirando en una dirección variada
      const direccionesPausa: DireccionNPC[] = ['abajo', 'abajo', 'izquierda', 'derecha'];
      this.direccionActual =
        direccionesPausa[Math.floor(Math.random() * direccionesPausa.length)];
      this.refrescarSprite();
      this.esperandoEnPunto = true;

      const pausa = this.scene.time.delayedCall(Phaser.Math.Between(1500, 4200), () => {
        this.objetivoActual = this.elegirSiguienteDestino();
        this.esperandoEnPunto = false;
      });
      this.temporizadores.push(pausa);
      return;
    }

    const paso = (NPC.VELOCIDAD_PATRULLA * delta) / 1000;
    const factor = Math.min(1, paso / distancia);
    this.setPosition(this.x + dx * factor, this.y + dy * factor);

    const nuevaDireccion: DireccionNPC =
      Math.abs(dx) >= Math.abs(dy)
        ? dx < 0
          ? 'izquierda'
          : 'derecha'
        : dy < 0
          ? 'arriba'
          : 'abajo';

    if (nuevaDireccion !== this.direccionActual) {
      this.direccionActual = nuevaDireccion;
      this.refrescarSprite();
    }

    this.acumuladorFrame += delta;
    if (this.acumuladorFrame >= 190) {
      this.acumuladorFrame = 0;
      this.cuadroPaso = (this.cuadroPaso + 1) % 4;
      this.refrescarSprite();
    }

    // Mantiene el cuerpo del NPC ordenado en profundidad 2.5D junto con el jugador
    // y sincroniza la posición del globo de texto independiente.
    this.setDepth(this.y);
    if (this.contenedorBurbuja.visible) {
      this.contenedorBurbuja.setPosition(this.x, this.y - 78);
    }
  }

  public limpiar(): void {
    this.timerOcultarBurbuja?.remove(false);
    this.temporizadores.forEach((t) => t.remove(false));
    this.temporizadores.length = 0;
    if (this.scene) {
      this.scene.tweens.killTweensOf(this.contenedorBurbuja);
      if (this.indicadorGuia) {
        this.scene.tweens.killTweensOf(this.indicadorGuia);
      }
    }
    this.contenedorBurbuja.destroy();
  }
}

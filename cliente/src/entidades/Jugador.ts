import Phaser from 'phaser';
import { AccionAvatar, ConfiguracionAvatar } from '../../../compartido/tipos/juego';

/**
 * Entidad Jugador 2D estilo Club Penguin.
 * El punto (0, 0) del contenedor corresponde a los PIES del personaje,
 * permitiendo depth-sorting exacto con setDepth(this.y) y colisiones naturales.
 */
export class Jugador extends Phaser.GameObjects.Container {
  private readonly graficoAvatar: Phaser.GameObjects.Graphics;
  private readonly etiquetaNombre: Phaser.GameObjects.Text;
  private readonly textoEmoji: Phaser.GameObjects.Text;
  private readonly contenedorVisual: Phaser.GameObjects.Container;

  private destino: Phaser.Math.Vector2 | null = null;
  private accionActual: AccionAvatar = 'quieto';
  private configAvatar: ConfiguracionAvatar;
  private temporizadorEmoji?: Phaser.Time.TimerEvent;
  private tiempoAnimacion = 0;

  private static readonly VELOCIDAD = 220;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    nombreUsuario: string,
    configAvatar?: Partial<ConfiguracionAvatar>
  ) {
    super(scene, x, y);

    this.configAvatar = {
      colorPiel: configAvatar?.colorPiel ?? '#f1c27d',
      colorRopa: configAvatar?.colorRopa ?? '#003366',
      ropaId: configAvatar?.ropaId ?? 'camisa-ucab',
      accesorioId: configAvatar?.accesorioId ?? null,
    };

    // Sombra en el suelo (fija en los pies)
    const sombra = scene.add.ellipse(0, 0, 38, 14, 0x000000, 0.28);

    // Contenedor visual del cuerpo (se anima al caminar/bailar/sentarse)
    this.graficoAvatar = scene.add.graphics();
    this.contenedorVisual = scene.add.container(0, 0, [this.graficoAvatar]);
    this.redibujarAvatar();

    // Etiqueta con el nombre debajo de los pies
    this.etiquetaNombre = scene.add
      .text(0, 12, nombreUsuario, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: 'rgba(15,23,42,0.75)',
        padding: { x: 6, y: 2 },
      })
      .setOrigin(0.5, 0);

    // Emoji flotante sobre la cabeza
    this.textoEmoji = scene.add
      .text(0, -88, '', {
        fontSize: '26px',
      })
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.add([sombra, this.contenedorVisual, this.etiquetaNombre, this.textoEmoji]);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    // Caja de colisión ubicada únicamente en los pies (estilo Club Penguin)
    const cuerpo = this.body as Phaser.Physics.Arcade.Body;
    cuerpo.setSize(30, 16);
    cuerpo.setOffset(-15, -8);
    cuerpo.setCollideWorldBounds(true);

    this.setDepth(this.y);
  }

  private convertirHex(hex: string, respaldo: number): number {
    const limpio = hex.replace('#', '');
    const numero = Number.parseInt(limpio, 16);
    return Number.isNaN(numero) ? respaldo : numero;
  }

  public actualizarApariencia(nuevaConfig: Partial<ConfiguracionAvatar>): void {
    this.configAvatar = { ...this.configAvatar, ...nuevaConfig };
    this.redibujarAvatar();
  }

  private redibujarAvatar(): void {
    const g = this.graficoAvatar;
    g.clear();

    const colorPiel = this.convertirHex(this.configAvatar.colorPiel, 0xf1c27d);
    const colorRopa = this.convertirHex(this.configAvatar.colorRopa, 0x003366);
    const sentado = this.accionActual === 'sentado';
    const offsetSentado = sentado ? 10 : 0;

    // Piernas / zapatos
    g.fillStyle(0x1e293b, 1);
    if (sentado) {
      g.fillRoundedRect(-14, -10, 12, 8, 3);
      g.fillRoundedRect(2, -10, 12, 8, 3);
    } else {
      g.fillRoundedRect(-11, -16, 9, 16, 3);
      g.fillRoundedRect(2, -16, 9, 16, 3);
    }

    // Torso / camisa
    g.fillStyle(colorRopa, 1);
    g.lineStyle(2, 0x0f172a, 1);
    g.fillRoundedRect(-15, -44 + offsetSentado, 30, 29, 8);
    g.strokeRoundedRect(-15, -44 + offsetSentado, 30, 29, 8);

    // Detalle dorado UCAB en el pecho
    g.fillStyle(0xeab308, 1);
    g.fillCircle(6, -34 + offsetSentado, 3);

    // Brazos
    g.fillStyle(colorRopa, 1);
    if (this.accionActual === 'saludando') {
      g.fillRoundedRect(-22, -42 + offsetSentado, 8, 20, 4);
      g.fillRoundedRect(14, -58 + offsetSentado, 8, 22, 4);
    } else {
      g.fillRoundedRect(-22, -42 + offsetSentado, 8, 20, 4);
      g.fillRoundedRect(14, -42 + offsetSentado, 8, 20, 4);
    }

    // Cabeza
    g.fillStyle(colorPiel, 1);
    g.lineStyle(2, 0x0f172a, 1);
    g.fillCircle(0, -58 + offsetSentado, 15);
    g.strokeCircle(0, -58 + offsetSentado, 15);

    // Ojos
    g.fillStyle(0x0f172a, 1);
    g.fillCircle(-5, -59 + offsetSentado, 2.2);
    g.fillCircle(5, -59 + offsetSentado, 2.2);

    // Accesorios opcionales
    if (this.configAvatar.accesorioId === 'lentes-estudio') {
      g.lineStyle(1.8, 0x0f172a, 1);
      g.strokeRect(-10, -63 + offsetSentado, 8, 6);
      g.strokeRect(2, -63 + offsetSentado, 8, 6);
      g.lineBetween(-2, -60 + offsetSentado, 2, -60 + offsetSentado);
    } else if (this.configAvatar.accesorioId === 'gorra-ucab') {
      g.fillStyle(0x003366, 1);
      g.fillRoundedRect(-15, -75 + offsetSentado, 30, 10, 4);
      g.fillStyle(0xeab308, 1);
      g.fillRect(-15, -67 + offsetSentado, 34, 3);
    }
  }

  public moverHacia(x: number, y: number): void {
    this.destino = new Phaser.Math.Vector2(x, y);
    if (this.accionActual !== 'caminando') {
      this.accionActual = 'caminando';
      this.redibujarAvatar();
    }
    this.scene.physics.moveTo(this, x, y, Jugador.VELOCIDAD);
  }

  public detenerMovimiento(nuevaAccion: AccionAvatar = 'quieto'): void {
    const cuerpo = this.body as Phaser.Physics.Arcade.Body;
    cuerpo.setVelocity(0, 0);
    this.destino = null;
    this.accionActual = nuevaAccion;
    this.contenedorVisual.setPosition(0, 0);
    this.contenedorVisual.setRotation(0);
    this.redibujarAvatar();
  }

  public ejecutarAccion(accion: AccionAvatar): void {
    this.detenerMovimiento(accion);
  }

  public mostrarEmoji(emoji: string): void {
    this.textoEmoji.setText(emoji);
    this.textoEmoji.setVisible(true);
    this.textoEmoji.setY(-88);

    this.scene.tweens.add({
      targets: this.textoEmoji,
      y: -102,
      duration: 350,
      yoyo: true,
      repeat: 2,
    });

    this.temporizadorEmoji?.remove(false);
    this.temporizadorEmoji = this.scene.time.delayedCall(2600, () => {
      this.textoEmoji.setVisible(false);
    });
  }

  public actualizar(delta: number): void {
    this.tiempoAnimacion += delta;
    const cuerpo = this.body as Phaser.Physics.Arcade.Body;

    if (this.destino) {
      const distancia = Phaser.Math.Distance.Between(this.x, this.y, this.destino.x, this.destino.y);

      // Si llegó al punto clicado o chocó contra una pared/mueble
      const bloqueado =
        cuerpo.blocked.left || cuerpo.blocked.right || cuerpo.blocked.up || cuerpo.blocked.down;

      if (distancia < 8 || bloqueado) {
        this.detenerMovimiento('quieto');
      } else {
        // Pequeño rebote al caminar
        this.contenedorVisual.y = Math.sin(this.tiempoAnimacion * 0.018) * 3;
      }
    } else if (this.accionActual === 'bailando') {
      this.contenedorVisual.y = Math.abs(Math.sin(this.tiempoAnimacion * 0.015)) * -7;
      this.contenedorVisual.rotation = Math.sin(this.tiempoAnimacion * 0.012) * 0.14;
    } else if (this.accionActual === 'saludando') {
      this.contenedorVisual.rotation = Math.sin(this.tiempoAnimacion * 0.015) * 0.06;
    }

    // Profundidad 2.5D estilo Club Penguin
    this.setDepth(this.y);
  }
}

import Phaser from 'phaser';
import { AccionAvatar, ConfiguracionAvatar } from '../../../compartido/tipos/juego';
import { dibujarChibiPokemonOverworld } from '../minijuegos/biblioteca-salas/retratosEstudiantes';

type DireccionMirada = 'abajo' | 'arriba' | 'izquierda' | 'derecha';

/**
 * Entidad Jugador 2D con estética y animaciones pixel-art estilo Pokémon Blanco y Negro (Gen 5).
 * Renderiza dinámicamente sus cuadros chibi 24x28 con filtro NEAREST (pixelado nítido),
 * orientación en 4 direcciones, ciclo de caminata de 4 cuadros y respiración idle rítmica.
 */
export class Jugador extends Phaser.GameObjects.Container {
  private static contadorTexturas = 0;

  private readonly spritePokemon: Phaser.GameObjects.Image;
  private readonly etiquetaNombre: Phaser.GameObjects.Text;
  private readonly textoEmoji: Phaser.GameObjects.Text;
  private readonly idInstancia: number;

  private destino: Phaser.Math.Vector2 | null = null;
  private accionActual: AccionAvatar = 'quieto';
  private direccionActual: DireccionMirada = 'abajo';
  private cuadroPaso = 0;
  private claveTexturaActual = '';

  private configAvatar: ConfiguracionAvatar;
  private temporizadorEmoji?: Phaser.Time.TimerEvent;
  private acumuladorFrame = 0;
  private tiempoAnimacion = 0;

  private static readonly VELOCIDAD = 215;

  constructor(
    scene: Phaser.Scene,
    x: number,
    y: number,
    nombreUsuario: string,
    configAvatar?: Partial<ConfiguracionAvatar>
  ) {
    super(scene, x, y);
    Jugador.contadorTexturas += 1;
    this.idInstancia = Jugador.contadorTexturas;

    this.configAvatar = {
      colorPiel: configAvatar?.colorPiel ?? '#f1c27d',
      colorRopa: configAvatar?.colorRopa ?? '#0c2340',
      ropaId: configAvatar?.ropaId ?? 'camisa-ucab',
      accesorioId: configAvatar?.accesorioId ?? null,
    };

    const claveInicial = this.generarTexturaFrame();
    this.claveTexturaActual = claveInicial;

    this.spritePokemon = scene.add
      .image(0, 4, claveInicial)
      .setOrigin(0.5, 1)
      .setScale(3.2);

    this.etiquetaNombre = scene.add
      .text(0, 8, nombreUsuario, {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#fde047',
        backgroundColor: 'rgba(15,23,42,0.88)',
        padding: { x: 7, y: 3 },
      })
      .setOrigin(0.5, 0);

    this.textoEmoji = scene.add
      .text(0, -86, '', { fontSize: '26px' })
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.add([this.spritePokemon, this.etiquetaNombre, this.textoEmoji]);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    const cuerpo = this.body as Phaser.Physics.Arcade.Body;
    cuerpo.setSize(30, 16);
    cuerpo.setOffset(-15, -8);
    cuerpo.setCollideWorldBounds(true);

    this.setDepth(this.y);
  }

  private generarTexturaFrame(): string {
    const clave = [
      `poke_${this.idInstancia}`,
      this.configAvatar.colorPiel,
      this.configAvatar.colorRopa,
      this.configAvatar.accesorioId ?? 'sin',
      this.direccionActual,
      this.accionActual,
      this.cuadroPaso,
    ].join('_');

    if (!this.scene.textures.exists(clave)) {
      const canvasTex = this.scene.textures.createCanvas(clave, 24, 24);
      if (canvasTex) {
        const ctx = canvasTex.getContext();
        ctx.imageSmoothingEnabled = false;
        ctx.clearRect(0, 0, 24, 24);

        dibujarChibiPokemonOverworld(ctx, 0, 0, {
          piel: this.configAvatar.colorPiel,
          cabello: '#261a13',
          ropa: this.configAvatar.colorRopa,
          acento: '#eab308',
          direccion: this.direccionActual,
          cuadroPaso: this.cuadroPaso,
          gorra: this.configAvatar.accesorioId === 'gorra-ucab',
          lentes: this.configAvatar.accesorioId === 'lentes-estudio',
          sentado: this.accionActual === 'sentado',
          saludando: this.accionActual === 'saludando',
        });

        canvasTex.refresh();
        this.scene.textures.get(clave).setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }

    return clave;
  }

  private refrescarSprite(): void {
    const nuevaClave = this.generarTexturaFrame();
    if (nuevaClave !== this.claveTexturaActual) {
      this.claveTexturaActual = nuevaClave;
      this.spritePokemon.setTexture(nuevaClave);
    }
  }

  public actualizarApariencia(nuevaConfig: Partial<ConfiguracionAvatar>): void {
    this.configAvatar = { ...this.configAvatar, ...nuevaConfig };
    this.refrescarSprite();
  }

  public moverHacia(x: number, y: number): void {
    this.destino = new Phaser.Math.Vector2(x, y);
    const dx = x - this.x;
    const dy = y - this.y;

    if (Math.abs(dx) > Math.abs(dy)) {
      this.direccionActual = dx >= 0 ? 'derecha' : 'izquierda';
    } else {
      this.direccionActual = dy >= 0 ? 'abajo' : 'arriba';
    }

    this.accionActual = 'caminando';
    this.spritePokemon.setRotation(0);
    this.refrescarSprite();
    this.scene.physics.moveTo(this, x, y, Jugador.VELOCIDAD);
  }

  public detenerMovimiento(nuevaAccion: AccionAvatar = 'quieto'): void {
    const cuerpo = this.body as Phaser.Physics.Arcade.Body;
    cuerpo.setVelocity(0, 0);
    this.destino = null;
    this.accionActual = nuevaAccion;
    this.cuadroPaso = 0;
    this.spritePokemon.setRotation(0);
    this.spritePokemon.setY(4);
    if (nuevaAccion !== 'quieto') {
      this.direccionActual = 'abajo';
    }
    this.refrescarSprite();
  }

  public ejecutarAccion(accion: AccionAvatar): void {
    this.detenerMovimiento(accion);
  }

  public mostrarEmoji(emoji: string): void {
    this.textoEmoji.setText(emoji);
    this.textoEmoji.setVisible(true);
    this.textoEmoji.setY(-86);

    this.scene.tweens.add({
      targets: this.textoEmoji,
      y: -100,
      duration: 320,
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
    this.acumuladorFrame += delta;
    const cuerpo = this.body as Phaser.Physics.Arcade.Body;

    if (this.destino) {
      const distancia = Phaser.Math.Distance.Between(this.x, this.y, this.destino.x, this.destino.y);
      const bloqueado =
        cuerpo.blocked.left || cuerpo.blocked.right || cuerpo.blocked.up || cuerpo.blocked.down;

      if (distancia < 8 || bloqueado) {
        this.detenerMovimiento('quieto');
      } else if (this.acumuladorFrame >= 125) {
        // Ciclo de 4 cuadros de caminata Pokémon NDS (8 FPS)
        this.acumuladorFrame = 0;
        this.cuadroPaso = (this.cuadroPaso + 1) % 4;
        this.refrescarSprite();
      }
    } else if (this.accionActual === 'bailando') {
      if (this.acumuladorFrame >= 160) {
        this.acumuladorFrame = 0;
        const dirs: DireccionMirada[] = ['abajo', 'izquierda', 'arriba', 'derecha'];
        this.cuadroPaso = (this.cuadroPaso + 1) % 4;
        this.direccionActual = dirs[this.cuadroPaso];
        this.refrescarSprite();
      }
      this.spritePokemon.setY(4 - Math.round(Math.abs(Math.sin(this.tiempoAnimacion * 0.016)) * 6));
    } else if (this.accionActual === 'saludando') {
      this.spritePokemon.setY(4 - (Math.floor(this.tiempoAnimacion / 220) % 2) * 2);
    } else if (this.accionActual === 'quieto') {
      // Respiración idle rítmica de 1px estilo Pokémon Blanco y Negro
      const latidoIdle = Math.floor(this.tiempoAnimacion / 420) % 2;
      this.spritePokemon.setY(4 - latidoIdle);
    }

    this.setDepth(this.y);
  }
}

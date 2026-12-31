import Phaser from 'phaser';
import { AccionAvatar, ConfiguracionAvatar } from '../../../compartido/tipos/juego';
import { resolverPersonajePokemon } from './catalogoSpritesPokemon';

type DireccionMirada = 'abajo' | 'izquierda' | 'derecha' | 'arriba';

const FILA_POR_DIRECCION: Record<DireccionMirada, number> = {
  abajo: 0,
  izquierda: 1,
  derecha: 2,
  arriba: 3,
};

/**
 * Entidad Jugador 2D con sprites oficiales 1:1 de Pokémon Blanco y Negro (grilla 4x4 de 64x64).
 * Soporta Click-to-Move y teclado (Flechas / WASD) orientando siempre el sprite en la dirección exacta.
 */
export class Jugador extends Phaser.GameObjects.Container {
  private readonly sombraSuelo: Phaser.GameObjects.Ellipse;
  private readonly spritePokemon: Phaser.GameObjects.Sprite;
  private readonly etiquetaNombre: Phaser.GameObjects.Text;
  private readonly textoEmoji: Phaser.GameObjects.Text;

  private readonly cursores?: Phaser.Types.Input.Keyboard.CursorKeys;
  private readonly teclasWasd?: {
    W: Phaser.Input.Keyboard.Key;
    A: Phaser.Input.Keyboard.Key;
    S: Phaser.Input.Keyboard.Key;
    D: Phaser.Input.Keyboard.Key;
  };

  private destino: Phaser.Math.Vector2 | null = null;
  private moviendoConTeclado = false;
  private accionActual: AccionAvatar = 'quieto';
  private direccionActual: DireccionMirada = 'abajo';
  private cuadroPaso = 0;

  private configAvatar: ConfiguracionAvatar;
  private temporizadorEmoji?: Phaser.Time.TimerEvent;
  private acumuladorFrame = 0;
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
      ropaId: configAvatar?.ropaId ?? 'chico-hilbert',
      accesorioId: configAvatar?.accesorioId ?? null,
    };

    const personaje = resolverPersonajePokemon(this.configAvatar.ropaId);

    this.sombraSuelo = scene.add.ellipse(0, 1, 32, 11, 0x0f172a, 0.3);

    this.spritePokemon = scene.add
      .sprite(0, 6, personaje.clavePhaserWalk, 0)
      .setOrigin(0.5, 1)
      .setScale(1.1);

    this.etiquetaNombre = scene.add
      .text(0, 10, nombreUsuario, {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
        backgroundColor: '#053b5e',
        padding: { x: 8, y: 3 },
        resolution: 2,
      })
      .setOrigin(0.5, 0);

    this.textoEmoji = scene.add
      .text(0, -76, '', { fontSize: '26px', resolution: 2 })
      .setOrigin(0.5, 1)
      .setVisible(false);

    this.add([this.sombraSuelo, this.spritePokemon, this.etiquetaNombre, this.textoEmoji]);

    scene.add.existing(this);
    scene.physics.add.existing(this);

    if (scene.input.keyboard) {
      this.cursores = scene.input.keyboard.createCursorKeys();
      this.teclasWasd = {
        W: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.W, false),
        A: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.A, false),
        S: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.S, false),
        D: scene.input.keyboard.addKey(Phaser.Input.Keyboard.KeyCodes.D, false),
      };
    }

    const cuerpo = this.body as Phaser.Physics.Arcade.Body;
    cuerpo.setSize(30, 16);
    cuerpo.setOffset(-15, -8);
    cuerpo.setCollideWorldBounds(true);

    this.setDepth(this.y);
  }

  private static calcularDireccion(dx: number, dy: number): DireccionMirada {
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx < 0 ? 'izquierda' : 'derecha';
    }
    return dy < 0 ? 'arriba' : 'abajo';
  }

  private refrescarSprite(): void {
    const personaje = resolverPersonajePokemon(this.configAvatar.ropaId);
    const fila = FILA_POR_DIRECCION[this.direccionActual];
    const frameIndex = fila * 4 + (this.cuadroPaso % 4);
    this.spritePokemon.setTexture(personaje.clavePhaserWalk, frameIndex);

    // Refleja el color de ropa elegido en el distintivo del nombre (con contraste legible)
    const colorHex = this.configAvatar.colorRopa || '#053b5e';
    this.etiquetaNombre.setBackgroundColor(colorHex);
    this.etiquetaNombre.setColor(Jugador.calcularColorTextoLegible(colorHex));
  }

  private static calcularColorTextoLegible(hex: string): string {
    const limpio = hex.replace('#', '');
    if (limpio.length !== 6) return '#ffffff';
    const r = parseInt(limpio.slice(0, 2), 16);
    const g = parseInt(limpio.slice(2, 4), 16);
    const b = parseInt(limpio.slice(4, 6), 16);
    const luminancia = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminancia > 0.65 ? '#0f172a' : '#ffffff';
  }

  public actualizarApariencia(nuevaConfig: Partial<ConfiguracionAvatar>): void {
    this.configAvatar = { ...this.configAvatar, ...nuevaConfig };
    this.refrescarSprite();
  }

  public moverHacia(x: number, y: number): void {
    const dx = x - this.x;
    const dy = y - this.y;
    if (Math.hypot(dx, dy) < 6) return;

    this.destino = new Phaser.Math.Vector2(x, y);
    this.moviendoConTeclado = false;
    this.direccionActual = Jugador.calcularDireccion(dx, dy);
    this.accionActual = 'caminando';
    this.cuadroPaso = 1;
    this.spritePokemon.setY(6);
    this.refrescarSprite();
    this.scene.physics.moveTo(this, x, y, Jugador.VELOCIDAD);
  }

  public detenerMovimiento(nuevaAccion: AccionAvatar = 'quieto'): void {
    const cuerpo = this.body as Phaser.Physics.Arcade.Body;
    cuerpo.setVelocity(0, 0);
    this.destino = null;
    this.moviendoConTeclado = false;
    this.accionActual = nuevaAccion;
    this.cuadroPaso = 0;
    this.spritePokemon.setY(nuevaAccion === 'sentado' ? 12 : 6);
    // Solo forzamos mirada frontal en poses especiales; al parar de caminar conserva su dirección
    if (nuevaAccion === 'sentado' || nuevaAccion === 'saludando') {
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
    this.textoEmoji.setY(-76);

    this.scene.tweens.add({
      targets: this.textoEmoji,
      y: -90,
      duration: 320,
      yoyo: true,
      repeat: 2,
    });

    this.temporizadorEmoji?.remove(false);
    this.temporizadorEmoji = this.scene.time.delayedCall(2600, () => {
      this.textoEmoji.setVisible(false);
    });
  }

  private leerMovimientoTeclado(): { vx: number; vy: number; dir: DireccionMirada } | null {
    if (document.querySelector('[data-modal-activo="true"]')) return null;
    const activo = document.activeElement;
    if (activo && (activo.tagName === 'INPUT' || activo.tagName === 'TEXTAREA' || activo.tagName === 'SELECT')) {
      return null;
    }

    const izq = Boolean(this.cursores?.left.isDown || this.teclasWasd?.A.isDown);
    const der = Boolean(this.cursores?.right.isDown || this.teclasWasd?.D.isDown);
    const arr = Boolean(this.cursores?.up.isDown || this.teclasWasd?.W.isDown);
    const aba = Boolean(this.cursores?.down.isDown || this.teclasWasd?.S.isDown);

    const hx = (der ? 1 : 0) - (izq ? 1 : 0);
    const hy = (aba ? 1 : 0) - (arr ? 1 : 0);
    if (hx === 0 && hy === 0) return null;

    const mag = Math.hypot(hx, hy);
    const vx = (hx / mag) * Jugador.VELOCIDAD;
    const vy = (hy / mag) * Jugador.VELOCIDAD;
    // Priorizar dirección horizontal clara cuando se pulsa izquierda/derecha
    const dir: DireccionMirada =
      hx < 0 ? 'izquierda' : hx > 0 ? 'derecha' : hy < 0 ? 'arriba' : 'abajo';
    return { vx, vy, dir };
  }

  public actualizar(delta: number): void {
    this.tiempoAnimacion += delta;
    this.acumuladorFrame += delta;
    const cuerpo = this.body as Phaser.Physics.Arcade.Body;

    const entradaTeclado = this.leerMovimientoTeclado();
    if (entradaTeclado) {
      this.destino = null;
      this.moviendoConTeclado = true;
      this.accionActual = 'caminando';
      cuerpo.setVelocity(entradaTeclado.vx, entradaTeclado.vy);

      if (this.direccionActual !== entradaTeclado.dir) {
        this.direccionActual = entradaTeclado.dir;
        this.refrescarSprite();
      }
      if (this.acumuladorFrame >= 130) {
        this.acumuladorFrame = 0;
        this.cuadroPaso = (this.cuadroPaso + 1) % 4;
        this.refrescarSprite();
      }
      this.setDepth(this.y);
      return;
    }

    if (this.moviendoConTeclado) {
      this.detenerMovimiento('quieto');
    }

    if (this.destino) {
      const dx = this.destino.x - this.x;
      const dy = this.destino.y - this.y;
      const distancia = Math.hypot(dx, dy);
      const bloqueado =
        cuerpo.blocked.left || cuerpo.blocked.right || cuerpo.blocked.up || cuerpo.blocked.down;

      if (distancia < 8 || bloqueado) {
        this.detenerMovimiento('quieto');
      } else {
        const dirDeseada = Jugador.calcularDireccion(dx, dy);
        if (dirDeseada !== this.direccionActual) {
          this.direccionActual = dirDeseada;
          this.refrescarSprite();
        }
        if (this.acumuladorFrame >= 130) {
          this.acumuladorFrame = 0;
          this.cuadroPaso = (this.cuadroPaso + 1) % 4;
          this.refrescarSprite();
        }
      }
    } else if (this.accionActual === 'bailando') {
      if (this.acumuladorFrame >= 160) {
        this.acumuladorFrame = 0;
        const dirs: DireccionMirada[] = ['abajo', 'izquierda', 'arriba', 'derecha'];
        this.cuadroPaso = (this.cuadroPaso + 1) % 4;
        this.direccionActual = dirs[this.cuadroPaso];
        this.refrescarSprite();
      }
      this.spritePokemon.setY(6 - Math.round(Math.abs(Math.sin(this.tiempoAnimacion * 0.016)) * 5));
    } else if (this.accionActual === 'saludando') {
      this.spritePokemon.setY(6 - (Math.floor(this.tiempoAnimacion / 200) % 2) * 3);
    }

    this.setDepth(this.y);
  }
}

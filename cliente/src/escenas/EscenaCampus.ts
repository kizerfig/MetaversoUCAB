import Phaser from 'phaser';
import { IdSala, SALAS_ACTIVAS } from '../../../compartido/constantes/salas';
import { busEventos } from '../red/BusEventos';

interface EdificioCampus {
  readonly nombre: string;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly salaId?: IdSala; // Si no tiene salaId, muestra banner "En construcción"
  readonly color: number;
}

const EDIFICIOS_CAMPUS: readonly EdificioCampus[] = [
  {
    nombre: '📚 Biblioteca\n(Piso 2)',
    x: 735,
    y: 315,
    ancho: 185,
    alto: 68,
    salaId: SALAS_ACTIVAS.BIBLIOTECA_P2,
    color: 0x15803d,
  },
  {
    nombre: '🤝 Desarrollo\nEstudiantil',
    x: 490,
    y: 315,
    ancho: 185,
    alto: 68,
    salaId: SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
    color: 0x15803d,
  },
  {
    nombre: '💻 Laboratorios\nde ingeniería',
    x: 215,
    y: 295,
    ancho: 175,
    alto: 64,
    color: 0x1e293b,
  },
  {
    nombre: '⚽ Canchas',
    x: 940,
    y: 175,
    ancho: 175,
    alto: 64,
    color: 0x1e293b,
  },
  {
    nombre: '🏛️ Módulos A4/AR/A2',
    x: 635,
    y: 555,
    ancho: 195,
    alto: 58,
    color: 0x1e293b,
  },
  {
    nombre: '🎬 Caja Negra',
    x: 1150,
    y: 425,
    ancho: 185,
    alto: 64,
    color: 0x1e293b,
  },
];

export class EscenaCampus extends Phaser.Scene {
  private contenedorBanner?: Phaser.GameObjects.Container;
  private temporizadorBanner?: Phaser.Time.TimerEvent;

  constructor() {
    super('EscenaCampus');
  }

  preload(): void {
    this.load.image('mapa-campus', 'recursos/mapas/campus.png');
  }

  create(): void {
    busEventos.emitir('sala:cambiada', {
      titulo: '🗺️ Mapa del Campus UCAB Guayana',
      enSalaJugable: false,
    });

    // Imagen oficial del mapa del campus
    this.add.image(640, 360, 'mapa-campus').setDisplaySize(1280, 720);

    // Barra superior semitransparente para legibilidad del encabezado
    this.add.rectangle(640, 44, 1280, 88, 0x0f172a, 0.72);

    // Encabezado del mapa
    this.add
      .text(640, 30, '🗺️ CAMPUS UCAB GUAYANA — SELECCIONA UNA SALA', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '23px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    this.add
      .text(
        640,
        60,
        'Las salas en verde están habilitadas · El resto muestra el estado "En construcción"',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '14px',
          color: '#e2e8f0',
        }
      )
      .setOrigin(0.5);

    EDIFICIOS_CAMPUS.forEach((edificio) => this.crearNodoEdificio(edificio));
  }

  private crearNodoEdificio(edificio: EdificioCampus): void {
    const activa = Boolean(edificio.salaId);

    const caja = this.add
      .rectangle(0, 0, edificio.ancho, edificio.alto, edificio.color, activa ? 0.92 : 0.82)
      .setStrokeStyle(2.5, activa ? 0x4ade80 : 0x94a3b8);

    const insignia = this.add
      .text(
        0,
        -edificio.alto / 2 + 12,
        activa ? '● DISPONIBLE' : '🚧 EN CONSTRUCCIÓN',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '10px',
          fontStyle: 'bold',
          color: activa ? '#86efac' : '#fde047',
        }
      )
      .setOrigin(0.5);

    const etiqueta = this.add
      .text(0, 8, edificio.nombre, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5);

    const nodo = this.add.container(edificio.x, edificio.y, [caja, insignia, etiqueta]);
    caja.setInteractive({ useHandCursor: true });

    caja.on('pointerover', () => {
      this.tweens.add({ targets: nodo, scale: 1.05, duration: 120 });
    });

    caja.on('pointerout', () => {
      this.tweens.add({ targets: nodo, scale: 1, duration: 120 });
    });

    caja.on('pointerdown', () => {
      if (edificio.salaId) {
        this.scene.start('EscenaSala', { salaId: edificio.salaId });
      } else {
        this.mostrarBannerEnConstruccion(edificio.nombre.replace('\n', ' '));
      }
    });
  }

  private mostrarBannerEnConstruccion(nombreZona: string): void {
    this.contenedorBanner?.destroy();
    this.temporizadorBanner?.remove(false);

    const fondo = this.add
      .rectangle(0, 0, 560, 96, 0x0f172a, 0.96)
      .setStrokeStyle(3, 0xeab308);

    const titulo = this.add
      .text(0, -14, `🚧 ${nombreZona} — EN CONSTRUCCIÓN`, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '18px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    const detalle = this.add
      .text(
        0,
        18,
        'Esta sala pertenece a otros equipos del ecosistema global UCAB Guayana.',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '13px',
          color: '#e2e8f0',
        }
      )
      .setOrigin(0.5);

    this.contenedorBanner = this.add.container(640, 360, [fondo, titulo, detalle]);
    this.contenedorBanner.setDepth(2000);
    this.contenedorBanner.setScale(0.85);

    this.tweens.add({
      targets: this.contenedorBanner,
      scale: 1,
      duration: 160,
      ease: 'Back.Out',
    });

    this.temporizadorBanner = this.time.delayedCall(2600, () => {
      this.contenedorBanner?.destroy();
    });
  }
}

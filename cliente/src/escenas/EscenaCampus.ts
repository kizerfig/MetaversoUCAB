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
    nombre: 'Biblioteca\n(Piso 3)',
    x: 735,
    y: 315,
    ancho: 182,
    alto: 65,
    salaId: SALAS_ACTIVAS.BIBLIOTECA_P2,
    color: 0x14532d,
  },
  {
    nombre: 'Desarrollo\nEstudiantil',
    x: 490,
    y: 315,
    ancho: 182,
    alto: 65,
    salaId: SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
    color: 0x14532d,
  },
  {
    nombre: 'Laboratorios\nde ingeniería',
    x: 215,
    y: 295,
    ancho: 172,
    alto: 61,
    color: 0x0f172a,
  },
  {
    nombre: 'Canchas',
    x: 940,
    y: 175,
    ancho: 172,
    alto: 61,
    color: 0x0f172a,
  },
  {
    nombre: 'Módulos A4/AR/A2',
    x: 635,
    y: 555,
    ancho: 192,
    alto: 55,
    color: 0x0f172a,
  },
  {
    nombre: 'Caja Negra',
    x: 1150,
    y: 425,
    ancho: 182,
    alto: 61,
    color: 0x0f172a,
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
      titulo: 'Mapa del Campus UCAB Guayana',
      enSalaJugable: false,
    });

    // Imagen oficial del mapa del campus
    this.add.image(640, 360, 'mapa-campus').setDisplaySize(1280, 720);

    // Barra superior semitransparente para legibilidad del encabezado
    this.add.rectangle(640, 44, 1280, 88, 0x0f172a, 0.72);

    // Encabezado del mapa
    this.add
      .text(640, 30, 'CAMPUS UCAB GUAYANA — SELECCIONA UNA SALA', {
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
        'Haz clic en los edificios del mapa para entrar a las salas disponibles o ver su estado',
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
    const radioBorde = 10;

    const fondo = this.add.graphics();
    const dibujarFondo = (visible: boolean): void => {
      fondo.clear();
      if (!visible) return;
      fondo.fillStyle(edificio.color, 0.78);
      fondo.fillRoundedRect(
        -edificio.ancho / 2,
        -edificio.alto / 2,
        edificio.ancho,
        edificio.alto,
        radioBorde
      );
      fondo.lineStyle(2, activa ? 0x4ade80 : 0x94a3b8, 0.95);
      fondo.strokeRoundedRect(
        -edificio.ancho / 2,
        -edificio.alto / 2,
        edificio.ancho,
        edificio.alto,
        radioBorde
      );
    };

    const zona = this.add
      .zone(0, 0, edificio.ancho, edificio.alto)
      .setInteractive({ useHandCursor: true });

    const etiqueta = this.add
      .text(0, 0, edificio.nombre, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#ffffff',
        align: 'center',
      })
      .setOrigin(0.5)
      .setVisible(false);

    this.add.container(edificio.x, edificio.y, [fondo, zona, etiqueta]);

    zona.on('pointerover', () => {
      dibujarFondo(true);
      etiqueta.setVisible(true);
    });

    zona.on('pointerout', () => {
      dibujarFondo(false);
      etiqueta.setVisible(false);
    });

    zona.on('pointerdown', () => {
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
      .text(0, -14, `${nombreZona} — EN CONSTRUCCIÓN`, {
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

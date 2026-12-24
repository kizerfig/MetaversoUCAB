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
    x: 420,
    y: 280,
    ancho: 220,
    alto: 115,
    salaId: SALAS_ACTIVAS.BIBLIOTECA_P2,
    color: 0x1d4ed8,
  },
  {
    nombre: '🤝 Desarrollo\nEstudiantil',
    x: 860,
    y: 280,
    ancho: 220,
    alto: 115,
    salaId: SALAS_ACTIVAS.DESARROLLO_ESTUDIANTIL,
    color: 0x0f766e,
  },
  {
    nombre: '💻 Escuela Ing.\nInformática',
    x: 240,
    y: 475,
    ancho: 195,
    alto: 95,
    color: 0x475569,
  },
  {
    nombre: '🎭 Auditorio\nConstanza Verolini',
    x: 640,
    y: 455,
    ancho: 210,
    alto: 95,
    color: 0x475569,
  },
  {
    nombre: '⚽ Canchas y\nPádel UCAB',
    x: 1040,
    y: 475,
    ancho: 195,
    alto: 95,
    color: 0x475569,
  },
  {
    nombre: '🏛️ Módulo A2 / A4',
    x: 420,
    y: 605,
    ancho: 190,
    alto: 82,
    color: 0x475569,
  },
  {
    nombre: '🎬 Caja Negra &\nCasa del Estudiante',
    x: 860,
    y: 605,
    ancho: 210,
    alto: 82,
    color: 0x475569,
  },
];

export class EscenaCampus extends Phaser.Scene {
  private contenedorBanner?: Phaser.GameObjects.Container;
  private temporizadorBanner?: Phaser.Time.TimerEvent;

  constructor() {
    super('EscenaCampus');
  }

  create(): void {
    busEventos.emitir('sala:cambiada', {
      titulo: '🗺️ Mapa del Campus UCAB Guayana',
      enSalaJugable: false,
    });

    // Fondo estilo campus verde / cielo
    this.add.rectangle(640, 360, 1280, 720, 0x0f172a);
    this.add
      .rectangle(640, 390, 1200, 610, 0x14532d)
      .setStrokeStyle(4, 0xeab308, 0.8);

    // Caminerías decorativas entre edificios
    const caminos = this.add.graphics();
    caminos.lineStyle(22, 0x94a3b8, 0.35);
    caminos.lineBetween(420, 280, 860, 280);
    caminos.lineBetween(640, 280, 640, 605);
    caminos.lineBetween(240, 475, 1040, 475);
    caminos.lineBetween(420, 605, 860, 605);

    // Encabezado del mapa
    this.add
      .text(640, 44, '🗺️ CAMPUS UCAB GUAYANA — SELECCIONA UNA SALA', {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#fde047',
      })
      .setOrigin(0.5);

    this.add
      .text(
        640,
        74,
        'Las salas en verde están habilitadas · El resto muestra el estado "En construcción"',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '14px',
          color: '#cbd5e1',
        }
      )
      .setOrigin(0.5);

    EDIFICIOS_CAMPUS.forEach((edificio) => this.crearNodoEdificio(edificio));
  }

  private crearNodoEdificio(edificio: EdificioCampus): void {
    const activa = Boolean(edificio.salaId);

    const caja = this.add
      .rectangle(0, 0, edificio.ancho, edificio.alto, edificio.color, activa ? 1 : 0.72)
      .setStrokeStyle(3, activa ? 0x4ade80 : 0x94a3b8);

    const insignia = this.add
      .text(
        0,
        -edificio.alto / 2 + 16,
        activa ? '● DISPONIBLE' : '🚧 EN CONSTRUCCIÓN',
        {
          fontFamily: 'system-ui, sans-serif',
          fontSize: '11px',
          fontStyle: 'bold',
          color: activa ? '#86efac' : '#fde047',
        }
      )
      .setOrigin(0.5);

    const etiqueta = this.add
      .text(0, 10, edificio.nombre, {
        fontFamily: 'system-ui, sans-serif',
        fontSize: '16px',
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

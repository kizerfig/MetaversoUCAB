import Phaser from 'phaser';
import { IdSala, SALAS_ACTIVAS } from '../../../compartido/constantes/salas';
import { AccionDialogoNPC, obtenerNPCsPorSala } from '../entidades/catalogoNPCs';
import { CATALOGO_PERSONAJES_POKEMON } from '../entidades/catalogoSpritesPokemon';
import { Jugador } from '../entidades/Jugador';
import { NPC } from '../entidades/NPC';
import { abrirModalDialogoNPC } from '../interfaz/dialogos/ModalDialogoNPC';
import { abrirMinijuegoKitsSolidarios } from '../minijuegos/desarrollo-kits/MinijuegoKitsSolidarios';
import { busEventos } from '../red/BusEventos';
import { API_URL, obtenerSesionLocal, recogerObjetoSalaApi } from '../red/clienteApi';
import {
  CONFIGURACION_SALAS,
  ConfiguracionSala2D,
  ZonaInteractivaSala,
} from './configuracionSalas';

export class EscenaSala extends Phaser.Scene {
  private configSala!: ConfiguracionSala2D;
  private jugador!: Jugador;
  private npcs: NPC[] = [];
  private indicadorClick!: Phaser.GameObjects.Arc;
  private zonaActivaActual: string | null = null;
  private desuscribirEventos: Array<() => void> = [];

  constructor() {
    super('EscenaSala');
  }

  init(datos: { salaId?: IdSala }): void {
    const id = datos?.salaId ?? SALAS_ACTIVAS.BIBLIOTECA_P2;
    this.configSala = CONFIGURACION_SALAS[id];
    this.zonaActivaActual = null;
  }

  preload(): void {
    for (const personaje of CATALOGO_PERSONAJES_POKEMON) {
      if (!this.textures.exists(personaje.clavePhaserWalk)) {
        this.load.spritesheet(personaje.clavePhaserWalk, personaje.rutaWalkPng, {
          frameWidth: 64,
          frameHeight: 64,
        });
      }
    }
    for (const npc of obtenerNPCsPorSala(this.configSala.id)) {
      if (!this.textures.exists(npc.clavePhaserWalk)) {
        this.load.spritesheet(npc.clavePhaserWalk, npc.rutaWalkPng, {
          frameWidth: 64,
          frameHeight: 64,
        });
      }
    }
  }

  create(): void {
    for (const personaje of CATALOGO_PERSONAJES_POKEMON) {
      if (this.textures.exists(personaje.clavePhaserWalk)) {
        this.textures
          .get(personaje.clavePhaserWalk)
          .setFilter(Phaser.Textures.FilterMode.NEAREST);
      }
    }
    busEventos.emitir('sala:cambiada', {
      titulo: this.configSala.titulo,
      enSalaJugable: true,
    });

    this.dibujarEscenarioPrototipo();

    const grupoObstaculos = this.physics.add.staticGroup();

    // Pared superior para que el avatar no camine por el techo/pared de fondo
    const paredFondo = this.add.rectangle(
      640,
      this.configSala.limiteSuperiorPisoY / 2,
      1280,
      this.configSala.limiteSuperiorPisoY,
      this.configSala.colorPared
    );
    this.physics.add.existing(paredFondo, true);
    grupoObstaculos.add(paredFondo);

    // Título en la pared de la sala
    this.add
      .text(640, 56, this.configSala.titulo, {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '24px',
        fontStyle: 'bold',
        color: '#ffffff',
        resolution: 2,
      })
      .setOrigin(0.5);

    this.add
      .text(640, 92, this.configSala.subtitulo, {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '14px',
        color: '#e2e8f0',
        resolution: 2,
      })
      .setOrigin(0.5);

    // Crear muebles/obstáculos con colisión y profundidad 2.5D
    this.configSala.obstaculos.forEach((obs) => {
      const bloque = this.add
        .rectangle(obs.x, obs.y, obs.ancho, obs.alto, obs.color)
        .setStrokeStyle(3, 0x0f172a);
      bloque.setDepth(obs.y + obs.alto / 2 - 10);

      const texto = this.add
        .text(obs.x, obs.y, obs.etiqueta, {
          fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#ffffff',
          align: 'center',
          wordWrap: { width: obs.ancho - 16 },
          resolution: 2,
        })
        .setOrigin(0.5);
      texto.setDepth(obs.y + obs.alto / 2 - 9);

      this.physics.add.existing(bloque, true);
      grupoObstaculos.add(bloque);
    });

    // Crear zonas interactivas en el suelo (baldosas brillantes)
    this.configSala.zonas.forEach((zona) => this.dibujarZonaSuelo(zona));

    // Indicador circular en el suelo cuando haces clic para caminar
    this.indicadorClick = this.add
      .circle(0, 0, 16, 0x38bdf8, 0.25)
      .setStrokeStyle(2, 0x0284c7)
      .setVisible(false);
    this.indicadorClick.setDepth(5);

    // Crear jugador con datos de sesión si ya inició sesión
    const sesion = obtenerSesionLocal();
    this.jugador = new Jugador(
      this,
      this.configSala.puntoAparicion.x,
      this.configSala.puntoAparicion.y,
      sesion?.usuario.nombreUsuario ?? 'Estudiante UCAB',
      sesion?.usuario.avatar ?? undefined
    );

    // Crear NPCs vivos (guía y reactivo) con navegación libre por toda la sala
    const limitesNavegacionNPC = {
      minX: 52,
      maxX: 1228,
      minY: this.configSala.limiteSuperiorPisoY + 52,
      maxY: 632,
      obstaculos: this.configSala.obstaculos,
    };

    this.npcs = obtenerNPCsPorSala(this.configSala.id).map(
      (configNpc) =>
        new NPC(
          this,
          configNpc,
          (npcClickeado) => {
            this.manejarInteraccionNPC(npcClickeado);
          },
          limitesNavegacionNPC
        )
    );

    this.physics.add.collider(this.jugador, grupoObstaculos);

    // Click-to-Move sobre el suelo
    this.input.on(
      'pointerdown',
      (puntero: Phaser.Input.Pointer, objetosSobre: Phaser.GameObjects.GameObject[]) => {
        // No mover si existe un modal abierto encima del canvas o si se hizo clic en un NPC
        if (document.querySelector('[data-modal-activo="true"]')) return;
        if (objetosSobre.length > 0) return;

        const destinoX = Phaser.Math.Clamp(puntero.worldX, 36, 1244);
        const destinoY = Phaser.Math.Clamp(
          puntero.worldY,
          this.configSala.limiteSuperiorPisoY + 12,
          695
        );

        this.mostrarEfectoClick(destinoX, destinoY);
        this.jugador.moverHacia(destinoX, destinoY);
      }
    );

    this.conectarEventosHud();

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.npcs.forEach((npc) => npc.limpiar());
      this.npcs = [];
      this.desuscribirEventos.forEach((fn) => fn());
      this.desuscribirEventos = [];
    });
  }

  private dibujarEscenarioPrototipo(): void {
    // Piso base
    this.add.rectangle(640, 360, 1280, 720, this.configSala.colorPiso);

    // Cuadrícula sutil en el suelo (para visualizar el movimiento mientras Daniela integra el mapa final)
    const grilla = this.add.graphics();
    grilla.lineStyle(1, 0x94a3b8, 0.35);
    for (let x = 0; x <= 1280; x += 64) {
      grilla.lineBetween(x, this.configSala.limiteSuperiorPisoY, x, 720);
    }
    for (let y = this.configSala.limiteSuperiorPisoY; y <= 720; y += 64) {
      grilla.lineBetween(0, y, 1280, y);
    }
  }

  private dibujarZonaSuelo(zona: ZonaInteractivaSala): void {
    const baldosa = this.add
      .rectangle(zona.x, zona.y, zona.ancho, zona.alto, zona.color, 0.28)
      .setStrokeStyle(2.5, zona.color, 0.95);
    baldosa.setDepth(2);

    this.tweens.add({
      targets: baldosa,
      alpha: 0.55,
      duration: 900,
      yoyo: true,
      repeat: -1,
    });

    const etiqueta = this.add
      .text(zona.x, zona.y, zona.etiqueta, {
        fontFamily: "'Plus Jakarta Sans', 'Segoe UI', system-ui, sans-serif",
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#0f172a',
        backgroundColor: 'rgba(255,255,255,0.88)',
        padding: { x: 7, y: 4 },
        align: 'center',
        resolution: 2,
      })
      .setOrigin(0.5);
    etiqueta.setDepth(3);
  }

  private mostrarEfectoClick(x: number, y: number): void {
    this.indicadorClick.setPosition(x, y);
    this.indicadorClick.setScale(0.6);
    this.indicadorClick.setAlpha(1);
    this.indicadorClick.setVisible(true);

    this.tweens.killTweensOf(this.indicadorClick);
    this.tweens.add({
      targets: this.indicadorClick,
      scale: 1.35,
      alpha: 0,
      duration: 420,
      onComplete: () => this.indicadorClick.setVisible(false),
    });
  }

  private conectarEventosHud(): void {
    this.desuscribirEventos.push(
      busEventos.suscribir('jugador:accion', (accion) => {
        this.jugador.ejecutarAccion(accion);
      }),
      busEventos.suscribir('jugador:emoji', (emoji) => {
        this.jugador.mostrarEmoji(emoji);
      }),
      busEventos.suscribir('avatar:actualizado', (avatar) => {
        this.jugador.actualizarApariencia(avatar);
      }),
      busEventos.suscribir('navegar:campus', () => {
        this.scene.start('EscenaCampus');
      })
    );
  }

  update(_time: number, delta: number): void {
    this.jugador.actualizar(delta);
    this.npcs.forEach((npc) => npc.actualizar(delta));
    this.verificarZonasEnSuelo();
  }

  private manejarInteraccionNPC(npc: NPC): void {
    if (npc.configuracion.tipo === 'reactivo') {
      npc.hablarFraseAleatoria();
      return;
    }

    this.jugador.detenerMovimiento('quieto');
    abrirModalDialogoNPC({
      npc: npc.configuracion,
      alEjecutarAccion: (accion) => this.ejecutarAccionDialogoNPC(accion),
    });
  }

  private ejecutarAccionDialogoNPC(accion: AccionDialogoNPC): void {
    switch (accion.tipo) {
      case 'minijuego-control-salas':
        busEventos.emitir('minijuego:control-salas', undefined);
        break;
      case 'minijuego-fuentes':
        busEventos.emitir(
          'notificacion:mostrar',
          '📖 Aquí se abrirá el Minijuego Detector de Fuentes ODS 4 (Módulo de Bárbara).'
        );
        break;
      case 'minijuego-kits': {
        const sesionActual = obtenerSesionLocal();
        abrirMinijuegoKitsSolidarios({
          apiUrl: API_URL,
          tokenJwt: sesionActual?.token ?? null,
        });
        break;
      }
    }
  }

  private verificarZonasEnSuelo(): void {
    const zonaPisada = this.configSala.zonas.find((z) => {
      const mitadAncho = z.ancho / 2;
      const mitadAlto = z.alto / 2;
      return (
        this.jugador.x >= z.x - mitadAncho &&
        this.jugador.x <= z.x + mitadAncho &&
        this.jugador.y >= z.y - mitadAlto &&
        this.jugador.y <= z.y + mitadAlto
      );
    });

    if (!zonaPisada) {
      this.zonaActivaActual = null;
      return;
    }

    // Evita disparar la misma zona en bucle mientras el jugador sigue parado encima
    if (this.zonaActivaActual === zonaPisada.id) return;
    this.zonaActivaActual = zonaPisada.id;
    this.jugador.detenerMovimiento('quieto');

    switch (zonaPisada.accion) {
      case 'salir-campus':
        this.scene.start('EscenaCampus');
        break;
      case 'minijuego-control-salas':
        busEventos.emitir('minijuego:control-salas', undefined);
        break;
      case 'minijuego-fuentes':
        busEventos.emitir(
          'notificacion:mostrar',
          '📖 Aquí se abrirá el Minijuego Detector de Fuentes ODS 4 (Módulo de Bárbara).'
        );
        break;
      case 'minijuego-kits':
        busEventos.emitir(
          'notificacion:mostrar',
          '📦 Aquí se abrirá el Minijuego Kits Solidarios UCAB (Módulo de Nataly).'
        );
        break;
      case 'recoger-objeto':
        if (zonaPisada.codigoItem) {
          void this.procesarObjetoEncontrado(zonaPisada.codigoItem);
        }
        break;
    }
  }

  private async procesarObjetoEncontrado(codigoItem: string): Promise<void> {
    const sesion = obtenerSesionLocal();
    if (!sesion) {
      busEventos.emitir(
        'notificacion:mostrar',
        `✨ Encontraste "${codigoItem}". Inicia sesión arriba a la derecha para guardarlo en tu inventario.`
      );
      return;
    }

    const res = await recogerObjetoSalaApi(codigoItem);
    if (res.exito) {
      this.jugador.mostrarEmoji('✨');
      busEventos.emitir(
        'notificacion:mostrar',
        `🎒 ¡Objeto "${codigoItem}" guardado en tu inventario de PostgreSQL!`
      );
    } else {
      busEventos.emitir('notificacion:mostrar', res.mensaje ?? 'No se pudo recoger el objeto.');
    }
  }
}

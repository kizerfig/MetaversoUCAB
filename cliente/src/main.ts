import Phaser from 'phaser';
import { EscenaCampus } from './escenas/EscenaCampus';
import { EscenaSala } from './escenas/EscenaSala';
import { inicializarMenuPrincipalClubUcab } from './interfaz/autenticacion/MenuPrincipalClubUcab';
import { inicializarBarraHud } from './interfaz/hud/BarraHud';
import { abrirMinijuegoControlSalas } from './minijuegos/biblioteca-salas/MinijuegoControlSalas';
import { busEventos } from './red/BusEventos';
import { API_URL, obtenerSesionLocal } from './red/clienteApi';

const configuracionPhaser: Phaser.Types.Core.GameConfig = {
  type: Phaser.AUTO,
  parent: 'contenedor-juego',
  width: 1280,
  height: 720,
  backgroundColor: '#0f172a',
  render: {
    antialias: true,
    roundPixels: false,
  },
  scale: {
    mode: Phaser.Scale.FIT,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  physics: {
    default: 'arcade',
    arcade: {
      gravity: { x: 0, y: 0 },
      debug: false,
    },
  },
  scene: [EscenaCampus, EscenaSala],
};

new Phaser.Game(configuracionPhaser);
inicializarBarraHud();
inicializarMenuPrincipalClubUcab();

// Cuando el jugador pisa la baldosa del mostrador en Biblioteca Piso 2, se abre el minijuego
busEventos.suscribir('minijuego:control-salas', () => {
  const sesion = obtenerSesionLocal();
  abrirMinijuegoControlSalas({
    apiUrl: API_URL,
    tokenJwt: sesion?.token ?? null,
  });
});

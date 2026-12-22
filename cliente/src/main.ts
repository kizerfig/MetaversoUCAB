import { abrirMinijuegoControlSalas } from './minijuegos/biblioteca-salas/MinijuegoControlSalas';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';

const botonProbar = document.getElementById('btn-probar-salas');
botonProbar?.addEventListener('click', () => {
  const tokenGuardado = localStorage.getItem('token_metaverso');
  abrirMinijuegoControlSalas({
    apiUrl: API_URL,
    tokenJwt: tokenGuardado,
  });
});

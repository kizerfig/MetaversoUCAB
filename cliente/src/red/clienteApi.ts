import { ConfiguracionAvatar } from '../../../compartido/tipos/juego';
import { RespuestaApi } from '../../../compartido/tipos/red';

export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
const CLAVE_SESION = 'metaverso_ucab_sesion';
const CLAVE_RECORDADOS = 'metaverso_ucab_personajes_recordados';

export interface PersonajeRecordado {
  readonly nombreUsuario: string;
  readonly correo: string;
  readonly avatar: ConfiguracionAvatar;
  readonly ultimoAcceso: number;
}

export function obtenerPersonajesRecordados(): PersonajeRecordado[] {
  const crudo = localStorage.getItem(CLAVE_RECORDADOS);
  if (!crudo) return [];
  try {
    const lista = JSON.parse(crudo) as PersonajeRecordado[];
    return Array.isArray(lista) ? lista : [];
  } catch {
    return [];
  }
}

export function guardarPersonajeRecordado(personaje: PersonajeRecordado): void {
  const actuales = obtenerPersonajesRecordados().filter(
    (p) => p.nombreUsuario.toLowerCase() !== personaje.nombreUsuario.toLowerCase()
  );
  const actualizados = [personaje, ...actuales].slice(0, 4);
  localStorage.setItem(CLAVE_RECORDADOS, JSON.stringify(actualizados));
}

export function olvidarPersonajeRecordado(nombreUsuario: string): void {
  const filtrados = obtenerPersonajesRecordados().filter(
    (p) => p.nombreUsuario.toLowerCase() !== nombreUsuario.toLowerCase()
  );
  localStorage.setItem(CLAVE_RECORDADOS, JSON.stringify(filtrados));
}

export interface SesionGuardada {
  readonly token: string;
  readonly usuario: {
    readonly id: string;
    readonly nombreUsuario: string;
    readonly correo: string;
    readonly monedas: number;
    readonly avatar: ConfiguracionAvatar | null;
  };
}

export function obtenerSesionLocal(): SesionGuardada | null {
  const crudo = localStorage.getItem(CLAVE_SESION);
  if (!crudo) return null;
  try {
    return JSON.parse(crudo) as SesionGuardada;
  } catch {
    return null;
  }
}

export function guardarSesionLocal(sesion: SesionGuardada): void {
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
}

export function actualizarMonedasSesionLocal(monedas: number): void {
  const sesion = obtenerSesionLocal();
  if (!sesion) return;
  guardarSesionLocal({
    ...sesion,
    usuario: { ...sesion.usuario, monedas },
  });
}

export function actualizarAvatarSesionLocal(avatar: ConfiguracionAvatar): void {
  const sesion = obtenerSesionLocal();
  if (!sesion) return;
  guardarSesionLocal({
    ...sesion,
    usuario: { ...sesion.usuario, avatar },
  });
}

export function cerrarSesionLocal(): void {
  localStorage.removeItem(CLAVE_SESION);
}

export async function iniciarSesionApi(
  identificador: string,
  contrasena: string
): Promise<RespuestaApi<SesionGuardada>> {
  const resp = await fetch(`${API_URL}/api/autenticacion/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ identificador, contrasena }),
  });
  return (await resp.json()) as RespuestaApi<SesionGuardada>;
}

export async function registrarUsuarioApi(
  nombreUsuario: string,
  correo: string,
  contrasena: string,
  avatarInicial?: {
    readonly colorPiel?: string;
    readonly colorRopa?: string;
    readonly ropaId: string;
  }
): Promise<RespuestaApi<SesionGuardada>> {
  const resp = await fetch(`${API_URL}/api/autenticacion/registro`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ nombreUsuario, correo, contrasena, avatarInicial }),
  });
  return (await resp.json()) as RespuestaApi<SesionGuardada>;
}

export interface DatosInventarioApi {
  readonly monedas: number;
  readonly items: ReadonlyArray<{
    readonly id: string;
    readonly codigo: string;
    readonly nombre: string;
    readonly categoria: string;
    readonly equipado: boolean;
  }>;
  readonly catalogo: ReadonlyArray<{
    readonly id: string;
    readonly codigo: string;
    readonly nombre: string;
    readonly categoria: string;
    readonly precio: number;
    readonly descripcion: string | null;
  }>;
  readonly puntajesRecientes: ReadonlyArray<{
    readonly minijuegoCodigo: string;
    readonly puntaje: number;
    readonly monedasGanadas: number;
    readonly jugadoEn: string;
  }>;
}

export async function obtenerInventarioApi(): Promise<RespuestaApi<DatosInventarioApi>> {
  const sesion = obtenerSesionLocal();
  const resp = await fetch(`${API_URL}/api/inventario`, {
    headers: { Authorization: `Bearer ${sesion?.token ?? ''}` },
  });
  return (await resp.json()) as RespuestaApi<DatosInventarioApi>;
}

export async function comprarItemApi(
  codigoItem: string
): Promise<RespuestaApi<{ monedasRestantes: number }>> {
  const sesion = obtenerSesionLocal();
  const resp = await fetch(`${API_URL}/api/inventario/comprar`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sesion?.token ?? ''}`,
    },
    body: JSON.stringify({ codigoItem }),
  });
  return (await resp.json()) as RespuestaApi<{ monedasRestantes: number }>;
}

export async function recogerObjetoSalaApi(
  codigoItem: string
): Promise<RespuestaApi<unknown>> {
  const sesion = obtenerSesionLocal();
  const resp = await fetch(`${API_URL}/api/inventario/objeto-sala`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sesion?.token ?? ''}`,
    },
    body: JSON.stringify({ codigoItem }),
  });
  return (await resp.json()) as RespuestaApi<unknown>;
}

export async function guardarAvatarApi(
  cambios: Partial<ConfiguracionAvatar>
): Promise<RespuestaApi<ConfiguracionAvatar>> {
  const sesion = obtenerSesionLocal();
  const resp = await fetch(`${API_URL}/api/avatar`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${sesion?.token ?? ''}`,
    },
    body: JSON.stringify(cambios),
  });
  return (await resp.json()) as RespuestaApi<ConfiguracionAvatar>;
}

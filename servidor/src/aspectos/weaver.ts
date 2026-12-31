import { getWeaver } from '@aspectjs/core';
import { AspectoAuditoria } from './aspectoAuditoria';
import { AspectoTiempo } from './aspectoTiempo';

// Control para no activar los aspectos más de una vez
let aspectosActivados = false;

// Activa todos los aspectos POA del servidor desde un solo lugar
export function activarAspectos(): void {
  if (aspectosActivados) {
    console.log('[POA] Los aspectos ya estaban activados.');
    return;
  }

  getWeaver().enable(
    new AspectoAuditoria(),
    new AspectoTiempo()
  );

  aspectosActivados = true;
  console.log('[POA] Aspectos activados: AspectoAuditoria, AspectoTiempo');
}

// Reexportamos las anotaciones para importar todo desde un mismo archivo si hace falta
export { Auditable, MedirTiempo } from './anotaciones';
export { AspectoAuditoria } from './aspectoAuditoria';
export { AspectoTiempo } from './aspectoTiempo';

export interface PerfilVisual {
  readonly id: string;
  readonly piel: string;
  readonly cabello: string;
  readonly estiloCabello: 'corto' | 'largo' | 'rizado' | 'moño';
  readonly camisa: string;
  readonly lentes?: boolean;
  readonly barba?: boolean;
  readonly expresion?: 'feliz' | 'nervioso' | 'serio';
}

export const RETRATOS: Readonly<Record<string, PerfilVisual>> = {
  maria: {
    id: 'maria',
    piel: '#f1c27d',
    cabello: '#3b2219',
    estiloCabello: 'largo',
    camisa: '#003366',
    lentes: true,
    expresion: 'feliz',
  },
  carlos: {
    id: 'carlos',
    piel: '#c68642',
    cabello: '#1c1917',
    estiloCabello: 'corto',
    camisa: '#1e3a8a',
    barba: true,
    expresion: 'nervioso',
  },
  andres: {
    id: 'andres',
    piel: '#e0ac69',
    cabello: '#4a2e1b',
    estiloCabello: 'corto',
    camisa: '#0f766e',
    expresion: 'serio',
  },
  sofia: {
    id: 'sofia',
    piel: '#ffdbac',
    cabello: '#7c2d12',
    estiloCabello: 'rizado',
    camisa: '#9333ea',
    lentes: true,
    expresion: 'nervioso',
  },
  luis: {
    id: 'luis',
    piel: '#8d5524',
    cabello: '#0f172a',
    estiloCabello: 'corto',
    camisa: '#334155',
    barba: true,
    expresion: 'serio',
  },
  gabriel: {
    id: 'gabriel',
    piel: '#e0ac69',
    cabello: '#1e293b',
    estiloCabello: 'corto',
    camisa: '#003366',
    lentes: true,
    expresion: 'feliz',
  },
  diego: {
    id: 'diego',
    piel: '#f1c27d',
    cabello: '#27272a',
    estiloCabello: 'corto',
    camisa: '#475569',
    expresion: 'serio',
  },
  valeria: {
    id: 'valeria',
    piel: '#ffdbac',
    cabello: '#1c1917',
    estiloCabello: 'moño',
    camisa: '#be185d',
    expresion: 'nervioso',
  },
  camila: {
    id: 'camila',
    piel: '#c68642',
    cabello: '#292524',
    estiloCabello: 'largo',
    camisa: '#eab308',
    expresion: 'feliz',
  },
};

/**
 * Función pura que genera un retrato 2D ilustrado en SVG para la ventanilla o foto del carnet.
 */
export const renderizarRetratoSvg = (
  perfil: Readonly<PerfilVisual>,
  tamanoPx = 92,
  fondo = '#dbeafe'
): string => {
  const cabelloFondo =
    perfil.estiloCabello === 'largo'
      ? `<path d="M24 44 C22 72, 24 88, 30 92 L70 92 C76 88, 78 72, 76 44 Z" fill="${perfil.cabello}"/>`
      : perfil.estiloCabello === 'rizado'
        ? `<circle cx="28" cy="48" r="14" fill="${perfil.cabello}"/><circle cx="72" cy="48" r="14" fill="${perfil.cabello}"/><circle cx="30" cy="64" r="12" fill="${perfil.cabello}"/><circle cx="70" cy="64" r="12" fill="${perfil.cabello}"/>`
        : perfil.estiloCabello === 'moño'
          ? `<circle cx="50" cy="18" r="12" fill="${perfil.cabello}"/>`
          : '';

  const cabelloFrente = `<path d="M28 45 C28 24, 72 24, 72 45 C65 34, 35 34, 28 45 Z" fill="${perfil.cabello}"/>`;

  const lentes = perfil.lentes
    ? `<rect x="34" y="45" width="13" height="9" rx="3" fill="rgba(255,255,255,0.25)" stroke="#0f172a" stroke-width="2"/>
       <rect x="53" y="45" width="13" height="9" rx="3" fill="rgba(255,255,255,0.25)" stroke="#0f172a" stroke-width="2"/>
       <line x1="47" y1="49" x2="53" y2="49" stroke="#0f172a" stroke-width="2"/>`
    : '';

  const barba = perfil.barba
    ? `<path d="M34 59 C34 73, 66 73, 66 59 C60 66, 40 66, 34 59 Z" fill="${perfil.cabello}" opacity="0.88"/>`
    : '';

  const boca =
    perfil.expresion === 'feliz'
      ? `<path d="M43 60 Q50 66 57 60" stroke="#7c2d12" stroke-width="2.2" fill="none" stroke-linecap="round"/>`
      : perfil.expresion === 'nervioso'
        ? `<path d="M44 62 Q47 59 50 62 T56 62" stroke="#7c2d12" stroke-width="2" fill="none" stroke-linecap="round"/>`
        : `<line x1="44" y1="61" x2="56" y2="61" stroke="#7c2d12" stroke-width="2.2" stroke-linecap="round"/>`;

  return `
    <svg width="${tamanoPx}" height="${tamanoPx}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg" style="display:block;border-radius:10px;background:${fondo};">
      ${cabelloFondo}
      <path d="M22 100 C24 79, 36 74, 50 74 C64 74, 76 79, 78 100 Z" fill="${perfil.camisa}"/>
      <rect x="44" y="66" width="12" height="12" rx="4" fill="${perfil.piel}"/>
      <ellipse cx="50" cy="49" rx="20" ry="23" fill="${perfil.piel}"/>
      ${cabelloFrente}
      <circle cx="41" cy="49" r="2.6" fill="#0f172a"/>
      <circle cx="59" cy="49" r="2.6" fill="#0f172a"/>
      ${lentes}
      ${barba}
      ${boca}
    </svg>
  `;
};

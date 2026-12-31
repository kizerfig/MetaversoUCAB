/**
 * Sintetizador retro Web Audio API (cero archivos externos) para efectos mecánicos
 * estilo Papers, Please: papel, altavoz, barra de sellos, golpe de sello, escáner e impresora.
 */
class MotorAudioPixel {
  private ctx: AudioContext | null = null;
  public silenciado = false;

  private obtenerContexto(): AudioContext | null {
    if (this.silenciado) return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private tono(
    frecuencia: number,
    duracionSeg: number,
    tipo: OscillatorType = 'square',
    volumen = 0.08,
    retrasoSeg = 0
  ): void {
    const ctx = this.obtenerContexto();
    if (!ctx) return;

    const inicio = ctx.currentTime + retrasoSeg;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = tipo;
    osc.frequency.setValueAtTime(frecuencia, inicio);

    gain.gain.setValueAtTime(volumen, inicio);
    gain.gain.exponentialRampToValueAtTime(0.001, inicio + duracionSeg);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(inicio);
    osc.stop(inicio + duracionSeg);
  }

  private ruido(duracionSeg: number, volumen = 0.07, retrasoSeg = 0, filtroHz = 1200): void {
    const ctx = this.obtenerContexto();
    if (!ctx) return;

    const inicio = ctx.currentTime + retrasoSeg;
    const muestras = Math.floor(ctx.sampleRate * duracionSeg);
    const buffer = ctx.createBuffer(1, muestras, ctx.sampleRate);
    const canal = buffer.getChannelData(0);
    for (let i = 0; i < muestras; i++) {
      canal[i] = Math.random() * 2 - 1;
    }

    const fuente = ctx.createBufferSource();
    fuente.buffer = buffer;

    const filtro = ctx.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.setValueAtTime(filtroHz, inicio);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(volumen, inicio);
    gain.gain.exponentialRampToValueAtTime(0.001, inicio + duracionSeg);

    fuente.connect(filtro);
    filtro.connect(gain);
    gain.connect(ctx.destination);

    fuente.start(inicio);
    fuente.stop(inicio + duracionSeg);
  }

  public altavozSiguiente(): void {
    this.tono(520, 0.11, 'square', 0.07, 0);
    this.tono(390, 0.18, 'square', 0.07, 0.12);
  }

  public papelTomar(): void {
    this.ruido(0.06, 0.06, 0, 1800);
  }

  public papelSoltar(): void {
    this.ruido(0.08, 0.05, 0, 950);
  }

  public barraSellos(): void {
    this.tono(180, 0.06, 'sawtooth', 0.06, 0);
    this.ruido(0.07, 0.05, 0.02, 700);
  }

  public golpeSello(): void {
    this.tono(110, 0.11, 'triangle', 0.16, 0);
    this.ruido(0.09, 0.14, 0, 600);
    this.tono(75, 0.08, 'square', 0.1, 0.04);
  }

  public escanearClick(): void {
    this.tono(880, 0.05, 'square', 0.05, 0);
  }

  public discrepanciaDetectada(): void {
    this.tono(300, 0.09, 'sawtooth', 0.09, 0);
    this.tono(220, 0.16, 'sawtooth', 0.09, 0.09);
  }

  public coincidenciaOk(): void {
    this.tono(660, 0.07, 'square', 0.06, 0);
    this.tono(880, 0.09, 'square', 0.06, 0.07);
  }

  public impresoraAmonestacion(): void {
    for (let i = 0; i < 5; i++) {
      this.ruido(0.045, 0.07, i * 0.09, 2200);
      this.tono(260 + (i % 2) * 40, 0.04, 'square', 0.05, i * 0.09);
    }
  }

  public turnoExitoso(): void {
    this.tono(523, 0.08, 'square', 0.06, 0);
    this.tono(659, 0.11, 'square', 0.06, 0.08);
  }
}

export const audioPixel = new MotorAudioPixel();
